#!/usr/bin/env python3
# Construit data/aoe2/{base,db}.json et img/aoe2/*.webp pour Age of Empires II: Definitive Edition.
# Usage : python3 -I tools/build_aoe2.py <dossier du dépôt aoe2techtree> [<dossier Natural Earth>]
#   aoe2techtree : github.com/SiegeEngineers/aoe2techtree (MIT, licence dans tools/aoe2/) : données du jeu et textes officiels français
#   Natural Earth : mêmes fichiers que tools/build_cartes.mjs ; sans lui, les illustrations de civ existantes sont gardées
# Les textes propres au site (style, forces, plan de jeu) sont dans tools/aoe2/civs.json.
import json, re, sys
from collections import Counter, defaultdict
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools')); import atlas
SRC = Path(sys.argv[1])
OUT, IMG = ROOT / 'data/aoe2', ROOT / 'img/aoe2'
J = lambda p: json.loads(p.read_text(encoding='utf-8'))
raw, FR, EN = J(SRC / 'data/data.json'), J(SRC / 'data/locales/fr/strings.json'), J(SRC / 'data/locales/en/strings.json')
D = raw['data']
TREES = {p.stem: J(p) for p in sorted((SRC / 'data/trees').glob('*.json'))}
CIVS = J(ROOT / 'tools/aoe2/civs.json')
MAJ = {'nom': '188329', 'date': '2026-10-27'}
fr, en = (lambda k: FR.get(str(k), '')), (lambda k: EN.get(str(k), ''))
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
num = lambda n: int(n) if float(n).is_integer() else round(n, 2)
KK = {'Unit': 'u', 'Building': 'b', 'Tech': 't'}
FOLD = {'u': 'Unit', 'b': 'Building', 't': 'Tech'}

# même objet du jeu, deux identifiants selon le bâtiment qui le forme : une seule fiche
ALIAS = {('u', 759): 41, ('u', 761): 555, ('u', 886): 755, ('u', 887): 757, ('u', 1254): 1225, ('u', 1255): 1227, ('u', 1660): 1658, ('u', 1661): 1659,
         ('u', 1260): 1233, ('u', 1786): 93, ('u', 1787): 358, ('u', 1788): 359, ('b', 621): 109}
# lignes d'amélioration, dans l'ordre ; les paires unité unique et élite s'ajoutent toutes seules
LIGNES = [[74, 75, 77, 473, 567], [93, 358, 359], [2703, 2704], [1901, 1903], [751, 753, 752], [2550, 2588, 2552, 2554], [4, 24, 492], [7, 6], [185], [39, 474], [2700, 2701], [873, 875], [5],
          [448, 546, 441], [38, 283, 569], [329, 330], [1370, 1372], [1944, 1946], [1132, 1134], [1258, 422, 548], [1744, 1746], [280, 550, 588], [1904, 1907], [279, 542], [36], [331], [1942], [125],
          [539, 21, 442], [1103, 529, 532], [2626, 2627, 2628], [1104, 527, 528], [420, 691], [250, 533], [1795], [2633], [1948]]
LIGNES_B = [[117, 155], [79, 234, 235]]
SUITE = {1155: 6, 1707: 546, 1793: 77, 1813: 283, 207: 330, 1302: 529, 1709: 36}  # unités uniques qui prolongent une ligne commune
# classes de dégâts du jeu (3 : perforant, 4 : corps à corps, 31 et suivantes sans nom : clés techniques gardées pour le calcul)
CLASSES = {1: 'inf', 2: 'tortue', 3: 'p', 4: 'm', 5: 'ele', 8: 'cav', 11: 'bat', 13: 'pierre', 15: 'arc', 16: 'nav', 17: 'bel', 18: 'arbre', 19: 'uni', 20: 'siege', 21: 'batstd', 22: 'mur', 23: 'poudre', 25: 'moine', 26: 'chateau',
           27: 'lance', 28: 'carc', 29: 'aigle', 30: 'cham', 32: 'condo', 34: 'peche', 35: 'mam', 36: 'heros', 37: 'hussite', 38: 'tirail'}
