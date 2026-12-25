---
name: relire-planning
description: Vérifie un planning de soignants existant (Excel, CSV, photo transcrite ou texte) au regard des règles de la fonction publique hospitalière et des recommandations du ministère. À utiliser quand on demande si un planning est légal, équitable ou soutenable.
---

# Relire un planning

1. Transcrire en une lettre par jour (J, N, R, C, T, A). Faire confirmer une ligne si la source est une image.
2. Demander les 14 jours précédents, la date de début de quinzaine du service, l'amplitude réelle et ce qui relève d'heures supplémentaires.
3. Construire `entree.json` puis appeler `Moteur.controle`. Ne pas compter de tête.
4. Compléter ce que le moteur ne contrôle pas : voir la fin de `docs/droit/01-textes.md`.

## Rendre

- **À corriger** : règle, date, code, source
- **À discuter** : recommandations non suivies (3 postes de suite, alternance rapide, rappels)
- **Équité** : vendredis, samedis, dimanches, nuits et fériés au prorata du temps dû
- **Non vérifié** : la liste, même courte

Ne pas conclure « ce planning est légal ». Écrire « aucun écart trouvé sur les règles contrôlées ».
