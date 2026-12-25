#!/usr/bin/env node
/* Usage : node outils/calculer.js entree.json resultat.json [graine]
   Construit le planning puis le relit avec un contrôle indépendant. */
const fs = require('fs'), M = require('../app/moteur.js');
const [, , src, dst, graine] = process.argv;
if (!src || !dst) { console.error('Usage : node outils/calculer.js entree.json resultat.json [graine]'); process.exit(2); }
const e = JSON.parse(fs.readFileSync(src, 'utf8')); e.graine = +graine || 7;
const grille = M.calcule(e), c = M.controle(e, grille);
fs.writeFileSync(dst, JSON.stringify({ debut: e.debut, fin: e.fin, grille, ...c }, null, 1));
const n = c.alertes.filter(a => a.niv === 'bloquant').length;
console.log(`Règles enfreintes : ${n}. Postes à pourvoir : ${c.trous.reduce((s, t) => s + t.n, 0)}. Demandes entièrement tenues : ${c.voeux.filter(v => v.part > .999).length} sur ${c.voeux.length}.`);
process.exit(n ? 1 : 0);
