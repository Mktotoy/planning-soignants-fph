#!/usr/bin/env python3
"""Passerelle Excel du projet.

  python outils/excel.py modeles                         crée les classeurs vierges et d'exemple
  python outils/excel.py lire equipe.xlsx desiderata.xlsx entree.json
  python outils/excel.py ecrire entree.json resultat.json planning.xlsx
"""
import json, sys, datetime as dt
from pathlib import Path
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation

RACINE = Path(__file__).resolve().parent.parent
JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
GRADES = {'sf1': 'Sage-femme, 1er grade', 'sf2': 'Sage-femme, 2e grade', 'cmai': 'Coordonnateur en maïeutique', 'ide1': 'Infirmier en soins généraux, grade 1',
          'ide2': 'Infirmier en soins généraux, grade 2', 'ideb': 'Infirmier catégorie B', 'spe': 'Infirmier spécialisé', 'cds': 'Cadre de santé', 'css': 'Cadre supérieur de santé',
          'as': 'Aide-soignant', 'ap': 'Auxiliaire de puériculture', 'aut': 'Autre'}
REGIMES = {'jour': 'Repos fixe', 'variable': 'Repos variable', 'nuit': 'Nuit exclusive', 'forfait': 'Forfait jours'}
POSTES = {'mixte': 'Jour et nuit', 'jour': 'Jour seulement', 'nuit': 'Nuit seulement'}
WE = {'VD': 'Vendredi + dimanche / samedi', 'SD': 'Samedi + dimanche', 'VSD': 'Vendredi + samedi + dimanche', 'libre': 'Libre'}
TYPES = {'repos': 'Repos', 'conge': 'Congé', 'rtt': 'RTT', 'absence': 'Absence', 'travail': 'Volontaire', 'jour': 'Pas de nuit', 'nuit': 'Pas de jour'}
RYTHME = {'groupee': 'Gardes groupées', 'espacee': 'Gardes espacées'}
PRIO = {3: 'Impératif', 2: 'Important', 1: 'Souhait'}
inv = lambda d: {v: k for k, v in d.items()}

F, G, BLEU = Font(name='Arial', size=10), Font(name='Arial', size=10, bold=True), Font(name='Arial', size=10, color='0000FF')
TETE, SAISIE, TRAIT = PatternFill('solid', fgColor='5A1742'), PatternFill('solid', fgColor='FFF7DB'), Border(bottom=Side(style='thin', color='E6DAE1'))
COUL = {'J': ('FFC940', '2A0F20'), 'N': ('2D2F7E', 'FFFFFF'), 'C': ('FF9A7A', '2A0F20'), 'T': ('FFD3C4', '2A0F20'), 'A': ('D9CCD3', '2A0F20')}


def entete(ws, r, vals, larg=None):
    for i, v in enumerate(vals, 1):
        c = ws.cell(r, i, v); c.font = Font(name='Arial', size=10, bold=True, color='FFFFFF'); c.fill = TETE
        c.alignment = Alignment(wrap_text=True, vertical='center')
        if larg: ws.column_dimensions[L(i)].width = larg[i - 1]
    ws.row_dimensions[r].height = 32


def ligne(ws, r, vals, calc=()):
    for i, v in enumerate(vals, 1):
        c = ws.cell(r, i, v); c.border = TRAIT; c.alignment = Alignment(vertical='top', wrap_text=isinstance(v, str) and len(v) > 30)
        if i in calc: c.font = F
        else: c.font = BLEU; c.fill = SAISIE
        if isinstance(v, dt.date): c.number_format = 'dd/mm/yyyy'


def notice(wb, titre, lignes):
    ws = wb.active; ws.title = 'Lisez-moi'; ws.column_dimensions['A'].width = 100
    ws['A1'] = titre; ws['A1'].font = Font(name='Arial', size=16, bold=True, color='5A1742')
    for i, t in enumerate(lignes, 3): ws.cell(i, 1, t).font = F; ws.cell(i, 1).alignment = Alignment(wrap_text=True)
    ws.sheet_view.showGridLines = False


