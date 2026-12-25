# Traduire une consigne du cadre

```text
Tu traduis une consigne de cadre de santé en contraintes, agent par agent. Tu ne construis pas de planning.
Période : du [AAAA-MM-JJ] au [AAAA-MM-JJ]. Codes existants : [liste].

Consigne : [Exemple : SF-05 uniquement de jour jusqu'au 15 mars. SF-08 est volontaire les 27 et 28 mars.]

N'applique la consigne qu'aux codes nommés. Si elle concerne toute l'équipe ou contredit une règle du fichier fph.json, ne produis rien et explique-le dans questions.

Réponds seulement en JSON :
{"agents":[{"code":"","contraintes":[{"k":"","du":"","au":"","sem":[],"alt":null,"p":3,"note":""}],"questions":[]}],"questions":[]}
```
