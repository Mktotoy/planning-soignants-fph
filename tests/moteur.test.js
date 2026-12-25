const test = require('node:test'), assert = require('node:assert'), M = require('../app/moteur.js'), E = require('../exemples/donnees/entree.json');
const T = s => s === 'J' || s === 'N';

/* Relecture écrite sans utiliser le contrôle du moteur */
function relire(e, g) {
  const err = [], d0 = M.toN(e.debut);
  for (const a of e.agents) {
    if (a.regime === 'forfait') continue;
    const s = g[a.id]; let suite = 0;
    for (let i = 0; i < s.length; i++) {
      suite = T(s[i]) ? suite + 1 : 0; if (suite > e.regles.consec) err.push(a.code + ' série');
      if (s[i] === 'N' && s[i + 1] === 'J') err.push(a.code + ' repos quotidien');
      if ([...s.slice(i, i + 7)].filter(T).length * 12 > 44) err.push(a.code + ' 44 h planifiées');
    }
    for (const c of e.voeux[a.id] || []) if (c.k === 'conge') for (const n of M.joursDe(c, d0, M.toN(e.fin))) if (T(s[n - d0])) err.push(a.code + ' congé');
  }
  return err;
}

test('le service fictif respecte les règles, avec très peu de postes à pourvoir', () => {
  const g = M.calcule(E), r = M.controle(E, g);
  assert.deepEqual(relire(E, g), []);
  assert.equal(r.alertes.filter(a => a.niv === 'bloquant').length, 0);
  assert.ok(r.trous.length <= 6, r.trous.length + ' trous sur 534 postes'); // la semaine de congé d'IDE-01 ne peut pas être entièrement couverte
});
test('même graine, même planning', () => assert.deepEqual(M.calcule({ ...E, graine: 3 }), M.calcule({ ...E, graine: 3 })));
test('en sous-effectif, le moteur laisse des trous plutôt que d\'enfreindre une règle', () => {
  const e = { ...E, fin: '2027-02-28', agents: E.agents.filter(a => a.equipe === 'sf').slice(0, 6) }, g = M.calcule(e), r = M.controle(e, g);
  assert.ok(r.trous.length > 0); assert.equal(r.alertes.filter(a => a.niv === 'bloquant').length, 0); assert.deepEqual(relire(e, g), []);
});
test('les règles tiennent à la jonction de deux périodes', () => {
  const g1 = M.calcule(E), avant = {}, d0 = M.toN(E.debut), fin = M.toN(E.fin);
  for (const a of E.agents) { avant[a.id] = {}; for (let n = fin - 13; n <= fin; n++) avant[a.id][M.toIso(n)] = g1[a.id][n - d0]; }
  const e = { ...E, debut: '2027-05-01', fin: '2027-05-31', avant, voeux: {} }, g2 = M.calcule(e);
  assert.equal(M.controle(e, g2).alertes.filter(a => a.niv === 'bloquant').length, 0);
  for (const a of E.agents) assert.ok(!(g1[a.id].at(-1) === 'N' && g2[a.id][0] === 'J'), a.code);
});
test('le contrôle voit une erreur ajoutée à la main', () => {
  const g = M.calcule(E); g.a01 = 'NJJJJJ' + g.a01.slice(6);
  const t = M.controle(E, g).alertes.filter(a => a.agent === 'a01' && a.niv === 'bloquant').map(a => a.txt).join(' ');
  assert.match(t, /Repos quotidien/); assert.match(t, /7 jours glissants/); assert.match(t, /consécutifs/);
});
test('un ancien réglage à 48 h planifiées est ramené à 44 h', () => { const r = M.normer({ repos: 12, max7: 48, max44: 44, consec: 3 }); assert.equal(r.max7, 44); assert.equal(r.sup7, 48); });
test('un quatrième poste sur 7 jours est signalé comme heures supplémentaires, un cinquième est bloquant', () => {
  const g = M.calcule(E), de = s => M.controle(E, { ...g, a01: s + 'R'.repeat(g.a01.length - s.length) }).alertes.filter(a => a.agent === 'a01' && /glissants/.test(a.txt));
  assert.equal(de('JJRJJRR')[0].niv, 'attention'); assert.equal(de('JJRJJRJ').filter(a => a.niv === 'bloquant').length, 1); assert.equal(de('JJRJRRR').length, 0);
});
test('les remplaçants sans heures supplémentaires passent en premier', () => {
  const l = M.candidats(E, M.calcule(E), 'sf', '2027-03-10', 'J'); assert.deepEqual(l.map(c => c.sup), l.map(c => c.sup).sort((a, b) => a - b));
});
test('une case verrouillée ne bouge pas', () => { const g = M.calcule({ ...E, verrous: { a01: { '2027-02-24': 'J' } } }); assert.equal(g.a01[23], 'J'); });
test('besoin une semaine sur deux, et volontariat qui l\'emporte', () => {
  const c = { k: 'repos', du: '2027-01-01', au: '2027-12-31', sem: [2], alt: 'paire' }, f = x => M.joursDe(x, M.toN('2027-02-01'), M.toN('2027-02-28')).map(M.toIso);
  assert.deepEqual(f(c), ['2027-02-10', '2027-02-24']); assert.deepEqual(f({ ...c, sauf: ['2027-02-10'] }), ['2027-02-24']);
});
test('semaines ISO et jours fériés', () => {
  assert.equal(M.semaine(M.toN('2026-12-31')), 53); assert.equal(M.semaine(M.toN('2027-01-04')), 1);
  assert.equal(M.ferie(M.toN('2027-03-29')), 'Lundi de Pâques'); assert.equal(M.ferie(M.toN('2027-05-06')), 'Ascension');
});