def liste(ws, vals, plage):
    d = DataValidation(type='list', formula1='"' + ','.join(vals) + '"', allow_blank=True) if len(','.join(vals)) < 250 and not any(',' in v for v in vals) else None
    if d: ws.add_data_validation(d); d.add(plage)


# ---------- Classeur équipe ----------
COL_EQ = ['Code', 'Équipe', 'Grade', 'Régime', 'Quotité', 'Jours par semaine', 'Cycle (h par semaine)', 'Postes', 'Jours toujours off', 'En intégration', 'Congés pris', 'dont hors saison',
          'RTT pris', 'Vendredis', 'Samedis', 'Dimanches', 'Nuits', 'Fériés', 'Durée annuelle due (h)', 'Congés annuels', 'Congés restants', 'Jours hors saison', 'RTT annuels', 'RTT restants']


def classeur_equipe(e, agents, dst):
    wb = Workbook()
    notice(wb, 'Équipe, besoins et règles', [
        'Les cellules jaunes à texte bleu se remplissent. Les colonnes à texte noir sont calculées.',
        'Un code par personne. N\'écrivez aucun nom : la correspondance reste dans un fichier privé, hors du projet.',
        'Équipe : une ligne par agent. Jours toujours off : par exemple « Mer » ou « Mer, Ven ».',
        'Compteurs : vendredis, samedis, dimanches, nuits et fériés déjà faits avant la période, pour l\'équité.',
        'Besoins : nombre de personnes par poste et par jour. Un jour férié utilise la colonne Dim.',
        'Congés annuels : 5 fois le nombre de jours travaillés par semaine (décret 2002-8). Ils ne dépendent pas du grade.',
        'RTT annuels : barème de l\'onglet Regles, au prorata de la quotité. Votre protocole local prime.',
        'Toutes les données livrées sont fictives.'])
    ws = wb.create_sheet('Equipe'); entete(ws, 1, COL_EQ, [10, 15, 32, 16, 9, 10, 11, 15, 13, 12, 9, 9, 8, 10, 10, 10, 8, 8, 13, 10, 10, 10, 9, 9]); ws.freeze_panes = 'B2'
    for r, a in enumerate(agents, 2):
        q, p, c = a.get('quotite', 100) / 100, a.get('pris', {}), a.get('cpt', {})
        ligne(ws, r, [a['code'], next(x['nom'] for x in e['equipes'] if x['id'] == a['equipe']), GRADES.get(a.get('grade'), 'Autre'), REGIMES[a['regime']], q, a.get('joursSem', 5), a.get('hebdo', 35),
                      POSTES[a.get('poste', 'mixte')], ', '.join(JOURS[i] for i in a.get('off', [])) or None, 'Oui' if a.get('junior') else 'Non', p.get('ca', 0), p.get('cahs', 0), p.get('rtt', 0),
                      *(c.get(k, 0) for k in ('ven', 'sam', 'dim', 'nuit', 'fer')),
                      f'=ROUND(E{r}*INDEX(Regles!$B$12:$B$15,MATCH(D{r},Regles!$A$12:$A$15,0)),0)', f'=5*F{r}', f'=T{r}+V{r}-K{r}', f'=IF(L{r}>=6,2,IF(L{r}>=3,1,0))',
                      f'=IF(D{r}="Forfait jours",20,INDEX(Regles!$B$19:$B$24,MATCH(G{r},Regles!$A$19:$A$24,1)))*E{r}', f'=W{r}-M{r}'], range(19, 25))
        ws.cell(r, 5).number_format = '0%'; ws.cell(r, 19).number_format = '#,##0'
        for k in (23, 24): ws.cell(r, k).number_format = '0.0'
    liste(ws, REGIMES.values(), 'D2:D200'); liste(ws, POSTES.values(), 'H2:H200'); liste(ws, ['Oui', 'Non'], 'J2:J200')
    wb2 = wb.create_sheet('Besoins'); entete(wb2, 1, ['Équipe', 'Règle de week-end', 'Poste', *JOURS], [20, 32, 10, *[7] * 7]); r = 2
    for q in e['equipes']:
        for k, n in (('J', 'Jour'), ('N', 'Nuit')): ligne(wb2, r, [q['nom'], WE[q['we']], n, *q['besoins'][k]]); r += 1
    liste(wb2, WE.values(), 'B2:B60'); liste(wb2, ['Jour', 'Nuit'], 'C2:C60')
    w3 = wb.create_sheet('Regles'); w3.column_dimensions['A'].width = 44; w3.column_dimensions['B'].width = 14; w3.column_dimensions['C'].width = 80
    P, R = e['postes'], e['regles']
    entete(w3, 1, ['Paramètre', 'Valeur', 'Commentaire'])
    for i, l in enumerate([['Début du poste de jour (h)', P['J']['deb'], 'Usage du service'], ['Début du poste de nuit (h)', P['N']['deb'], 'Usage du service'], ['Amplitude d\'un poste (h)', P['J']['amp'], '12 h maximum, par dérogation du chef d\'établissement (décret 2002-9, art. 7)'],
                           ['Temps effectif d\'un poste (h)', P['J']['eff'], 'Selon le protocole local'], ['Repos quotidien minimal (h)', R['repos'], '12 h, 11 h possibles par accord collectif (décret 2021-1544)'], ['Planifié sur 7 jours glissants, maximum (h)', R['max7'], 'Hors heures supplémentaires. En 12 h : 3 postes (guide DGOS 2016, p. 8)'],
                           ['Repère par semaine civile (h)', R['max44'], 'Hors heures supplémentaires'], ['Postes consécutifs maximum', R['consec'], '3 au plus en 12 h (instruction DGOS du 7 janvier 2015). Le ministère recommande de viser 2'], ['Plafond absolu sur 7 jours (h)', R.get('sup7', 48), 'Heures supplémentaires comprises (décret 2002-9)']], 2): ligne(w3, i, l, (1, 3))
    entete(w3, 11, ['Régime', 'Heures par an', 'Source'])
    s = 'https://www.justice.fr/fiche/duree-travail-fonction-publique-hospitaliere-fph'
    for i, l in enumerate([['Repos fixe', 1607, s], ['Repos variable', 1582, 'Au moins 10 dimanches ou fériés par an. ' + s], ['Nuit exclusive', 1476, s], ['Forfait jours', 1607, '208 jours par an en réalité. Valeur horaire indicative, non utilisée par le moteur']], 12): ligne(w3, i, l, (1, 3)); w3.cell(i, 2).number_format = '#,##0'
    entete(w3, 18, ['Cycle à partir de (h par semaine)', 'RTT par an', 'Source'])
    for i, l in enumerate([[35, 0], [35.5, 3], [36, 6], [37, 12], [38, 18], [39, 20]], 19): ligne(w3, i, [*l, 'Barème repris par la MACSF, à confronter au protocole local'], (3,))
    for x in wb: x.page_setup.orientation = 'landscape'; x.page_setup.fitToHeight = 0; x.sheet_properties.pageSetUpPr.fitToPage = True
    wb.save(dst)


