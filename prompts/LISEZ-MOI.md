# Prompts

| Fichier | Quand |
|---|---|
| 00 | Adapter l'outil avec un assistant de code |
| 01 | Lire les besoins à l'année |
| 02 | Lire les demandes d'une période |
| 03 | Traduire une consigne du cadre |
| 04 | Expliquer les arbitrages |
| 05 | Comparer avec votre protocole local |
| 06 | Relire un tableau modifié à la main |

`baml/desiderata.baml` décrit les mêmes lectures 01 et 02 sous forme typée, pour qui branche une API. L'application n'en dépend pas.

L'application utilise ses propres versions des prompts 01 à 04, dans `app/index.html`, fonctions `demander` et `expliquer`. Si vous changez une règle ici, reportez-la là-bas.

Avant chaque envoi : pas de nom, pas de motif, une IA autorisée par votre établissement.