FAM = [('poudre', 23), ('moine', 25), ('siege', 20), ('nav', 16), ('ele', 5), ('cham', 30), ('lance', 27), ('aigle', 29), ('carc', 28), ('cav', 8), ('tirail', 38), ('inf', 1), ('arc', 15)]
PLUSIEURS = {73, 559, 1231, 1233, 1001, 1003, 1759, 1761, 1962, 1911, 1709, 1704, 1706, 2562, 2564}  # tir multiple ou effet que les chiffres du jeu ne montrent pas : pas de duel calculé
IGNORE = {1800: 'p', 1802: 'p', 1234: 'm', 1236: 'm'}  # leur attaque ignore l'armure

NOMS = {('u', 331): 'Trébuchet', ('t', 3): 'Yeomen', ('b', 12): 'Caserne', ('t', 8): 'Tour de guet (technologie)', ('t', 1070): 'Éventail de serpents torsadés', ('u', 1751): 'Cavalier Shrivamsha', ('u', 1753): 'Cavalier Shrivamsha d’élite',
        ('t', 65): 'Filets maillants', ('u', 25): 'Chevalier teutonique', ('u', 554): 'Chevalier teutonique d’élite', ('t', 1080): 'Tactiques de la Falaise rouge', ('t', 1404): 'Circumnavigation', ('u', 473): 'Fantassin à épée à deux mains', ('u', 2703): 'Garde varègue', ('u', 1959): 'Garde de la plume blanche', ('t', 34): 'Navires de guerre moyens'}
TXT = [  # textes officiels : tournures mal traduites de l'anglais ou jargon, corrigés
    (r'Efficace contre les unités lentes à longue portée', 'Efficace à distance contre les unités lentes'),
    (r'((?:les|aux) soldats à distance) et à longue portée', r'\1'), (r'(contre l[ea]s? [^.]*?) à longue (?:portée|distance)', r'\1, de loin'),
    (r'Vulnérable face aux tirailleurs, aux scorpions et aux unités à courte portée', 'Vulnérable face aux tirailleurs, aux scorpions et au corps à corps'),
    (r'\bunités à (?:courte|faible) portée', 'unités de corps à corps'),
    (r"Capable d'utiliser une attaque générale\.", 'Peut viser un point au sol.'), (r"Capable d'utiliser des attaques générales et de détruire les arbres\.", 'Peut viser un point au sol et détruire les arbres.'),
    (r'[Ee]scarmoucheur', 'tirailleur'), (r"d'armure (?:de |au )?corps[- ]à[- ]corps et d'armure de perçage", "d'armure de contact et perforante"), (r"\+ ?(\d+) d'armure (?:de|au) corps[- ]à[- ]corps ?(?:/|et) ?\+ ?\1 d'armure de perçage", r"+\1 d'armure de contact et perforante"),
    (r'[Aa]rmure (?:au|de) corps[- ]à[- ]corps', 'armure de contact'), (r'armure de perçage', 'armure perforante'),
    (r'dégâts perforants', 'dégâts traversants'), (r'armes de siège', 'engins de siège'), (r'parcelles', 'cases'), (r'ligne de mire', 'champ de vision'), (r'Ligne de mire', 'Champ de vision'),
    (r"(\d+) d'espace de population", r'\1 places de population'), (r'\+ ?(\d+ ?% (?:plus|de vitesse))', r'\1'), (r'\bde ta équipe|\bde votre équipe', 'de ton équipe'), (r'vous devrez compter', 'il faut'), (r'\bdes/châteaux', 'des châteaux'), (r'ceinturions', 'centurions'), (r'(une vitesse|vitesse) \+ ', r'\1 +'),
    (r'\bsa champ', 'son champ'), (r'une grande champ', 'un grand champ'), (r'/ (?=des|impérial)', '/'), (r'les les ', 'les '), (r'peuvent êtres', 'peuvent être'), (r'corps-à-corps', 'corps à corps'), (r'\bvotre\b', 'ta'), (r'\bVotre\b', 'Ta'), (r'\bvos\b', 'tes'), (r'vous (prévient|permet)', r'te \1'), (r'vous avertit', 't’avertit'), (r'Placez', 'Place'), (r'Peut-être (?=verr)', 'Peut être '), (r'^(?:Vous c|C)ommencez avec |^Commence avec ', 'Départ avec '), (r'\bcolonies\b', 'établissements'), (r'\bVous recevez\b|^Recevez\b', 'Tu reçois'),
    (r'[Mm]uraille(s?) fortifiées?', r'fortification\1'), (r"d'habitations", 'de maisons'), (r'habitation', 'maison'), (r'\+ (\d)', r'+\1'), (r'- (\d)', r'-\1'), (r' ([:;?!])', '\u00a0\\1'),
]
def net(t):
    t = re.sub(r'\s+', ' ', t.replace('\u00a0', ' ')).strip()
    for a, b in TXT: t = re.sub(a, b, t)
    return t.strip().replace("'", '’')