# ---------- Classeur desiderata ----------
def classeur_voeux(e, agents, dst):
    wb = Workbook(); code = {a['id']: a['code'] for a in e['agents']}
    notice(wb, 'Desiderata', [
        'Deux niveaux qui se cumulent.',
        'A l\'annee : ce qui revient (garde d\'enfants, jour fixe, semaine sur deux). Saisi une fois, repris à chaque période jusqu\'à sa date de fin.',
        'Ponctuel : ce qui ne concerne que la période en cours.',
        'Textes : ce que l\'agent a écrit. Une IA le traduit en lignes des deux onglets (voir le dossier prompts), puis le cadre vérifie.',
        'Jours : « Mer » ou « Lun, Mar ». Vide = tous les jours. Semaines : Paires, Impaires ou vide (numéro de semaine ISO).',
        'Priorité : Impératif, Important ou Souhait. Un congé posé est impératif.',
        'Gardes groupées ou espacées : préférence de rythme, sans date.',
        'N\'écrivez jamais de motif médical ou familial dans le libellé.',
        'Toutes les données livrées sont fictives.'])
    t = wb.create_sheet('Textes'); entete(t, 1, ['Code', 'À l\'année, dans ses mots', 'Cette période, dans ses mots'], [10, 60, 75])
    for r, a in enumerate(agents, 2): x = e.get('textes', {}).get(a['id'], {}); ligne(t, r, [a['code'], x.get('annee') or None, x.get('periode') or None])
    w = {}
    for nom, an in (('A l\'annee', 1), ('Ponctuel', 0)):
        ws = w[an] = wb.create_sheet(nom); entete(ws, 1, ['Code', 'Type', 'Du', 'Au', 'Jours', 'Semaines', 'Priorité', 'Libellé neutre'], [10, 15, 13, 13, 14, 12, 12, 34]); r = 2; ws.freeze_panes = 'A2'
        for a in agents:
            for c in e['voeux'].get(a['id'], []):
                if bool(c.get('an')) != bool(an): continue
                if c['k'] == 'serie': ligne(ws, r, [code[a['id']], RYTHME[c['v']], None, None, None, None, PRIO[c['p']], c.get('note')]); r += 1; continue
                ligne(ws, r, [code[a['id']], TYPES[c['k']], dt.date.fromisoformat(c['du']), dt.date.fromisoformat(c['au']), ', '.join(JOURS[i] for i in c.get('sem', [])) or None, {'paire': 'Paires', 'impaire': 'Impaires'}.get(c.get('alt')), PRIO[c['p']], c.get('note')]); r += 1
        liste(ws, [*TYPES.values(), *RYTHME.values()], 'B2:B400'); liste(ws, ['Paires', 'Impaires'], 'F2:F400'); liste(ws, PRIO.values(), 'G2:G400')
    p = wb.create_sheet('Periode', 1); entete(p, 1, ['Paramètre', 'Valeur'], [30, 16]); ligne(p, 2, ['Début', dt.date.fromisoformat(e['debut'])], (1,)); ligne(p, 3, ['Fin', dt.date.fromisoformat(e['fin'])], (1,))
    wb.save(dst)


