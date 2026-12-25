# Planning soignants FPH

[Français](#planning-soignants-fph) | [English](#hospital-staff-scheduling-kit)

Un kit ouvert pour construire, avec l'IA de votre choix, un outil de planning en 12 heures pour les infirmiers et les sages-femmes de la fonction publique hospitalière.

![Le planning du service fictif](docs/capture.png)

**Ce n'est pas un SaaS.** Pas de compte, pas d'abonnement, pas de serveur. Vous prenez le dossier, vous l'adaptez à votre service, il est à vous.

## Le principe

> L'IA lit les demandes. Un moteur de calcul place les postes. Le cadre décide.

Un modèle de langage comprend très bien « pas de nuit les semaines où j'ai mes enfants ». Il compte mal 48 heures glissantes sur dix-huit personnes et trois mois. Le kit sépare donc les deux métiers.

## Essayer en deux minutes

1. Téléchargez le dossier (bouton « Code », puis « Download ZIP »).
2. Ouvrez `app/index.html` dans votre navigateur.
3. Un service fictif est déjà chargé. Cliquez sur « Reconstruire le planning ».

Quand l'outil a besoin d'une IA, il affiche un texte à copier dans l'assistant de votre choix, et vous collez la réponse. Aucune clé d'API n'est nécessaire.

## Trois façons de l'utiliser

| Vous êtes | Commencez par |
|---|---|
| Cadre, sans compétence technique | `app/index.html`, puis `docs/01-cadrage.md` |
| À l'aise avec Excel | `modeles/excel/` et `exemples/excel/` |
| Prêt à construire votre version avec une IA | Donnez tout le dossier à votre assistant, avec `prompts/00-construire-l-outil.md` |

## Ce qu'il y a dans le dossier

```
app/                 L'outil, en deux fichiers lisibles, qui s'ouvre sans installation
docs/                Cadrage, règles, terrain, données, algorithme, RGPD
docs/droit/          Notes de droit : textes, juges, 12 heures, rappel sur repos
docs/syndicats/      Positions syndicales sourcées et datées, points communs
docs/conseils/       Conseils pour le cadre, les soignants, les représentants
.claude/skills/      Cinq compétences pour assistants IA
regles/fph.json      Les règles dans un format que l'IA et le code peuvent lire
prompts/             Sept prompts prêts à copier, et leur contrat BAML pour brancher une API
modeles/mails/       Huit mails à variables
modeles/excel/       Classeurs à remplir
modeles/charte.md    Charte de planning à discuter en équipe
exemples/            Un service fictif complet, d'Excel au planning calculé
outils/              Petits scripts : Excel, calcul, génération des mails
tests/               Vérification automatique des règles
AGENTS.md            Consignes pour les assistants de code
```

## Les desiderata sur deux niveaux

- **À l'année** : ce qui revient. Garde d'enfants, jour fixe, une semaine sur deux. Saisi une fois, repris à chaque période jusqu'à sa date de fin.
- **Ponctuel** : ce qui ne concerne que la période. Un mariage, une formation, une semaine de congés.

Les deux se cumulent. Si quelqu'un se porte volontaire un jour habituellement libre, le volontariat l'emporte ce jour-là. Les demandes refusées au cours des douze derniers mois pèsent davantage dans le calcul suivant.

## Droit et dialogue social

Le kit sépare toujours trois choses : ce qui est **obligatoire**, ce qui est **recommandé** et ce qui **se choisit**. Chaque règle porte sa source et son niveau de solidité. Les positions syndicales sont attribuées, datées, et aucune n'est recommandée.

- Une question de droit : [`docs/droit/`](docs/droit/README.md)
- Une réunion à préparer : [`docs/syndicats/`](docs/syndicats/README.md) et [`modeles/charte.md`](modeles/charte.md)
- La suite du projet : [`docs/07-ameliorations.md`](docs/07-ameliorations.md)

## De l'Excel au planning

Il faut Python 3 avec `openpyxl`, et Node 18 ou plus récent.

```bash
pip install openpyxl
python outils/excel.py lire exemples/excel/01-equipe.xlsx exemples/excel/02-desiderata.xlsx entree.json
node outils/calculer.js entree.json resultat.json
python outils/excel.py ecrire entree.json resultat.json planning.xlsx
```

## Préparer les mails

```bash
python outils/mails.py modeles/mails/05-planning-definitif.md exemples/donnees/service.json exemples/donnees/correspondance-exemple.csv sortie/mails exemples/donnees/entree.json exemples/donnees/resultat.json
```

Le script crée des brouillons `.eml`, un par personne, avec ses postes. Il n'envoie rien : vous relisez et vous envoyez.

## Limites

- Aide à la décision. Le tableau de service officiel reste celui de l'établissement.
- Les règles sont une synthèse datée, sans valeur juridique. Votre protocole local prime.
- Pas de garde de 24 heures, de valorisation des heures supplémentaires, de compte épargne-temps ni de paie.
- Le moteur cherche un bon planning, il ne prouve pas que c'est le meilleur.
- Un code reste une donnée personnelle s'il permet de retrouver quelqu'un. Lisez `docs/06-donnees-personnelles.md` avant tout usage réel.

## Contribuer

Les retours de terrain valent autant que le code : un protocole local, un roulement, un mail qui marche. Voir `CONTRIBUTING.md`.

Licence MIT.

---

# Hospital staff scheduling kit

[Français](#planning-soignants-fph) | [English](#hospital-staff-scheduling-kit)

An open kit to build, with the AI of your choice, a scheduling tool for nurses and midwives working 12-hour shifts in French public hospitals.

**This is not a SaaS.** No account, no subscription, no server. Take the folder, adapt it to your ward, it is yours.

The app, the documentation and the templates are in French, because the rules they apply are French. The engine and the method can be reused elsewhere: change the rules first.

## How it works

> AI reads the requests. A solver places the shifts. The manager decides.

A language model understands "no nights in the weeks I have my children" very well. It is poor at counting 48 rolling hours for eighteen people over three months. So the kit keeps the two jobs apart.

## Try it in two minutes

1. Download the folder ("Code" button, then "Download ZIP").
2. Open `app/index.html` in your browser.
3. A fictional ward is already loaded. Click "Reconstruire le planning" (rebuild the schedule).

When the tool needs an AI, it shows a text to copy into the assistant of your choice, and you paste the answer back. No API key needed.

## Three ways to use it

| You are | Start with |
|---|---|
| A ward manager with no technical background | `app/index.html`, then `docs/01-cadrage.md` |
| Comfortable with Excel | `modeles/excel/` and `exemples/excel/` |
| Ready to build your own version with an AI | Give the whole folder to your assistant, with `prompts/00-construire-l-outil.md` |

## What is in the folder

```
app/                 The tool, which opens without installation
docs/                Scope, rules, field problems, data model, algorithm, GDPR
docs/droit/          Labour law notes: texts, case law, 12-hour shifts, recalls
docs/syndicats/      Union positions, sourced and dated, and common ground
docs/conseils/       Advice for managers, staff and representatives
.claude/skills/      Five skills for AI assistants
regles/fph.json      The rules, readable by both AI and code
prompts/             Seven prompts to copy, and their BAML contract to plug in an API
modeles/mails/       Eight email templates with variables
modeles/excel/       Workbooks to fill in
modeles/charte.md    Scheduling charter to discuss with the team
exemples/            A complete fictional ward, from Excel to finished schedule
outils/              Small scripts: Excel, solver, email drafts
tests/               Automated checks of the rules
AGENTS.md            Instructions for coding assistants
```

## Two levels of requests

- **Year-round**: what keeps coming back, such as childcare, a fixed day off or every other week. Entered once, applied to every period until its end date.
- **One-off**: what only concerns this period, such as a wedding, a training day or a week of leave.

Both add up. If someone volunteers on a day they usually have off, the volunteering wins for that day. Requests refused in the last twelve months weigh more in the next run.

## Law and social dialogue

The kit always separates what is **mandatory**, what is **recommended** and what is **a choice**. Every rule carries its source and how solid it is. Union positions are attributed and dated, and none is endorsed. See `docs/droit/` and `docs/syndicats/` (in French).

## From Excel to schedule

You need Python 3 with `openpyxl`, and Node 18 or later.

```bash
pip install openpyxl
python outils/excel.py lire exemples/excel/01-equipe.xlsx exemples/excel/02-desiderata.xlsx entree.json
node outils/calculer.js entree.json resultat.json
python outils/excel.py ecrire entree.json resultat.json planning.xlsx
```

`outils/mails.py` then prepares one `.eml` draft per person, with their shifts. It never sends anything.

## Limits

- Decision support only. The hospital's official roster remains the reference.
- The rules are a dated summary with no legal value. Your local agreement takes precedence.
- No 24-hour shifts, overtime pay, time savings accounts or payroll.
- The solver looks for a good schedule. It does not prove it is the best one.
- A code is still personal data if it can lead back to someone. Read `docs/06-donnees-personnelles.md` before any real use.

## Contributing

Field feedback is worth as much as code: a local agreement, a rotation, an email that works. See `CONTRIBUTING.md`. Issues in English are welcome.

MIT licence.