maj1 = lambda t: t[:1].upper() + t[1:]
def desc(k):
    t = re.sub(r'<br>|\n', ' ', fr(k)); t = re.sub(r'<i>\s*Améliorations.*', '', t); t = re.sub(r'<[^>]*>', '', t)
    t = re.sub(r'^.*?\(‹cost›[^)]*\)\s*', '', t, count=1); t = maj1(net(re.sub(r'‹[^›]*›', '', t)))
    t = re.sub(r'ta unité', 'ton unité', t); t = re.sub(r'\bVous pouvez y placer', 'Tu peux y placer', t); t = re.sub(r'Vous donne accès', 'Donne accès', t); t = re.sub(r'vous devez posséder', 'il faut posséder', t)
    return t + ('' if not t or t[-1] in '.!' else '.')
DESC = {  # textes officiels faux, vides ou trompeurs : réécrits d'après l'anglais
    ('t', 103): 'Améliore ta civilisation. Donne accès aux unités, bâtiments et technologies les plus puissants. Il faut d’abord un château (ou un krepost), ou deux bâtiments parmi université, atelier de siège et monastère.',
    ('t', 408): 'Espions, dans une partie normale : révèle tout ce que voit l’ennemi, pour 200 d’or par villageois adverse. Trahison, en mode régicide : montre les rois ennemis quelques secondes, pour 400 d’or à chaque fois.',
    ('t', 377): '+1 de portée pour le siège à distance. +20 % d’attaque contre les bâtiments pour tous les engins de siège, +40 % pour les unités de démolition.',
    ('u', 128): 'Fait des allers-retours vers le marché d’un autre joueur et rapporte de l’or. Plus il est loin, plus ça rapporte.',
    ('u', 545): 'Transporte tes unités sur l’eau.',
    ('t', 491): '+20 points de vie pour les archers montés.',
    ('u', 17): 'Fait des allers-retours vers le port d’un autre joueur et rapporte de l’or.',
}
def cost(c, t): return [num(c.get(k, 0)) for k in ('Food', 'Wood', 'Gold', 'Stone')] + [num(t or 0)]
def nom(k, i, u):
    if (k, i) in NOMS: return NOMS[k, i]
    if not fr(u['help_string_id'] - 79000): raise SystemExit(f'texte manquant {k}{i}')
    n = re.sub(r'\s+', ' ', re.sub(r'- <br>|-<br>', '-', fr(u['name_string_id'])).replace('<br>', ' ')).replace('- ', '-').replace("'", '’').strip()
    long = re.search(r'<b>(.*?)</b>', fr(u['help_string_id'] - 79000).replace('\n', ' '))
    return maj1(net(re.sub(r'<[^>]*>', '', long[1]))) if '.' in n and long else n

# ---------- objets ----------
NODE, AGES, LIEU, HAVE = {}, defaultdict(Counter), defaultdict(Counter), defaultdict(set)
for civ, t in TREES.items():
    for u in t['buildings'] + t['units_techs']:
        k = KK[u['use_type']]; key = (k, ALIAS.get((k, u['node_id']), u['node_id']))
        if key[1] == u['node_id'] or key not in NODE: NODE[key] = u
        if u['node_status'] != 'NotAvailable':
            HAVE[civ].add(key)
            if key[1] == u['node_id']: AGES[key][u['age_id']] += 1; LIEU[key][u['building_id']] += 1