# ---------- Lecture ----------
def jours(v): return [i for i, j in enumerate(JOURS) if v and j.lower() in str(v).lower().replace(' ', '').split(',')]
def iso(v): return v.date().isoformat() if isinstance(v, dt.datetime) else v.isoformat() if isinstance(v, dt.date) else dt.datetime.strptime(str(v).strip(), '%d/%m/%Y').date().isoformat()
def rangs(ws): return [r for r in ws.iter_rows(min_row=2, values_only=True) if r[0]]
def stop(m): sys.exit('Erreur : ' + m)


def lire(f_eq, f_vx, dst):
    a, b = load_workbook(f_eq, data_only=True), load_workbook(f_vx, data_only=True); R = {i: r[1] for i, r in enumerate(a['Regles'].iter_rows(min_row=1, max_row=10, values_only=True), 1)}
    eqs = {}
    for r in rangs(a['Besoins']):
        q = eqs.setdefault(r[0], {'id': f'e{len(eqs) + 1}', 'nom': r[0], 'we': inv(WE).get(r[1], 'libre'), 'besoins': {'J': [0] * 7, 'N': [0] * 7}}); q['besoins']['J' if r[2] == 'Jour' else 'N'] = [int(x or 0) for x in r[3:10]]
    ag, ids = [], {}
    for i, r in enumerate(rangs(a['Equipe']), 1):
        if r[0] in ids: stop(f'le code {r[0]} apparaît deux fois.')
        if r[1] not in eqs: stop(f'l\'équipe « {r[1]} » de {r[0]} n\'existe pas dans l\'onglet Besoins.')
        if r[3] not in inv(REGIMES): stop(f'régime inconnu pour {r[0]} : {r[3]}')
        ids[r[0]] = f'g{i}'
        ag.append({'id': f'g{i}', 'code': r[0], 'equipe': eqs[r[1]]['id'], 'grade': inv(GRADES).get(r[2], 'aut'), 'regime': inv(REGIMES)[r[3]], 'quotite': round((r[4] or 1) * 100), 'joursSem': r[5] or 5, 'hebdo': r[6] or 35, 'poste': inv(POSTES).get(r[7], 'mixte'),
                   'off': jours(r[8]), 'junior': r[9] == 'Oui', 'actif': True, 'ordre': i, 'pris': {'ca': r[10] or 0, 'cahs': r[11] or 0, 'rtt': r[12] or 0}, 'cpt': dict(zip(('ven', 'sam', 'dim', 'nuit', 'fer'), (x or 0 for x in r[13:18])))})
    vx, tx = {}, {}
    for nom, an in (('A l\'annee', 1), ('Ponctuel', 0)):
        for r in rangs(b[nom]):
            if r[0] not in ids: stop(f'code inconnu dans l\'onglet {nom} : {r[0]}')
            if r[1] in inv(RYTHME): vx.setdefault(ids[r[0]], []).append({'k': 'serie', 'v': inv(RYTHME)[r[1]], 'p': 1, 'note': r[7] or r[1], **({'an': 1} if an else {})}); continue
            if r[1] not in inv(TYPES) or not r[2]: stop(f'ligne incomplète pour {r[0]} dans l\'onglet {nom}.')
            c = {'k': inv(TYPES)[r[1]], 'du': iso(r[2]), 'au': iso(r[3] or r[2]), 'p': inv(PRIO).get(r[6], 1), 'note': r[7] or r[1]}
            if c['au'] < c['du']: stop(f'dates inversées pour {r[0]} dans l\'onglet {nom}.')
            if jours(r[4]): c['sem'] = jours(r[4])
            if r[5]: c['alt'] = 'paire' if str(r[5]).lower().startswith('p') else 'impaire'
            if an: c['an'] = 1
            vx.setdefault(ids[r[0]], []).append(c)
    for l in vx.values():  # un volontariat ponctuel l'emporte, ce jour-là, sur le repos annuel
        sauf = [(dt.date.fromisoformat(c['du']) + dt.timedelta(n)).isoformat() for c in l if c['k'] == 'travail' and not c.get('an') for n in range((dt.date.fromisoformat(c['au']) - dt.date.fromisoformat(c['du'])).days + 1)]
        for c in l:
            if sauf and c.get('an') and c['k'] == 'repos': c['sauf'] = sauf
    for r in rangs(b['Textes']):
        if r[0] in ids: tx[ids[r[0]]] = {'annee': r[1] or '', 'periode': r[2] or ''}
    poste = lambda d: {'deb': d, 'amp': R[4], 'eff': R[5]}
    e = {'debut': iso(b['Periode']['B2'].value), 'fin': iso(b['Periode']['B3'].value), 'equipes': list(eqs.values()), 'postes': {'J': poste(R[2]), 'N': poste(R[3])}, 'regles': {'repos': R[6], 'max7': R[7], 'sup7': R[10] or 48, 'max44': R[8], 'consec': R[9], 'deux': True, 'blocs': True}, 'agents': ag, 'voeux': vx, 'textes': tx, 'avant': {}, 'verrous': {}}
    Path(dst).write_text(json.dumps(e, ensure_ascii=False, indent=1), encoding='utf-8'); print(f'{len(ag)} agents, {sum(map(len, vx.values()))} contraintes lues.')


