# Mails

Les variables s'écrivent `{{ainsi}}`. Le script `outils/mails.py` les remplit et crée des brouillons `.eml`, un par destinataire. Il n'envoie rien.

| Mail | Moment | Destinataires |
|---|---|---|
| 01 | J-60 | Toute l'équipe |
| 02 | 5 jours avant la limite | Sans réponse seulement |
| 03 | Pendant la lecture | La personne concernée |
| 04 | J-45 | Toute l'équipe |
| 05 | J-15 au plus tard | Toute l'équipe |
| 06 | Avant la publication | La personne concernée |
| 07 | Dès qu'un poste manque | Les personnes que l'outil propose |
| 08 | 48 h avant au moins | La personne concernée |

- `service.json` : variables communes (période, dates, signature).
- `correspondance.csv` : `code;prenom;email`. À ranger dans `prive/`. Une colonne ajoutée devient une variable, utile pour les mails 03, 06, 07 et 08.
- `{{mes_postes}}` et `{{demandes_non_tenues}}` sont remplis depuis `entree.json` et `resultat.json`.

Le mail 07 vient en dernier recours : renfort, pool et échange d'abord. L'INRS et le ministère déconseillent de solliciter une personne sur son repos, même volontaire. Utilisez le canal qu'elle a choisi. Voir `docs/droit/04-rappel-sur-repos.md`.

Une variable oubliée arrête le script, pour éviter un mail à trous. Pour les mails 06 et 08, un appel vaut souvent mieux qu'un message : utilisez-les en confirmation.