NODE = {k: u for k, u in NODE.items() if k in AGES}  # ce qu'aucune civ ne possède n'a pas de fiche
OBJ, ID, ORDER = {}, {}, {'u': [], 'b': [], 't': []}
rang = {'Unit': 0, 'UnitUpgrade': 0, None: 0, 'RegionalUnit': 1, 'UniqueUnit': 2}
for (k, i), u in sorted(NODE.items(), key=lambda x: ('ubt'.index(x[0][0]), rang.get(x[1]['node_type'], 0), LIEU[x[0]].most_common(1)[0][0] if x[0][0] != 'b' else 0, AGES[x[0]].most_common(1)[0][0], x[0][1])):
    x = D[FOLD[k]][str(i)]; e = re.sub(r' \(Packed\)', '', u['name'].strip()); s = slug(e)
    if s in OBJ: s += '-recherche'
    assert s not in OBJ, s
    o = {'k': k, 'n': nom(k, i, u), 'en': e, 'd': DESC.get((k, i)) or desc(u['help_string_id'] - 79000), 'a': AGES[k, i].most_common(1)[0][0], 'c': cost(x['Cost'], x.get('TrainTime') or x.get('ResearchTime')), 'i': len(ORDER[k])}
    assert o['d'] and o['n'], (k, i)
    ORDER[k].append(u['picture_index']); OBJ[s] = o; ID[k, i] = s
    n = sum((k, i) in h for h in HAVE.values())
    if u['node_type'] and u['node_type'].startswith('Unique'): o['q'] = 'u'
    elif u['node_type'] and u['node_type'].startswith('Regional'): o['q'] = 'r'
    if k == 't': continue
    o['hp'] = x['HP']; o['los'] = num(x['LineOfSight'])
    if x.get('Speed'): o['sp'] = num(x['Speed'])
    cl = lambda a: CLASSES.get(a['Class'], str(a['Class']))
    at = {cl(a): num(a['Amount']) for a in x['Attacks'] if a['Amount'] > 0}
    o['ar'] = {cl(a): num(a['Amount']) for a in x['Armours']}
    for c in 'mp': o['ar'].setdefault(c, 0)
    if at: o['at'] = at; o['rt'] = num(x['ReloadTime'])
    if x.get('Range'): o['r'] = num(x['Range'])
    if x.get('MinRange'): o['rm'] = num(x['MinRange'])
    if x.get('BlastWidth'): o['z'] = num(x['BlastWidth'])
    if k == 'u':
        c = {a['Class'] for a in x['Armours']}; o['f'] = [f for f, n in FAM if n in c]
        if i in PLUSIEURS: o['mul'] = 1
        if i in IGNORE: o['ig'] = IGNORE[i]
for (k, i), s in ID.items():
    if k != 'b':
        b = LIEU[k, i].most_common(1)[0][0]; o = OBJ[s]
        o['by'] = ID['b', ALIAS.get(('b', b), b)]
LIG = [[ID['u', i] for i in l] for l in LIGNES] + [[ID['b', i] for i in l] for l in LIGNES_B]
faits = {i for l in LIGNES for i in l} | set(SUITE)
for (k, i), u in NODE.items():  # unité unique puis version d'élite
    if k == 'u' and i not in faits and OBJ[ID[k, i]]['en'].startswith('Elite '):
        base = [j for (kk, j), v in NODE.items() if kk == 'u' and v['name'] == u['name'][6:]]
        assert len(base) == 1, (i, base); LIG.append([ID['u', base[0]], ID['u', i]]); faits |= {i, base[0]}
for i, v in D['unit_upgrades'].items():
    k = ('u', ALIAS.get(('u', int(i)), int(i)))
    if k in ID and int(i) == k[1]: OBJ[ID[k]]['uc'] = cost(v['Cost'], v['ResearchTime'])
for i, j in SUITE.items(): OBJ[ID['u', i]]['ap'] = ID['u', j]

