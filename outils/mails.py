#!/usr/bin/env python3
"""Crée des brouillons de mails. N'envoie rien.

  python outils/mails.py modele.md service.json correspondance.csv dossier_sortie [entree.json resultat.json]
"""
import csv, datetime as dt, json, re, sys
from email.message import EmailMessage
from pathlib import Path

JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
NOMS = {'J': 'jour', 'N': 'nuit', 'C': 'congé', 'T': 'RTT', 'A': 'absence ou formation', 'B': 'présence'}


def en_clair(d): return f'{JOURS[d.weekday()]} {"1er" if d.day == 1 else d.day} {MOIS[d.month - 1]}'


def planning(entree, resultat):
    """Texte des postes et des demandes non tenues, par code."""
    code = {a['id']: a['code'] for a in entree['agents']}; d0 = dt.date.fromisoformat(resultat['debut']); out = {}
    for i, c in code.items():
        l, mois = [], None
        for n, s in enumerate(resultat['grille'][i]):
            d = d0 + dt.timedelta(n)
            if s == 'R': continue
            if d.month != mois: mois = d.month; l.append(('\n' if l else '') + MOIS[mois - 1].capitalize())
            l.append(f'  {en_clair(d)} : {NOMS[s]}')
        out[c] = {'mes_postes': '\n'.join(l)}
    for i, c in code.items():
        k = sorted({j for v in resultat['voeux'] if v['agent'] == i for j in v['rate']})
        out[c]['demandes_non_tenues'] = ('Je n\'ai pas pu tenir vos demandes pour ces dates : ' + ', '.join(en_clair(dt.date.fromisoformat(j)) for j in k) + '. Parlons-en si l\'une d\'elles est importante.') if k else 'Vos demandes datées ont toutes pu être tenues.'
    return out


def remplir(texte, v):
    manque = sorted({m for m in re.findall(r'\{\{(\w+)\}\}', texte) if not str(v.get(m) or '').strip()})
    if manque: sys.exit(f'Variables sans valeur pour {v.get("code")} : {", ".join(manque)}. Aucun brouillon créé pour cette personne ni les suivantes.')
    return re.sub(r'\{\{(\w+)\}\}', lambda m: str(v[m[1]]), texte)


def main(a):
    if len(a) not in (4, 6): sys.exit(__doc__)
    lis = lambda f: Path(f).read_text(encoding='utf-8-sig')
    _, tete, corps = lis(a[0]).split('---\n', 2); objet = tete.split('objet:', 1)[1].strip(); commun = json.loads(lis(a[1])); perso = planning(json.loads(lis(a[4])), json.loads(lis(a[5]))) if len(a) == 6 else {}
    sortie = Path(a[3]); sortie.mkdir(parents=True, exist_ok=True); n = 0
    for p in csv.DictReader(lis(a[2]).splitlines(), delimiter=';'):
        v = {**commun, **perso.get(p['code'], {}), **{k: x for k, x in p.items() if k and x}}
        m = EmailMessage(); m['To'] = p['email']; m['Subject'] = remplir(objet, v); m['X-Unsent'] = '1'; m.set_content(remplir(corps, v).strip() + '\n')
        (sortie / f'{Path(a[0]).stem}_{re.sub(r"[^A-Za-z0-9-]", "", p["code"])}.eml').write_bytes(bytes(m)); n += 1
    print(f'{n} brouillon(s) dans {sortie}. Relisez-les avant envoi.')


if __name__ == '__main__': main(sys.argv[1:])
