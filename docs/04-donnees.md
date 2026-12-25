# Modèle de données

Tout tient dans un fichier `entree.json`. Un exemple complet se trouve dans `exemples/donnees/`.

```json
{
  "debut": "2027-02-01", "fin": "2027-04-30",
  "postes": { "J": { "deb": 7, "amp": 12, "eff": 12 }, "N": { "deb": 19, "amp": 12, "eff": 12 } },
  "regles": { "repos": 12, "max7": 44, "sup7": 48, "max44": 44, "consec": 3 },
  "equipes": [{ "id": "sf", "nom": "Sages-femmes", "we": "VD", "besoins": { "J": [2,2,2,2,2,2,2], "N": [2,2,2,2,2,2,2] } }],
  "agents": [{ "id": "a02", "code": "SF-02", "equipe": "sf", "regime": "variable", "quotite": 100, "poste": "mixte", "off": [], "cpt": { "ven": 1, "sam": 2, "dim": 1, "nuit": 7, "fer": 0 } }],
  "voeux": { "a02": [{ "k": "repos", "du": "2027-01-01", "au": "2027-12-31", "sem": [4], "alt": "impaire", "p": 2, "an": 1, "note": "Vendredi libre" }] },
  "avant": { "a02": { "2027-01-31": "N" } },
  "verrous": { "a02": { "2027-02-03": "J" } }
}
```

`max7` borne ce que le calcul planifie, `sup7` ce qu'on peut atteindre avec des heures supplémentaires. `deux` et `blocs` (vrai par défaut) activent deux recommandations : 2 postes d'affilée plutôt que 3, et jours et nuits regroupés.

## Une contrainte

| Champ | Sens |
|---|---|
| `k` | `repos`, `conge`, `rtt`, `absence`, `travail` (volontaire), `jour` (pas de nuit), `nuit` (pas de jour), `serie` |
| `du`, `au` | Dates incluses |
| `sem` | Jours concernés, 0 lundi à 6 dimanche. Absent : tous |
| `alt` | `paire` ou `impaire`, numéro de semaine ISO |
| `p` | 3 impératif, 2 important, 1 souhait |
| `an` | 1 pour un besoin à l'année |
| `sauf` | Dates où un volontariat ponctuel l'emporte |
| `v` | Pour `serie` : `groupee` ou `espacee` |

Attention aux semaines paires : 2026 compte 53 semaines, donc deux semaines impaires se suivent au passage à 2027. Vérifiez avec la personne quelle semaine est la sienne.

## Le résultat

`grille` donne une chaîne par agent, une lettre par jour : `J` jour, `N` nuit, `R` repos, `C` congé, `T` RTT, `A` absence, `B` bureau. S'y ajoutent `alertes`, `trous`, `surplus`, `voeux` et `compteurs`.

`avant` contient les 14 jours précédents. Sans eux, les règles ne sont pas vérifiées à la jonction de deux périodes.