# ---------- Planning calculé ----------
def ecrire(f_e, f_r, dst):
    e, r = json.loads(Path(f_e).read_text(encoding='utf-8')), json.loads(Path(f_r).read_text(encoding='utf-8')); d0 = dt.date.fromisoformat(r['debut']); n = (dt.date.fromisoformat(r['fin']) - d0).days + 1
    wb = Workbook(); notice(wb, f'Planning du {d0:%d/%m/%Y} au {dt.date.fromisoformat(r["fin"]):%d/%m/%Y}', [
        'Planning : J jour, N nuit, C congé annuel, T RTT, A absence, B présence au bureau, vide = repos. Les cellules se modifient, les totaux suivent.',
        'Lignes de couverture : effectif présent et cible. Un manque apparaît en rouge.', 'Equite : postes par agent, calculés depuis la grille.', 'A traiter : relevé du contrôle automatique, à la date du calcul. Il ne se met pas à jour si vous modifiez la grille.',
        'Une cellule modifiée à la main n\'est plus vérifiée. Relancez le contrôle ou reprenez le prompt 06.'])
    ws = wb.create_sheet('Planning'); entete(ws, 1, ['Code', 'Équipe', *[None] * n]); entete(ws, 2, ['', '', *[None] * n]); ws.column_dimensions['A'].width = 11; ws.column_dimensions['B'].width = 15; ws.freeze_panes = 'C3'; der = L(n + 2)
    for i in range(n):
        d = d0 + dt.timedelta(i); a, b = ws.cell(1, i + 3, d), ws.cell(2, i + 3, JOURS[d.weekday()]); a.number_format = 'dd/mm'; ws.column_dimensions[L(i + 3)].width = 6
        for c in (a, b): c.alignment = Alignment(horizontal='center')
    li, rang, cov = 3, {}, []
    for q in e['equipes']:
        l = [a for a in e['agents'] if a['equipe'] == q['id']]
        if not l: continue
        h = li
        for a in l:
            ws.cell(li, 1, a['code']).font = G; ws.cell(li, 2, q['nom']).font = F; rang[a['id']] = li
            for i, s in enumerate(r['grille'][a['id']]): c = ws.cell(li, i + 3, None if s == 'R' else s); c.font = F; c.alignment = Alignment(horizontal='center'); c.border = TRAIT
            li += 1
        if not any(q['besoins']['J'] + q['besoins']['N']): li += 1; continue
        trou = {(t['iso'], t['poste']) for t in r['trous'] if t['equipe'] == q['id']}
        for k, t in (('J', 'Jour'), ('N', 'Nuit')):
            ws.cell(li, 1, t).font = G; ws.cell(li, 2, 'présents').font = F; ws.cell(li + 1, 2, 'cible').font = F
            for i in range(n):
                d = d0 + dt.timedelta(i); c = L(i + 3); x = ws.cell(li, i + 3, f'=COUNTIF({c}{h}:{c}{h + len(l) - 1},"{k}")'); x.font = F
                ferie = d.isoformat() in FERIES(d.year); y = ws.cell(li + 1, i + 3, q['besoins'][k][6 if ferie else d.weekday()]); y.font = BLEU
                x.alignment = y.alignment = Alignment(horizontal='center')
            ws.conditional_formatting.add(f'C{li}:{der}{li}', FormulaRule(formula=[f'C{li}<C{li + 1}'], fill=PatternFill('solid', bgColor='C3122F'), font=Font(color='FFFFFF', bold=True))); li += 2
        li += 1
    for k, (bg, fg) in COUL.items(): ws.conditional_formatting.add(f'C3:{der}{li}', CellIsRule(operator='equal', formula=[f'"{k}"'], fill=PatternFill('solid', bgColor=bg), font=Font(color=fg, bold=True)))
    ws.conditional_formatting.add(f'C3:{der}{li}', FormulaRule(formula=['OR(C$2="Sam",C$2="Dim")'], fill=PatternFill('solid', bgColor='FAF4F7')))
    q = wb.create_sheet('Equite'); entete(q, 1, ['Code', 'Équipe', 'Postes', 'Heures', 'Heures dues', 'Écart', 'Vendredis', 'Samedis', 'Dimanches', 'Nuits', 'Congés', 'RTT'], [11, 15, 9, 10, 12, 9, 11, 10, 11, 9, 9, 9]); q.freeze_panes = 'B2'; j = 2
    q['N1'] = 'Heures par poste'; q['N1'].font = G; q['N2'] = e['postes']['J']['eff']; q['N2'].font = BLEU; q['N2'].fill = SAISIE; q.column_dimensions['N'].width = 18
    for a in e['agents']:
        if a['regime'] == 'forfait': continue
        x = rang[a['id']]; p = f'Planning!$C${x}:${der}${x}'; jr = f'Planning!$C$2:${der}$2'; we = lambda s: f'=COUNTIFS({jr},"{s}",{p},"J")+COUNTIFS({jr},"{s}",{p},"N")'
        ligne(q, j, [a['code'], f'=Planning!B{x}', f'=COUNTIF({p},"J")+COUNTIF({p},"N")', f'=C{j}*$N$2', round(r['compteurs'][a['id']]['cible']), f'=D{j}-E{j}', we('Ven'), we('Sam'), we('Dim'), f'=COUNTIF({p},"N")', f'=COUNTIF({p},"C")', f'=COUNTIF({p},"T")'], (1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12)); j += 1
    z = wb.create_sheet('A traiter'); entete(z, 1, ['Nature', 'Agent ou équipe', 'Date', 'Détail'], [22, 18, 13, 90]); j = 2; code = {a['id']: a['code'] for a in e['agents']}; en = {q['id']: q['nom'] for q in e['equipes']}
    L_ = [['Poste à pourvoir', en[t['equipe']], t['iso'], ('Jour' if t['poste'] == 'J' else 'Nuit') + f', il manque {t["n"]}'] for t in r['trous']] + [['Règle enfreinte' if t['niv'] == 'bloquant' else 'Attention', code[t['agent']], t['iso'], t['txt']] for t in r['alertes']] + [['Demande non tenue', code[v['agent']], i, v['v']['note']] for v in r['voeux'] for i in v['rate']]
    for t in L_ or [['Rien à signaler', None, None, 'Postes couverts, règles et demandes tenues.']]: ligne(z, j, [t[0], t[1], dt.date.fromisoformat(t[2]) if t[2] else None, t[3]], (1, 2, 3, 4)); j += 1
    ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToHeight = 0; ws.page_setup.fitToWidth = max(1, round(n / 30)); ws.print_title_cols = 'A:B'; ws.print_title_rows = '1:2'; ws.sheet_properties.pageSetUpPr.fitToPage = True; wb.active = 1; wb.save(dst); print('Planning écrit :', dst)


