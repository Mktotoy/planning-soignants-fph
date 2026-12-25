# Comment le moteur place les postes

1. **Préparation.** Chaque contrainte devient un coût par jour. Impératif 900, important 130, souhait 40.
2. **Part équitable.** Vendredis, samedis, dimanches, nuits et fériés à faire, plus les compteurs passés, répartis selon le temps dû.
3. **Première grille.** On remplit chaque poste avec la personne pour qui cela coûte le moins.
4. **Amélioration.** Recuit simulé : des centaines de milliers d'échanges, gardés s'ils améliorent la grille, parfois acceptés au début même s'ils la dégradent, pour sortir des impasses.
5. **Recommandations.** Un troisième poste d'affilée et une alternance entre jour et nuit coûtent un peu. Le moteur les évite sans se les interdire.
6. **Garantie.** Tout poste qui enfreint encore une règle bloquante est retiré et devient un poste à pourvoir. Exception : une case verrouillée n'est jamais modifiée, elle est signalée.
7. **Contrôle.** La grille finale est relue en entier.

Les poids se trouvent dans `coutAgent`, dans `app/moteur.js`. Changez-en un à la fois et comparez sur trois tirages : deux calculs avec une graine différente donnent deux plannings différents.

## Pourquoi ne pas demander le planning à l'IA

Un modèle de langage peut produire une grille crédible et fausse. Ici chaque règle est testée, et le même fichier avec la même graine redonne le même planning.
