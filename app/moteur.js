/* Moteur de planning : calcul par recuit simulé + contrôle réglementaire indépendant.
   Utilisable dans la page, dans un Web Worker et sous Node. Aucune donnée ne sort d'ici. */
(function (g) {
  const DAY = 864e5;
  const toN = iso => Math.round(Date.parse(iso + 'T00:00:00Z') / DAY);
  const toIso = n => new Date(n * DAY).toISOString().slice(0, 10);
  const dow = n => (((n + 3) % 7) + 7) % 7; // lundi = 0
  const ANNUEL = { jour: 1607, variable: 1582, nuit: 1476, forfait: 1607 };

  function paques(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), h = (19 * a + b - d - Math.floor((b - f + 1) / 3) + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7,
      m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31),
      j = ((h + l - 7 * m + 114) % 31) + 1;
    return toN(y + '-' + String(mo).padStart(2, '0') + '-' + String(j).padStart(2, '0'));
  }
  const cacheF = {};
  function feries(y) {
    if (cacheF[y]) return cacheF[y];
    const p = paques(y), o = {};
    [['01-01', "Jour de l'an"], ['05-01', 'Fête du Travail'], ['05-08', 'Victoire 1945'], ['07-14', 'Fête nationale'],
     ['08-15', 'Assomption'], ['11-01', 'Toussaint'], ['11-11', 'Armistice'], ['12-25', 'Noël']].forEach(([d, n]) => o[toN(y + '-' + d)] = n);
    o[p + 1] = 'Lundi de Pâques'; o[p + 39] = 'Ascension'; o[p + 50] = 'Lundi de Pentecôte';
    return cacheF[y] = o;
  }
  const ferie = n => feries(+toIso(n).slice(0, 4))[n] || '';

  const H = 14;                       // jours d'historique repris de la période précédente
  const POIDS = { 3: 900, 2: 130, 1: 40 };
  const ABS = { conge: 'C', rtt: 'T', absence: 'A' };

  /* Numéro de semaine ISO, pour les besoins une semaine sur deux */
  function semaine(n) { const j = n - dow(n) + 3, y = +toIso(j).slice(0, 4); return 1 + Math.floor((j - toN(y + '-01-01')) / 7); }

  /* Réglages complétés : 44 h planifiées sur 7 jours glissants, 48 h seulement avec des heures supplémentaires
     (guide DGOS de mars 2016, p. 8). Un ancien réglage à 48 h sans plafond séparé est ramené à 44 h. */
  function normer(r) { const o = Object.assign({ repos: 12, max7: 44, sup7: 48, max44: 44, consec: 3, deux: true, blocs: true }, r); if (r && r.sup7 == null) { o.sup7 = 48; o.max7 = Math.min(44, r.max7 || 44); } return o; }

  /* Liste les jours (numéros) couverts par une contrainte dans [d0, d1] */
  function joursDe(c, d0, d1) {
    const out = [], a = Math.max(d0, toN(c.du)), b = Math.min(d1, toN(c.au || c.du));
    for (let n = a; n <= b; n++) if ((!c.sem || !c.sem.length || c.sem.includes(dow(n))) && (!c.alt || (semaine(n) % 2 === 0) === (c.alt === 'paire')) && !(c.sauf && c.sauf.includes(toIso(n)))) out.push(n);
    return out;
  }

  function prepare(inp) {
    const d0 = toN(inp.debut), d1 = toN(inp.fin), T = d1 - d0 + 1, L = H + T, R = normer(inp.regles);
    const s0 = d0 - H, D = [];
    for (let i = 0; i < L; i++) { const n = s0 + i; D.push({ n, w: dow(n), f: !!ferie(n) }); }
    const sh = [null, inp.postes.J, inp.postes.N];
    const okNext = [[1, 1, 1], [1, 0, 0], [1, 0, 0]];
    for (let a = 1; a < 3; a++) for (let b = 1; b < 3; b++) okNext[a][b] = (24 + sh[b].deb) - (sh[a].deb + sh[a].amp) >= R.repos ? 1 : 0;
    const agents = inp.agents.filter(a => a.actif !== false && a.regime !== 'forfait').map(a => {
      const o = { id: a.id, equipe: a.equipe, q: (a.quotite || 100) / 100, junior: !!a.junior, poste: a.poste || 'mixte', serie: '',
        off: new Float64Array(L), pj: new Float64Array(L), pn: new Float64Array(L), on: new Float64Array(L), x: new Int8Array(L), fixe: new Uint8Array(L), c: Object.assign({ ven: 0, sam: 0, dim: 0, nuit: 0, fer: 0 }, a.cpt) };
      const absent = new Uint8Array(L);
      const av = (inp.avant || {})[a.id] || {};
      for (let i = 0; i < H; i++) { const k = av[toIso(s0 + i)]; o.x[i] = k === 'J' ? 1 : k === 'N' ? 2 : 0; o.fixe[i] = 1; }
      const cs = [...((inp.voeux || {})[a.id] || [])];
      if (a.off && a.off.length) cs.push({ k: 'repos', du: inp.debut, au: inp.fin, sem: a.off, p: 3 });
      for (const c of cs) {
        const w = (POIDS[c.p] || POIDS[1]) * (c.p === 3 ? 1 : a.coef || 1); // coef : rattrapage des demandes refusées dans l'année
        if (c.k === 'serie') { o.serie = c.v; continue; }
        for (const n of joursDe(c, d0, d1)) {
          const i = n - s0;
          if (c.k === 'repos' || ABS[c.k]) { o.off[i] = Math.max(o.off[i], w); if (i > H) o.pn[i - 1] = Math.max(o.pn[i - 1], c.p === 3 ? w : w / 2); if (ABS[c.k]) absent[i] = 1; }
          else if (c.k === 'travail') o.on[i] = Math.max(o.on[i], w);
          else if (c.k === 'jour') o.pn[i] = Math.max(o.pn[i], w);
          else if (c.k === 'nuit') o.pj[i] = Math.max(o.pj[i], w);
        }
      }
      if (o.poste === 'jour') for (let i = H; i < L; i++) o.pn[i] = Math.max(o.pn[i], 900);
      if (o.poste === 'nuit') for (let i = H; i < L; i++) o.pj[i] = Math.max(o.pj[i], 900);
      const ver = (inp.verrous || {})[a.id] || {};
      for (const iso in ver) { const i = toN(iso) - s0; if (i >= H && i < L) { o.fixe[i] = 1; o.x[i] = ver[iso] === 'J' ? 1 : ver[iso] === 'N' ? 2 : 0; if (ABS[ver[iso]] || 'CTA'.includes(ver[iso])) absent[i] = 1; } }
      let ouv = 0; for (let i = H; i < L; i++) if (D[i].w < 5 && !D[i].f && !absent[i]) ouv++;
      o.cible = o.q * ouv * (ANNUEL[a.regime] || 1607) / 228; // 228 jours ouvrés nets de congés et fériés par an
      return o;
    });
    return { d0, d1, T, L, s0, D, sh, okNext, agents, R };
  }

  const besoinJour = (eq, s, d) => { const b = eq.besoins[s === 1 ? 'J' : 'N']; return +(d.f ? b[6] : b[d.w]) || 0; };

  /* Coût d'un agent. rep : tableau où empiler les écarts lisibles (mode contrôle). */
  function coutAgent(a, P, dur, rep) {
    const { L, D, sh, okNext, R } = P, x = a.x; let c = 0, d = 0, cons = 0, h = 0, h7 = 0;
    let ven = 0, sam = 0, dim = 0, nuit = 0, fer = 0, type = 0;
    const hs = [0, sh[1].eff, sh[2].eff];
    for (let i = 0; i < L; i++) {
      const s = x[i], p = i ? x[i - 1] : 0, neuf = i >= H;
      h7 += hs[s]; if (i >= 7) h7 -= hs[x[i - 7]];
      if (s) {
        cons++;
        if (neuf) {
          if (p && !okNext[p][s]) { d += 1000; rep && rep.push(['bloquant', i, `Repos quotidien inférieur à ${R.repos} h après le poste de la veille`]); }
          if (h7 > R.max7 + .01) { d += 600; rep && rep.push(h7 > R.sup7 + .01 ? ['bloquant', i, `${h7} h sur 7 jours glissants (maximum absolu ${R.sup7} h)`] : ['attention', i, `${h7} h sur 7 jours glissants : possible seulement en heures supplémentaires (${R.max7} h planifiées au maximum)`]); }
          if (cons > R.consec) { d += 450; rep && rep.push(['bloquant', i, `${cons} postes consécutifs (maximum ${R.consec})`]); }
          h += hs[s];
          const w = D[i].w; if (w === 4) ven++; else if (w === 5) sam++; else if (w === 6) dim++;
          if (D[i].f) fer++; if (s === 2) nuit++;
          c += a.off[i] + (s === 1 ? a.pj[i] : a.pn[i]);
          const n = i + 1 < L ? x[i + 1] : 0;
          if (!p && !n) c += a.serie === 'groupee' ? 22 : a.serie === 'espacee' ? 0 : 5;
          else if (p && a.serie === 'espacee') c += 18;
          if (p && p !== s) c += 3;
          if (R.deux && cons === 3) c += 14;          // recommandation : 2 postes d'affilée plutôt que 3
          if (R.blocs && type && type !== s) c += 16; // recommandation : ne pas alterner sans cesse jour et nuit
        }
        type = s;
      } else { cons = 0; if (neuf) { c += a.on[i]; if (p && i + 1 < L && x[i + 1] && a.serie !== 'espacee') c += 4; } }
      // semaine civile et quinzaine
      if (D[i].w === 6 && neuf) {
        if (i >= 6) {
          let hc = 0; for (let k = i - 6; k <= i; k++) hc += hs[x[k]];
          if (hc > R.max44 + .01) { c += 26; rep && R.max7 > R.max44 && rep.push(['attention', i, `${hc} h dans la semaine civile (repère de ${R.max44} h hors heures supplémentaires)`]); }
        }
        if (i >= 13 && (Math.floor((D[i].n + 3) / 7) & 1)) {
          let r = 0, dimOk = 0;
          const rest = k => !x[k] && !(k > 0 && x[k - 1] === 2);
          for (let k = i - 13; k <= i; k++) if (!x[k]) { r++; if (D[k].w === 6 && rest(k) && (rest(k - 1) || (k < i && rest(k + 1)))) dimOk = 1; }
          if (r < 4) { d += 700; rep && rep.push(['bloquant', i, `${r} jours de repos sur la quinzaine (minimum 4)`]); }
          if (!dimOk) { d += 700; rep && rep.push(['bloquant', i, 'Pas de repos de 2 jours consécutifs avec dimanche sur la quinzaine']); }
        }
        // week-end
        const V = x[i - 2] ? 1 : 0, S = x[i - 1] ? 1 : 0, Di = x[i] ? 1 : 0, m = a.we;
        if (m === 'VD') c += (V !== Di ? 48 : 0) + (S && (V || Di) ? 60 : 0) + (V && Di && x[i - 2] !== x[i] ? 10 : 0);
        else if (m === 'SD') c += (S !== Di ? 55 : 0) + (S && Di && x[i - 1] !== x[i] ? 10 : 0);
        else if (m === 'VSD') c += (V === S && S === Di) ? 0 : 50;
        if ((S || Di) && i >= 13) { const w1 = x[i - 7] || x[i - 8]; if (w1) { c += m === 'VD' ? 8 : 25; if (i >= 20 && (x[i - 14] || x[i - 15])) c += m === 'VD' ? 25 : 70; } }
      }
    }
    // quinzaine à cheval sur la période suivante : la laisser rattrapable
    { const w = D[L - 1].w, imp = Math.floor((D[L - 1].n + 3) / 7) & 1; if (imp && (w === 4 || w === 5)) {
      const deb = L - 8 - w, rest = k => !x[k] && !(k > 0 && x[k - 1] === 2), dm = deb + 6;
      const ok = deb >= 1 && ((rest(dm) && (rest(dm - 1) || rest(dm + 1))) || (w === 4 ? x[L - 1] !== 2 : rest(L - 1)));
      if (!ok) { d += 700; rep && rep.push(['bloquant', L - 1, 'Le repos du dimanche de la quinzaine ne pourra plus être donné sur la période suivante']); } } }
    if (dur) return d;
    const e = (h - a.cible) / 12, t = a.t;
    c += e * e * 14 + (ven - t.ven) ** 2 * 9 + (sam - t.sam) ** 2 * 12 + (dim - t.dim) ** 2 * 12 + (nuit - t.nuit) ** 2 * 6 + (fer - t.fer) ** 2 * 12;
    a.last = { h, ven, sam, dim, nuit, fer };
    return c + d;
  }

  /* Part équitable de chacun : besoin total + cumul antérieur, au prorata du temps dû */
  function cibles(ag, P, eq) {
    const tot = { ven: 0, sam: 0, dim: 0, nuit: 0, fer: 0 };
    for (let i = H; i < P.L; i++) { const d = P.D[i], j = besoinJour(eq, 1, d), n = besoinJour(eq, 2, d), s = j + n;
      if (d.w === 4) tot.ven += s; if (d.w === 5) tot.sam += s; if (d.w === 6) tot.dim += s; if (d.f) tot.fer += s; tot.nuit += n; }
    const W = ag.reduce((s, a) => s + a.cible, 0) || 1, eff = P.sh[2].eff;
    const mix = ag.filter(a => a.poste === 'mixte'), fixN = ag.filter(a => a.poste === 'nuit').reduce((s, a) => s + a.cible / eff, 0), WM = mix.reduce((s, a) => s + a.cible, 0) || 1;
    const hist = {}; for (const k in tot) hist[k] = ag.reduce((s, a) => s + (+a.c[k] || 0), 0);
    const hn = mix.reduce((s, a) => s + (+a.c.nuit || 0), 0);
    for (const a of ag) {
      a.we = eq.we === 'libre' ? '' : eq.we; a.t = {};
      for (const k of ['ven', 'sam', 'dim', 'fer']) a.t[k] = Math.max(0, a.cible / W * (tot[k] + hist[k]) - (+a.c[k] || 0));
      a.t.nuit = a.poste === 'jour' ? 0 : a.poste === 'nuit' ? a.cible / eff : Math.max(0, a.cible / WM * (Math.max(0, tot.nuit - fixN) + hn) - (+a.c.nuit || 0));
    }
  }

  function hasard(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function calcule(inp, progres) {
    const P = prepare(inp), rnd = hasard(inp.graine || 7), { L, D } = P;
    const total = inp.iterations || 0, res = {};
    const eqs = inp.equipes.filter(e => P.agents.some(a => a.equipe === e.id));
    eqs.forEach((eq, ei) => {
      const ag = P.agents.filter(a => a.equipe === eq.id), n = ag.length; cibles(ag, P, eq);
      const cov = [null, new Int16Array(L), new Int16Array(L)], sen = [null, new Int16Array(L), new Int16Array(L)], b = [null, [], []];
      for (let i = 0; i < L; i++) { b[1][i] = besoinJour(eq, 1, D[i]); b[2][i] = besoinJour(eq, 2, D[i]); }
      const put = (a, i, s) => { const o = a.x[i]; if (o) { cov[o][i]--; if (!a.junior) sen[o][i]--; } a.x[i] = s; if (s) { cov[s][i]++; if (!a.junior) sen[s][i]++; } };
      ag.forEach(a => { for (let i = H; i < L; i++) { const s = a.x[i]; if (s) { cov[s][i]++; if (!a.junior) sen[s][i]++; } } });
      const cj = i => { let c = 0; for (let s = 1; s < 3; s++) { const e = b[s][i] - cov[s][i]; c += e > 0 ? 600 * e : 190 * -e; if (cov[s][i] && !sen[s][i]) c += 45; } return c; };
      // départ : remplissage glouton
      for (let i = H; i < L; i++) for (let s = 1; s < 3; s++) while (cov[s][i] < b[s][i]) {
        let best = null, bc = 1e9;
        for (const a of ag) if (!a.x[i] && !a.fixe[i]) { const c0 = coutAgent(a, P); a.x[i] = s; const c1 = coutAgent(a, P) - c0 + rnd(); a.x[i] = 0; if (c1 < bc) { bc = c1; best = a; } }
        if (!best || bc > 380) break; put(best, i, s);
      }
      const co = ag.map(a => coutAgent(a, P)); let cur = co.reduce((x, y) => x + y, 0); for (let i = H; i < L; i++) cur += cj(i);
      let mieux = cur, copie = ag.map(a => a.x.slice());
      const N = total || Math.min(1800000, Math.round(9000 * n * P.T / 10)), T0 = 160, T1 = 1.2;
      const buf = [], N20 = Math.floor(N / 20) || 1;
      for (let it = 0; it < N; it++) {
        const T = T0 * Math.pow(T1 / T0, it / N);
        if (it % N20 === 0 && progres) progres((ei + it / N) / eqs.length);
        const r = rnd(), i = H + Math.floor(rnd() * P.T), ia = Math.floor(rnd() * n), a = ag[ia]; let ib = -1; buf.length = 0; let dc = 0;
        if (r < .3) { // un seul agent change sur un jour
          if (a.fixe[i]) continue; const s = Math.floor(rnd() * 3); if (s === a.x[i]) continue;
          dc -= cj(i); buf.push(a, i, a.x[i]); put(a, i, s); dc += cj(i);
        } else { // échange entre deux agents, sur 1 à 7 jours, ou sur vendredi + dimanche
          ib = Math.floor(rnd() * n); if (ib === ia) continue; const z = ag[ib];
          let days; if (r < .5) { const v = i - ((D[i].w + 3) % 7); days = [v, v + 2]; } else { const len = r < .75 ? 1 : 1 + Math.floor(rnd() * 7); days = []; for (let k = 0; k < len; k++) days.push(i + k); }
          for (const k of days) { if (k < H || k >= L || a.fixe[k] || z.fixe[k] || a.x[k] === z.x[k]) continue; const u = a.x[k], v = z.x[k]; dc -= cj(k); buf.push(a, k, u, z, k, v); put(a, k, v); put(z, k, u); dc += cj(k); }
          if (!buf.length) continue;
        }
        const na = coutAgent(a, P), nb = ib >= 0 ? coutAgent(ag[ib], P) : 0;
        dc += na - co[ia] + (ib >= 0 ? nb - co[ib] : 0);
        if (dc <= 0 || rnd() < Math.exp(-dc / T)) { co[ia] = na; if (ib >= 0) co[ib] = nb; cur += dc; if (it > N * .6 && cur < mieux - .01) { mieux = cur; copie = ag.map(q => q.x.slice()); } }
        else for (let k = 0; k < buf.length; k += 3) put(buf[k], buf[k + 1], buf[k + 2]);
      }
      if (cur > mieux) ag.forEach((a, k) => a.x.set(copie[k])); 
      // garantie : plutôt un poste à pourvoir qu'une règle bloquante enfreinte
      for (const a of ag) for (let h = coutAgent(a, P, true); h > 0;) {
        let bi = -1, bh = 1e12, bc = 1e12;
        for (let i = H; i < L; i++) if (a.x[i] && !a.fixe[i]) { const o = a.x[i]; a.x[i] = 0; const hh = coutAgent(a, P, true), cc = coutAgent(a, P); a.x[i] = o; if (hh < bh || (hh === bh && cc < bc)) { bi = i; bh = hh; bc = cc; } }
        if (bi < 0) break; put(a, bi, 0); h = bh; // rien à retirer : seules des cases verrouillées sont en cause
      }
      // dernier passage : combler ce qui peut l'être sans enfreindre de règle ni de demande impérative
      for (let i = H; i < L; i++) for (let s = 1; s < 3; s++) while (cov[s][i] < b[s][i]) {
        let best = null, bc = 600;
        for (const a of ag) if (!a.x[i] && !a.fixe[i]) { const d0 = coutAgent(a, P, true), c0 = coutAgent(a, P); a.x[i] = s; const ok = coutAgent(a, P, true) <= d0, c1 = coutAgent(a, P) - c0; a.x[i] = 0; if (ok && c1 < bc) { bc = c1; best = a; } }
        if (!best) break; put(best, i, s);
      }
      ag.forEach(a => { res[a.id] = a; });
    });
    // passage en codes lisibles
    const grille = {};
    for (const a of inp.agents) grille[a.id] = codes(a, res[a.id], inp, P);
    progres && progres(1);
    return grille;
  }

  function codes(a, o, inp, P) {
    const ab = {}, ver = (inp.verrous || {})[a.id] || {};
    for (const c of ((inp.voeux || {})[a.id] || [])) if (ABS[c.k]) for (const n of joursDe(c, P.d0, P.d1)) ab[n] = ABS[c.k];
    let s = '';
    for (let n = P.d0; n <= P.d1; n++) {
      const iso = toIso(n), v = ver[iso]; if (v) { s += v; continue; }
      const x = o ? o.x[n - P.s0] : 0, we = dow(n) > 4 || ferie(n);
      if (a.actif === false) s += 'R';
      else if (a.regime === 'forfait') s += we || (a.off || []).includes(dow(n)) ? 'R' : ab[n] || 'B';
      else s += x === 1 ? 'J' : x === 2 ? 'N' : (ab[n] && !we ? ab[n] : 'R');
    }
    return s;
  }

  /* Contrôle : relit n'importe quelle grille, y compris modifiée à la main */
  function controle(inp, grille) {
    const P = prepare(Object.assign({}, inp, { verrous: {} })), al = [], trous = [], surplus = [], voeux = [], cpt = {};
    const by = Object.fromEntries(inp.agents.map(a => [a.id, a]));
    for (const a of P.agents) { const s = grille[a.id] || ''; for (let i = 0; i < P.T; i++) a.x[H + i] = s[i] === 'J' ? 1 : s[i] === 'N' ? 2 : 0; }
    for (const eq of inp.equipes) {
      const ag = P.agents.filter(a => a.equipe === eq.id); if (!ag.length) continue; cibles(ag, P, eq);
      for (const a of ag) { const rep = []; coutAgent(a, P, false, rep); rep.forEach(r => al.push({ niv: r[0], agent: a.id, iso: toIso(P.s0 + r[1]), txt: r[2] })); cpt[a.id] = Object.assign({ cible: a.cible, part: a.t }, a.last); }
      for (let i = H; i < P.L; i++) for (let s = 1; s < 3; s++) {
        const q = ag.filter(a => a.x[i] === s), e = besoinJour(eq, s, P.D[i]) - q.length, o = { equipe: eq.id, iso: toIso(P.D[i].n), poste: s === 1 ? 'J' : 'N', n: Math.abs(e) };
        if (e > 0) trous.push(o); else if (e < 0) surplus.push(o);
        if (q.length && q.every(a => a.junior)) al.push({ niv: 'attention', agent: q[0].id, iso: o.iso, txt: `Poste ${s === 1 ? 'de jour' : 'de nuit'} tenu uniquement par des personnes en intégration` });
      }
    }
    for (const a of inp.agents) {
      const g = grille[a.id] || '', c = cpt[a.id] || (cpt[a.id] = { h: 0, cible: 0, ven: 0, sam: 0, dim: 0, nuit: 0, fer: 0 }); c.C = c.T = c.A = c.B = c.Chs = 0;
      for (let i = 0; i < g.length; i++) { if ('CTAB'.includes(g[i])) c[g[i]]++; if (g[i] === 'C') { const m = +toIso(P.d0 + i).slice(5, 7); if (m < 5 || m > 10) c.Chs++; } }
      ((inp.voeux || {})[a.id] || []).forEach((v, idx) => {
        const r = { agent: a.id, idx, v, rate: [], tot: 0 };
        if (v.k === 'serie') { let iso = 0, grp = 0; for (let i = 0; i < g.length; i++) if (g[i] === 'J' || g[i] === 'N') { const vz = 'JN'.includes(g[i - 1] || 'R') || 'JN'.includes(g[i + 1] || 'R'); vz ? grp++ : iso++; } r.tot = iso + grp; r.part = r.tot ? (v.v === 'groupee' ? grp : iso) / r.tot : 1; }
        else { for (const n of joursDe(v, P.d0, P.d1)) { const s = g[n - P.d0], p = g[n - P.d0 - 1], t = s === 'J' || s === 'N'; r.tot++;
          const ko = v.k === 'travail' ? !t : v.k === 'jour' ? s === 'N' : v.k === 'nuit' ? s === 'J' : t || (v.p === 3 && p === 'N'); if (ko) r.rate.push(toIso(n)); }
          r.part = r.tot ? 1 - r.rate.length / r.tot : 1; }
        voeux.push(r);
      });
    }
    const tri = { bloquant: 0, attention: 1 }; al.sort((a, b) => tri[a.niv] - tri[b.niv] || (a.iso < b.iso ? -1 : 1));
    return { alertes: al, trous, surplus, voeux, compteurs: cpt };
  }

  /* Qui peut prendre ce poste sans enfreindre une règle bloquante ? */
  function candidats(inp, grille, equipe, iso, poste) {
    const P = prepare(Object.assign({}, inp, { verrous: {} })), i = toN(iso) - P.s0, s = poste === 'J' ? 1 : 2, eq = inp.equipes.find(e => e.id === equipe), out = [];
    const ag = P.agents.filter(a => a.equipe === equipe); for (const a of ag) { const gx = grille[a.id] || ''; for (let k = 0; k < P.T; k++) a.x[H + k] = gx[k] === 'J' ? 1 : gx[k] === 'N' ? 2 : 0; }
    cibles(ag, P, eq);
    const plan7 = P.R.max7, essai = sup => { P.R.max7 = sup ? P.R.sup7 : plan7;
    for (const a of ag) { if (out.some(o => o.id === a.id)) continue; const code = (grille[a.id] || '')[i - H]; if (a.x[i] || 'CTA'.includes(code)) continue; const d0 = coutAgent(a, P, true), c0 = coutAgent(a, P), h = a.last.h; a.x[i] = s; const ok = coutAgent(a, P, true) <= d0, c1 = coutAgent(a, P); a.x[i] = 0; if (ok && c1 - c0 < 800) out.push({ id: a.id, sup, ecart: h - a.cible, cout: c1 - c0, voeu: a.off[i] > 0 || (s === 1 ? a.pj[i] : a.pn[i]) > 0 }); } };
    essai(false); essai(true); // d'abord sans heures supplémentaires, puis jusqu'au plafond absolu
    return out.sort((a, b) => a.sup - b.sup || a.cout - b.cout);
  }

  /* Heures disponibles et heures à couvrir, mois par mois */
  function capacite(inp) {
    const mois = {}; const P = prepare(inp);
    for (const eq of inp.equipes) for (let i = H; i < P.L; i++) { const k = eq.id + '|' + toIso(P.D[i].n).slice(0, 7), o = mois[k] || (mois[k] = { equipe: eq.id, mois: k.split('|')[1], besoin: 0, dispo: 0 }); o.besoin += besoinJour(eq, 1, P.D[i]) * P.sh[1].eff + besoinJour(eq, 2, P.D[i]) * P.sh[2].eff; }
    for (const m of new Set(Object.values(mois).map(o => o.mois))) {
      const a = Math.max(P.d0, toN(m + '-01')); let b = a; while (b < P.d1 && toIso(b + 1).slice(0, 7) === m) b++;
      prepare(Object.assign({}, inp, { debut: toIso(a), fin: toIso(b) })).agents.forEach(q => { const o = mois[q.equipe + '|' + m]; if (o) o.dispo += q.cible; });
    }
    return Object.values(mois);
  }

  g.Moteur = { calcule, controle, candidats, capacite, joursDe, normer, semaine, feries, ferie, toN, toIso, dow, ANNUEL };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.Moteur;
  if (typeof WorkerGlobalScope !== 'undefined' && g instanceof WorkerGlobalScope)
    g.onmessage = e => { try { g.postMessage({ grille: calcule(e.data, p => g.postMessage({ p })) }); } catch (er) { g.postMessage({ err: String(er && er.message || er) }); } };
})(typeof self !== 'undefined' ? self : globalThis);
