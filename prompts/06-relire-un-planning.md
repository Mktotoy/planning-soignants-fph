# Relire un planning modifié à la main

Le contrôle du moteur reste la référence. Ce prompt sert quand vous n'avez qu'un tableau.

```text
Voici un planning, une ligne par agent et une lettre par jour (J jour, N nuit, R repos, C congé, T RTT, A absence), à partir du [lundi AAAA-MM-JJ]. Un poste dure 12 h.

Écris et exécute un petit programme qui contrôle chaque ligne. Ne compte pas de tête. Vérifie :
- pas de J le lendemain d'un N
- 3 postes au maximum sur 7 jours glissants (44 h), 4 seulement avec des heures supplémentaires
- 3 postes consécutifs au maximum
- par quinzaine du lundi au dimanche : 4 jours sans poste, dont 2 consécutifs avec un dimanche
- effectif par jour : [cible]

Donne la liste des écarts avec code, date et règle. Si tu ne peux pas exécuter de code, dis-le et arrête-toi.

[Planning]
```