# ---------- civilisations ----------
REF = re.compile(r'\[([^|\]]+)\|([^\]]+)\]')
BONUS = {  # lignes officielles fausses en français (vérifiées sur l'anglais)
    'armeniens': {2: 'Les améliorations des lanciers et de la milice sont disponibles un âge plus tôt (sauf l’homme d’armes)'},
    'bengalis': {0: '2 villageois apparaissent à chaque Forum quand tu passes un âge', 2: 'Les éléphants subissent 25 % de dégâts bonus en moins et résistent mieux à la conversion', 3: 'Moines : +3 d’armure de contact et perforante'},
    'birmans': {1: 'Infanterie : +1/2/3 d’attaque à l’âge féodal/des châteaux/impérial'},
    'celtes': {1: 'Le bétail à portée de vue d’une unité celte ne peut pas être volé'},
    'coumans': {1: 'Unités montées 5/10/15 % plus rapides à l’âge féodal/des châteaux/impérial'},
    'georgiens': {3: 'Les églises fortifiées font travailler les villageois 10 % plus vite dans un rayon de 9 cases'},
    'saxons': {0: 'Les moulins, camps de bûcherons et camps de mineurs donnent 35 de nourriture et 10 de pierre une fois construits'},
    'siciliens': {2: 'Les soldats subissent 40 % de dégâts bonus en moins', 4: 'Fortifications construites 50 % plus vite, Forums 100 % plus vite'},
    'huns': {0: 'Pas besoin de maisons, mais 100 de bois en moins au départ'},
    'jurchen': {4: 'Tes unités subissent 50 % de dégâts en moins de tes propres tirs'},
}
# mots du texte officiel qui désignent des objets : icônes à côté du bonus
MOTS = [(r'archers? à pied', 'archer'), (r'archers? de cavalerie|archers montés', 'cavalry-archer'), (r'villageois|cueilleur|berger|chasseur|bûcheron|mineur|fermier|constructeur', 'villager'), (r'forum', 'town-center'), (r'chevalier', 'knight'),
        (r'cavalier[s]? (?:d’)?éclair|cavalerie d’éclair', 'scout-cavalry'), (r'lancier(?!s? d(?:e|es) )', 'spearman'), (r'lanciers? de feu', 'fire-lancer'), (r'lanciers? des steppes', 'steppe-lancer'), (r'milice|milicien|infanterie|fantassin', 'militia'), (r'tirailleur', 'skirmisher'),
        (r'moine', 'monk'), (r'relique', 'monastery'), (r'chamel|chameau|chameaux', 'camel-rider'), (r'éléphants? de combat', 'battle-elephant'), (r'éléphants? archer|archers? sur éléphant', 'elephant-archer'), (r'(?<!âge des )(?<!/des )château', 'castle'), (r'\btours?\b', 'watch-tower'), (r'\bports?\b', 'dock'), (r'galère', 'galley'),
        (r'navires? de pêche', 'fishing-ship'), (r'marché', 'market'), (r'ferme\b|fermes\b', 'farm'), (r'moulin', 'mill'), (r'forge', 'blacksmith'), (r'universit', 'university'), (r'écurie', 'stable'), (r'caserne', 'barracks'), (r'camps? de tir', 'archery-range'), (r'atelier de siège|engins de siège', 'siege-workshop'),
        (r'trébuchet', 'trebuchet'), (r'scorpion', 'scorpion'), (r'frondeur', 'slinger'), (r'champi', 'champi-warrior'), (r'garde[s]? varègue', 'varangian-guard'), (r'drakkar', 'longship'), (r'établissement', 'settlement'), (r'monastère', 'monastery'), (r'canonnier|poudre', 'hand-cannoneer'), (r'charrettes? à mule', 'mule-cart'),
        (r'maison', 'house'), (r'krepost', 'krepost'), (r'donjon', 'donjon'), (r'feitoria', 'feitoria'), (r'caravansérail', 'caravanserai'), (r'folwark', 'folwark'), (r'pâturage', 'pasture'), (r'chimie', 'chemistry'), (r'cavalier disponible', 'cavalier'), (r'lignes de sang', 'bloodlines'), (r'brouette', 'wheelbarrow'), (r'charrette à bras', 'hand-cart')]
