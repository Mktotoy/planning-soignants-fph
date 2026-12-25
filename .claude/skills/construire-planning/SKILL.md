---
name: construire-planning
description: Construit un planning de soignants avec le moteur du projet, d'Excel ou de JSON jusqu'au classeur final et aux brouillons de mails. À utiliser pour calculer, recalculer ou comparer des plannings.
---

# Construire un planning

Ne jamais placer les postes soi-même. Le moteur calcule, le cadre décide.

```bash
python outils/excel.py lire equipe.xlsx desiderata.xlsx entree.json
node outils/calculer.js entree.json resultat.json 1
python outils/excel.py ecrire entree.json resultat.json planning.xlsx
```

1. Vérifier la capacité avant de calculer (`Moteur.capacite`). Sous 100 %, le dire tout de suite.
2. Remplir `avant` avec les 14 derniers jours de la période précédente. Sinon, prévenir que la jonction n'est pas contrôlée.
3. Essayer 5 graines au moins. Garder celle qui a 0 règle enfreinte, puis le moins de postes à pourvoir, puis le plus de demandes tenues, puis le plus petit écart d'équité.
4. Présenter au cadre : postes à pourvoir avec date, demandes non tenues, trois plus gros écarts.
5. Un poste reste vide ? Proposer un renfort ou un échange. Ne pas relever une limite pour le remplir.
6. Mails : `outils/mails.py` crée des brouillons. Ne rien envoyer.
