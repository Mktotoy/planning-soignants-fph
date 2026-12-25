# Planning soignants FPH

[Français](#planning-soignants-fph) | [English](#hospital-staff-scheduling-kit)

Un kit ouvert pour construire, avec l'IA de votre choix, un outil de planning en 12 heures pour les infirmiers et les sages-femmes de la fonction publique hospitalière.

![Le planning du service fictif](docs/capture.png)

**Ce n'est pas un SaaS.** Pas de compte, pas d'abonnement, pas de serveur. Vous prenez le dossier, vous l'adaptez à votre service, il est à vous.

**Projet jeune, pas encore éprouvé en service réel.** Lisez les [limites et réticences](#limites-et-réticences) avant de vous en servir.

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

## Limites et réticences

À lire avant tout usage réel. Nous préférons que vous renonciez à l'outil plutôt que de lui faire trop confiance.

**Ce qui n'est pas prouvé**

- Le kit est jeune. Il a été testé sur un service fictif, pas encore dans un vrai service.
- La lecture des demandes n'a pas encore été évaluée avec de vraies IA. Une date mal comprise peut fausser tout un trimestre : le cadre relit chaque contrainte.
- Une grande partie du code et des documents a été écrite avec une IA. Aucun juriste, cadre de santé ou représentant du personnel ne les a encore validés.

**Ce que l'outil ne contrôle pas**

- Le repos de 36 h semaine par semaine, la moyenne de 39 h des cycles irréguliers, la durée annuelle et les pauses
- Les heures réellement faites : il vérifie le prévu, pas le réalisé
- Les compétences requises par poste, hors « en intégration »
- Les gardes de 24 h, les astreintes, la paie, les heures supplémentaires et le compte épargne-temps

« Aucune règle enfreinte » veut dire : parmi les règles contrôlées. Pas : ce planning est légal.

**Le droit et les syndicats**

- Les notes de droit sont une synthèse datée, sans valeur juridique. Certaines décisions sont résumées d'après des commentaires.
- La limite de 3 postes de 12 h sur 7 jours glissants suit la lecture d'un guide du ministère. Votre protocole local peut compter autrement.
- Le relevé des positions syndicales est incomplet et parfois ancien. Il n'engage aucune organisation.

**Les réticences que nous partageons**

- **Un outil ne crée pas de postes.** S'il manque des soignants, il le montre. Il ne doit pas servir à rendre le sous-effectif supportable sur le papier.
- **Les 12 heures ne vont pas de soi.** L'INRS et plusieurs syndicats alertent sur la santé. Ce kit les organise là où elles existent, il ne les recommande pas.
- **L'équité calculée n'est pas la justice.** Les poids et les priorités sont des choix humains. Ils se discutent avec l'équipe.
- **Le risque de surveillance est réel.** Compteurs et refus ne doivent servir ni à évaluer, ni à comparer les personnes.
- **L'habitude endort.** Un planning proposé en deux clics donne envie de ne plus le relire.
- **Un code n'est pas l'anonymat.** Dans une petite équipe, tout le monde reconnaît tout le monde.

**N'utilisez pas ce kit** pour imposer un planning sans discussion, pour justifier un refus par « c'est l'ordinateur », ou avec une IA que votre établissement n'a pas autorisée.

Le tableau de service officiel reste celui de l'établissement. Avant de commencer : [`docs/06-donnees-personnelles.md`](docs/06-donnees-personnelles.md) et [`docs/droit/`](docs/droit/README.md).

### À quoi sert le temps gagné

Notre mea culpa d'abord : ce kit a des défauts, nous en avons listé une partie, et vous en trouverez d'autres. Dites-le-nous, nous corrigerons.

L'IA vous aide à faire le travail pénible : lire quarante messages, compter des heures, recommencer une grille pour la cinquième fois. Elle ne fait pas le vôtre.

**Aux cadres responsables des plannings : ce temps n'est pas libéré pour rien.** Ce n'est pas une marge à remplir avec d'autres tableaux, ni un argument pour supprimer un poste de cadre. C'est du temps à passer avec les humains : écouter une équipe fatiguée, expliquer un refus de vive voix, accueillir une nouvelle collègue, être présent dans le service.

Si l'outil vous fait gagner deux heures et que personne dans l'équipe ne vous voit davantage, il a raté son but.

## Contribuer

Les retours de terrain valent autant que le code : un protocole local, un roulement, un mail qui marche. Voir `CONTRIBUTING.md`.

Licence MIT.

---

# Hospital staff scheduling kit

[Français](#planning-soignants-fph) | [English](#hospital-staff-scheduling-kit)

An open kit to build, with the AI of your choice, a scheduling tool for nurses and midwives working 12-hour shifts in French public hospitals.

**This is not a SaaS.** No account, no subscription, no server. Take the folder, adapt it to your ward, it is yours.

**Young project, not yet proven on a real ward.** Read the [limits and reservations](#limits-and-reservations) before using it.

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

## Limits and reservations

Read this before any real use. We would rather you gave up on the tool than trusted it too much.

**What is not proven**

- The kit is young. It has been tested on a fictional ward, not yet on a real one.
- Reading requests has not yet been evaluated with real AI models. One misread date can spoil a whole quarter, so the manager checks every constraint.
- Much of the code and documentation was written with an AI. No lawyer, ward manager or staff representative has validated it yet.

**What the tool does not check**

- The 36-hour weekly rest week by week, the 39-hour average of irregular cycles, yearly hours and breaks
- Hours actually worked: it checks the plan, not what happened
- Skills required per shift, apart from "in training"
- 24-hour shifts, on-call duty, payroll, overtime and time savings accounts

"No rule broken" means among the rules checked. It does not mean the schedule is legal.

**Law and unions**

- The legal notes are a dated summary with no legal value. Some rulings are summarised from commentary.
- The limit of three 12-hour shifts per rolling 7 days follows a ministry guide. Your local agreement may count differently.
- The survey of union positions is incomplete and sometimes old. It does not commit any organisation.

**Reservations we share**

- **A tool does not create jobs.** If staff are missing, it shows it. It must not be used to make understaffing look bearable on paper.
- **12-hour shifts are not a given.** The French occupational health institute (INRS) and several unions warn about health effects. This kit organises them where they exist. It does not recommend them.
- **Calculated fairness is not justice.** Weights and priorities are human choices, to be discussed with the team.
- **The risk of surveillance is real.** Counters and refusals must not be used to assess or compare people.
- **Habit dulls attention.** A schedule produced in two clicks makes you want to stop checking.
- **A code is not anonymity.** In a small team, everyone recognises everyone.

**Do not use this kit** to impose a schedule without discussion, to justify a refusal with "the computer decided", or with an AI your hospital has not approved.

The hospital's official roster remains the reference.

### What the time saved is for

First, our own admission: this kit has flaws. We have listed some of them, and you will find others. Tell us, and we will fix them.

AI helps you with the tedious work: reading forty messages, counting hours, redoing a grid for the fifth time. It does not do your job.

**To the managers in charge of schedules: this time is not freed up for nothing.** It is not spare capacity to fill with more spreadsheets, nor an argument for cutting a manager's post. It is time to spend with people: listening to a tired team, explaining a refusal in person, welcoming a new colleague, being present on the ward.

If the tool saves you two hours and nobody on the team sees more of you, it has missed its purpose.

## Contributing

Field feedback is worth as much as code: a local agreement, a rotation, an email that works. See `CONTRIBUTING.md`. Issues in English are welcome.

MIT licence.