AIDE = {re.sub(r'[^a-z]', '', n.lower()): c['help_string_id'] for n, c in raw['civs'].items()}
civs, vus = {}, set()
for s, c in CIVS.items():
    arbre = c['en'].upper(); assert arbre in TREES, (s, arbre); vus.add(arbre)
    have = {ID[k] for k in HAVE[arbre] if k in ID}
    cle = re.sub(r'[^a-z]', '', c['en'].lower()); assert cle in AIDE, cle
    L = [re.sub(r'<[^>]*>', '', l).strip() for l in re.split(r'<br>|\n', fr(AIDE[cle]))]; L = [l for l in L if l]; L = [l + (' ' + L[n + 1] if n + 1 < len(L) and l.startswith(('•', '-')) and not re.match('[•-]|Unité|Tech|Bonus', L[n + 1]) else '') for n, l in enumerate(L) if n == 0 or l.startswith(('•', '-')) or re.match('Unité|Tech|Bonus', l) or not L[n - 1].startswith(('•', '-'))]
    iu = next(i for i, l in enumerate(L) if l.startswith('Unité')); it = next(i for i, l in enumerate(L) if l.startswith('Tech')); ie = next(i for i, l in enumerate(L) if l.startswith('Bonus d'))
    puce = lambda l: maj1(net(re.sub(r'^[•\-]\s*', '', l))).rstrip('.')
    plus = []
    for n, l in enumerate(L[1:iu]):
        t = BONUS.get(s, {}).get(n) or puce(l)
        plus.append([t, [i for m, i in MOTS if re.search(m, t, re.I) and i in have][:5]])
    assert all(n < len(plus) for n in BONUS.get(s, {})), s
    c = {k: v for k, v in c.items() if k != 'vue'} | {'plus': plus, 'equipe': puce(' '.join(L[ie + 1:]))}
    c['uniq'] = [i for i, o in OBJ.items() if i in have and o.get('q') == 'u' and o['k'] != 't' and not o['en'].startswith('Elite ')]
    c['tech'] = [i for i, o in OBJ.items() if i in have and o.get('q') == 'u' and o['k'] == 't']
    c['reg'] = [i for i, o in OBJ.items() if i in have and o.get('q') == 'r' and o['k'] != 't' and not o['en'].startswith('Elite ')]
    ages = {}
    for t in TREES[arbre]['buildings'] + TREES[arbre]['units_techs']:
        k = (KK[t['use_type']], t['node_id'])
        if t['node_status'] != 'NotAvailable' and k in ID and t['age_id'] != OBJ[ID[k]]['a']: ages[ID[k]] = t['age_id']
    if ages: c['ages'] = ages
    c['non'] = [i for i, o in OBJ.items() if i not in have and not o.get('q')]
    for txt in c['forces'] + c['plan']:
        for _, i in REF.findall(txt):
            if i not in OBJ or i not in have: print('!!', s, 'cite un objet absent :', i)
    for _, i in REF.findall(' '.join(c['faibles'])):
        if i not in OBJ: print('!!', s, 'objet inconnu :', i)
    assert len(c['tech']) == 2, (s, c['tech'])
    civs[s] = c
for i, o in OBJ.items():
    if o.get('q'): o['chez'] = [s for s, c in CIVS.items() if i in {ID[k] for k in HAVE[c['en'].upper()] if k in ID}]
assert vus == set(TREES) and len(civs) == 56, set(TREES) - vus

# ---------- images ----------
IMG.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
for k, n in (('u', 'unites'), ('b', 'batiments'), ('t', 'technos')):
    T = 72; im = Image.new('RGB', (16 * T, -(-len(ORDER[k]) // 16) * T), '#2b2a27')
    for p, i in enumerate(ORDER[k]):
        a = Image.open(SRC / f'img/{FOLD[k]}/{i}.png').convert('RGBA').resize((T, T), Image.LANCZOS); im.paste(a, (p % 16 * T, p // 16 * T), a)
    im.save(IMG / f'{n}.webp', quality=80, method=6)
for s, c in CIVS.items(): Image.open(SRC / f"img/Civs/{c['en'].lower()}.png").convert('RGBA').save(IMG / f'civ-{s}.webp', quality=88, method=6)
if len(sys.argv) > 2: atlas.illustrations(Path(sys.argv[2]), IMG, CIVS, (22, 45, 14))

dump = lambda p, x: p.write_text(json.dumps(x, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
dump(OUT / 'base.json', {'maj': MAJ, 'civs': civs})
dump(OUT / 'db.json', {'cols': 16, 'o': OBJ, 'lignes': LIG})
print({k: len(v) for k, v in ORDER.items()}, len(civs), 'civilisations')