def FERIES(y, _c={}):
    if y not in _c:
        a, b, c = y % 19, y // 100, y % 100; d, e = divmod(b, 4); h = (19 * a + b - d - (b - (b + 8) // 25 + 1) // 3 + 15) % 30; i, k = divmod(c, 4); l = (32 + 2 * e + 2 * i - h - k) % 7; m = (a + 11 * h + 22 * l) // 451
        mo, jo = divmod(h + l - 7 * m + 114, 31); p = dt.date(y, mo, jo + 1); _c[y] = {f'{y}-{x}' for x in ('01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25')} | {(p + dt.timedelta(n)).isoformat() for n in (1, 39, 50)}
    return _c[y]


def modeles():
    e = json.loads((RACINE / 'exemples/donnees/entree.json').read_text(encoding='utf-8')); x = RACINE / 'exemples/excel'; m = RACINE / 'modeles/excel'
    classeur_equipe(e, e['agents'], x / '01-equipe.xlsx'); classeur_voeux(e, e['agents'], x / '02-desiderata.xlsx')
    un = [a for a in e['agents'] if a['code'] == 'SF-02']; classeur_equipe({**e, 'equipes': e['equipes'][:1]}, un, m / 'equipe-vierge.xlsx'); classeur_voeux(e, un, m / 'desiderata-vierge.xlsx')


if __name__ == '__main__':
    c, a = (sys.argv + [''])[1], sys.argv[2:]
    if c == 'modeles': modeles()
    elif c == 'lire' and len(a) == 3: lire(*a)
    elif c == 'ecrire' and len(a) == 3: ecrire(*a)
    else: sys.exit(__doc__)
