/* Mode local : permet d'ouvrir index.html sans compte, sans serveur et sans clé d'API.
   - les données restent dans ce navigateur (localStorage), avec sauvegarde et restauration en fichier ;
   - l'IA est celle de votre choix : la page affiche le prompt à copier, vous collez la réponse.
   Pour brancher une API ou une base partagée, remplacez db et sample ici : la page ne connaît que ces fonctions. */
if (!window.claude) {
  const CLE = 'planning-soignants', lire = () => { try { return JSON.parse(localStorage.getItem(CLE)); } catch (e) { return null; } };
  let D = lire() || JSON.parse(JSON.stringify(self.EXEMPLE || {}));
  const ecoute = [], garder = () => { try { localStorage.setItem(CLE, JSON.stringify(D)); } catch (e) { /* navigation privée */ } ecoute.forEach(f => f()); };
  const snap = p => ({ id: p.split('/').pop(), exists: p in D, data: () => D[p], metadata: { fromCache: false } });
  const suivre = f => { ecoute.push(f); setTimeout(f, 0); return () => ecoute.splice(ecoute.indexOf(f), 1); };
  const db = {
    doc: p => ({ set: async v => { D[p] = JSON.parse(JSON.stringify(v)); garder(); }, delete: async () => { delete D[p]; garder(); }, onSnapshot: f => suivre(() => f(snap(p))) }),
    collection: c => ({ onSnapshot: f => suivre(() => f({ docs: Object.keys(D).filter(k => k.startsWith(c + '/') && k.split('/').length === c.split('/').length + 1).map(snap), metadata: { fromCache: false } })) })
  };
  const enregistrer = (nom, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

  /* Copier-coller avec l'IA de son choix */
  const demander = prompt => new Promise((ok, ko) => {
    const d = document.createElement('dialog');
    d.innerHTML = '<div class="dl"><div class="dh"><h2>Passez par votre IA</h2></div><p>1. Copiez ce texte dans l\'assistant de votre choix. Relisez-le avant : il ne doit contenir aucun nom.</p><textarea id="ia-q" rows="7" readonly></textarea><p style="margin-top:8px"><button class="b" id="ia-c">Copier</button></p><p>2. Collez sa réponse ici.</p><textarea id="ia-r" rows="7"></textarea><p class="ko" id="ia-e"></p><div class="row"><button class="b p" id="ia-ok">Utiliser la réponse</button><button class="b" id="ia-ko">Annuler</button></div></div>';
    document.body.append(d); d.querySelector('#ia-q').value = prompt; d.showModal();
    const fin = f => { d.close(); d.remove(); f(); }, stop = () => fin(() => ko({ code: 'not_granted', message: 'annulé' }));
    d.querySelector('#ia-c').onclick = () => { const t = d.querySelector('#ia-q'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(prompt) : Promise.reject()).catch(() => document.execCommand('copy')); };
    d.querySelector('#ia-ko').onclick = stop; d.oncancel = e => { e.preventDefault(); stop(); };
    d.querySelector('#ia-ok').onclick = () => { const t = d.querySelector('#ia-r').value.trim(); if (t) fin(() => ok(t)); else d.querySelector('#ia-e').textContent = 'La réponse est vide.'; };
  });
  const sample = async p => ({ text: await demander(p) });
  sample.json = async p => { const t = await demander(p), a = t.indexOf('{'), b = t.lastIndexOf('}'); return JSON.parse(t.slice(a, b + 1)); };

  window.claude = { use: async n => ({ db, sample, downloads: { save: async f => enregistrer(f.filename, f.data) }, user: { id: async () => 'local', canEdit: async () => true } })[n] || null };

  addEventListener('DOMContentLoaded', () => {
    const f = document.createElement('footer'); f.className = 'w'; f.style.paddingBottom = '40px';
    f.innerHTML = '<p class="pt mut">Mode local : les données restent dans ce navigateur. Sauvegardez-les régulièrement.</p><div class="row"><button class="b s" id="sauve">Sauvegarder</button><label class="b s" style="display:inline-flex;align-items:center;cursor:pointer">Restaurer<input type="file" id="rest" accept=".json" style="display:none"></label></div>';
    document.body.append(f);
    document.getElementById('sauve').onclick = () => enregistrer('sauvegarde-planning.json', new Blob([JSON.stringify(D, null, 1)], { type: 'application/json' }));
    document.getElementById('rest').onchange = async e => { try { const o = JSON.parse(await e.target.files[0].text()); if (!Object.keys(o).every(k => k.includes('/'))) throw 0; D = o; garder(); location.reload(); } catch (x) { alert('Ce fichier n\'est pas une sauvegarde de planning.'); } };
  });
}
