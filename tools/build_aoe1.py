#!/usr/bin/env python3
# Construit data/aoe1/{base,db}.json et img/aoe1/*.webp pour Age of Empires I (version Return of Rome, dans AoE II: DE).
# Usage : python3 -I tools/build_aoe1.py <dossier du dépôt aoe2techtree> [<dossier Natural Earth>]
#   aoe2techtree : github.com/SiegeEngineers/aoe2techtree (MIT, licence dans tools/aoe1/), dossier ror/ (données du jeu, textes officiels français)
#   Natural Earth : mêmes fichiers que tools/build_cartes.mjs ; sans lui, les illustrations de civ existantes sont gardées
# Les textes propres au site (style, forces, plan de jeu) sont dans tools/aoe1/civs.json.
import json, re, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools')); import atlas
SRC = Path(sys.argv[1]) / 'ror'
OUT, IMG = ROOT / 'data/aoe1', ROOT / 'img/aoe1'
J = lambda p: json.loads(p.read_text(encoding='utf-8'))
raw, FR, EN = J(SRC / 'data/data.json'), J(SRC / 'data/locales/fr/strings.json'), J(SRC / 'data/locales/en/strings.json')
D, TREES = raw['data'], raw['techtrees']
CIVS = json.loads((ROOT / 'tools/aoe1/civs.json').read_text(encoding='utf-8').replace("'", '’'))
MAJ = {'nom': '162286', 'date': '2025-12-02'}
fr, en = (lambda k: FR.get(str(k), '')), (lambda k: EN.get(str(k), ''))
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
num = lambda n: int(n) if float(n).is_integer() else round(n, 2)

# ---------- où se forme ou se recherche chaque objet (disposition de l'arbre du jeu, ror/js/techtree.js) ----------
LIEU = {
    12: ([281, 531, 7, 74, 75, 77, 473], []), 87: ([4, 5, 24, 492, 873, 39, 474], []), 49: ([280, 550, 279, 588, 542], []),
    101: ([448, 1370, 38, 329, 1372, 283, 1132, 569, 1134], []), 103: ([93, 358, 359], []),
    562: ([], [46, 40, 41, 42, 51, 43, 44, 45, 47, 52, 48, 49, 50, 117, 122]), 68: ([], [11, 16, 13, 12, 14, 15, 2]),
    84: ([128], [107, 109, 108, 81, 32, 31, 110, 111, 30, 80, 28]), 209: ([], [34, 19, 112, 121, 150, 113, 106, 37, 35, 129]),
    104: ([125], [22, 21, 24, 18, 114, 20, 23, 119, 120]), 109: ([83], [101, 128, 102, 103]),
    45: ([13, 15, 545, 539, 21, 37, 442, 1103, 17, 11, 420, 691], []),
}
# chaînes d'amélioration, dans l'ordre
LIGNES = [[281, 531], [74, 75, 77, 473], [24, 492], [39, 474], [280, 550, 588], [279, 542], [1370, 1372], [38, 283, 569], [1132, 1134], [93, 358, 359], [13, 15], [17, 11], [545, 37], [539, 21, 442], [420, 691]]
LIGNES_B = [[72, 117, 155], [79, 234, 235, 236], [789, 64, 63]]
TECH_BAT = {11: 72, 13: 117, 14: 155, 16: 79, 12: 234, 15: 235, 2: 236}  # la techno existe quand la civ a le mur ou la tour
FAM = {'inf': [281, 531, 74, 75, 77, 473, 93, 358, 359], 'tir': [4, 7, 24, 492, 5, 39, 474, 873], 'cav': [448, 38, 283, 569, 329, 1370, 1372, 5, 39, 474], 'ele': [1132, 1134, 873], 'siege': [280, 550, 588, 279, 542],
       'pretre': [125], 'vil': [83], 'nav': [13, 15, 17, 11, 545, 37, 539, 21, 442, 1103, 420, 691], 'com': [128, 17, 11]}
# classes de dégâts du jeu qui servent (3 : perforant, 4 : corps à corps)
CLASSES = {1: 'inf', 2: 'incendiaire', 3: 'p', 4: 'm', 8: 'cav', 11: 'bat', 13: 'mur', 15: 'arc', 21: 'batstd'}

TXT = [  # textes officiels : tournures mal traduites de l'anglais, corrigées
    (r'Efficace contre les unités lentes à longue portée', 'Efficace à distance contre les unités lentes'),
    (r'Efficace contre les unités à longue portée', 'Efficace tant qu’elle garde ses distances'),
    (r'Efficace contre les bâtiments et les unités à courte portée', 'Efficace au contact contre les unités et les bâtiments'),
    (r'(Vulnérable face aux frondeurs) et aux unités à courte portée', r'\1 et au corps à corps'),
    (r'Vulnérable face aux unités à courte portée', 'Vulnérable au corps à corps'),
    (r"Capable d'utiliser une attaque générale\.", 'Peut viser un point au sol.'),
    (r"Capable d'utiliser des attaques générales et de détruire les arbres\.", 'Peut viser un point au sol et détruire les arbres.'),
    (r'silo à grain', 'grenier'), (r'Chaque habitation', 'Chaque maison'), (r'habitation', 'maison'), (r'Âge féodal', "Âge de l'outil"),
]
def desc(k):
    t = re.sub(r'<br>|\n', ' ', fr(k))
    t = re.sub(r'<i>\s*Améliorations.*', '', t); t = re.sub(r'<[^>]*>', '', t); t = re.sub(r'Améliorations\s*:.*', '', t)
    t = re.sub(r'‹[^›]*›', '', t); t = re.sub(r'^.*?\([^)]*\)\s*', '', t, count=1); t = re.sub(r'\s+', ' ', t).strip().replace("'", '’')
    for a, b in TXT: t = re.sub(a.replace("'", '’'), b.replace("'", '’'), t)
    t = re.sub(r'^\+ (\d)', r'+\1', t)
    return t[:1].upper() + t[1:] + ('' if not t or t[-1] in '.!' else '.')
DESC = {  # textes officiels faux, vides ou trompeurs : réécrits
    ('u', 11): 'Version plus rapide et plus solide du bateau de commerce : va chercher de l’or au port d’un autre joueur.',
    ('u', 17): 'Fait des allers-retours vers le port d’un autre joueur et rapporte de l’or.',
    ('u', 128): 'Fait des allers-retours vers le marché d’un autre joueur et rapporte de l’or.',
    ('u', 545): 'Transporte tes unités sur l’eau.', ('u', 37): 'Transporte tes unités sur l’eau, plus vite et avec plus de points de vie.',
    ('u', 125): 'Convertit les unités ennemies et soigne les tiennes, sauf les navires. Fort contre les unités lentes et de corps à corps. Vulnérable face aux chars et au tir.',
    ('b', 109): 'Forme les villageois, stocke toutes les ressources et sert à changer d’âge. Donne 4 places de population. Les Forums suivants demandent l’âge du bronze et un siège du gouvernement.',
    ('b', 70): 'Donne 4 places de population.',
    ('b', 68): 'Stocke les baies et la récolte des fermes. On y développe les murs et les tours. Nécessaire pour construire le marché.',
    ('b', 562): 'Stocke le bois, l’or, la pierre, la viande et le poisson pêché à pied. On y développe l’attaque et les armures.',
    ('b', 12): 'Forme et améliore l’infanterie de base. Nécessaire pour le camp de tir à l’arc et l’écurie.',
    ('b', 45): 'Construit et améliore les navires, stocke la pêche et permet le commerce par la mer.',
    ('b', 50): 'Source de nourriture renouvelable, un villageois par ferme. Elle s’épuise et doit être reconstruite.',
    ('b', 84): 'Achat et vente de ressources, commerce terrestre et technologies d’économie. Nécessaire pour le siège du gouvernement et le temple.',
    ('b', 209): 'Développe les technologies qui améliorent l’armée et les bâtiments. Nécessaire pour construire d’autres Forums.',
    ('b', 276): 'La construire et la protéger assez longtemps est une façon de gagner la partie, selon les réglages.',
    ('t', 11): 'Permet de construire des murailles basses.', ('t', 16): 'Permet de construire des tours de guet.',
    ('t', 13): 'Transforme les murailles basses en murailles moyennes, plus solides.', ('t', 14): 'Transforme les murailles moyennes en murs fortifiés, plus solides.',
    ('t', 12): 'Transforme les tours de guet en tours d’observation, plus puissantes.', ('t', 15): 'Transforme les tours d’observation en tours de garde, plus puissantes.', ('t', 2): 'Transforme les tours de garde en tours à baliste, plus puissantes. Demande la Balistique.',
    ('t', 49): '+2 points d’armure pour les archers.', ('t', 114): 'Tes prêtres peuvent convertir les prêtres et les bâtiments ennemis.', ('t', 150): 'Chaque maison donne deux fois plus de places de population.',
    ('t', 112): 'Construction 33 % plus rapide et 20 % de points de vie en plus pour les bâtiments et les murs.', ('t', 121): 'Les unités de caserne ne comptent plus que pour une demi-place de population.', ('t', 31): '+100 de nourriture par ferme.', ('t', 80): '+125 de nourriture par ferme.', ('t', 81): '+75 de nourriture par ferme.',
    ('b', 72): 'Mur de pierre, difficile à percer sans siège. Ralentit l’ennemi et prévient de son arrivée.',
    ('b', 117): 'Mur de pierre, difficile à percer sans siège. Ralentit l’ennemi et prévient de son arrivée.',
    ('b', 155): 'Mur de pierre, difficile à percer sans siège. Ralentit l’ennemi et prévient de son arrivée.',
    ('b', 789): 'Passage dans un mur existant, à ouvrir ou verrouiller. Les prêtres ennemis ne peuvent pas la convertir.',
    ('b', 64): 'Passage dans un mur existant, à ouvrir ou verrouiller. Les prêtres ennemis ne peuvent pas la convertir.',
    ('b', 63): 'Passage dans un mur existant, à ouvrir ou verrouiller. Les prêtres ennemis ne peuvent pas la convertir.',
    ('t', 101): 'Passage à l’âge de l’outil. Il faut deux bâtiments parmi le puits de stockage, le grenier, le port et la caserne.',
    ('t', 102): 'Passage à l’âge du bronze. Il faut deux bâtiments parmi le camp de tir à l’arc, l’écurie et le marché.',
    ('t', 103): 'Passage à l’âge du fer. Il faut deux bâtiments parmi le temple, le siège du gouvernement, l’atelier de siège et l’académie.',
}
def cost(c, t): return [num(c.get(k, 0)) for k in ('Food', 'Wood', 'Gold', 'Stone')] + [num(t or 0)]

OBJ, ID, ORDER = {}, {}, {'u': [], 'b': [], 't': []}
AGE = {}
for t in TREES.values():
    for k, kk in (('units', 'u'), ('buildings', 'b'), ('techs', 't')):
        for y in t[k]:
            if y['age'] > 0: assert AGE.setdefault((kk, y['id']), y['age']) == y['age']
for t, b in TECH_BAT.items(): AGE['t', t] = AGE['b', b]
AGE['t', 101], AGE['t', 102], AGE['t', 103] = 1, 2, 3
ORD = {'u': [i for l in LIEU.values() for i in l[0]], 't': [i for l in LIEU.values() for i in l[1]], 'b': [109, 70, 68, 562, 12, 45, 50, 84, 87, 101, 79, 72, 789, 209, 104, 49, 103, 621, 234, 117, 64, 235, 236, 155, 63, 276]}
for k, folder in (('u', 'units'), ('b', 'buildings'), ('t', 'techs')):
    assert sorted(ORD[k]) == sorted(map(int, D[folder])), (k, set(ORD[k]) ^ set(map(int, D[folder])))
    for i in ORD[k]:
        if (k, i) == ('b', 621): ID[k, i] = 'town-center'; continue  # deuxième Forum : même fiche
        x = D[folder][str(i)]; e = en(x['LanguageNameId']); s = slug(e)
        if s in OBJ: s += '-recherche'
        assert s not in OBJ, s
        o = {'k': k, 'n': fr(x['LanguageNameId']).replace("'", '’'), 'en': e, 'd': DESC.get((k, i)) or desc(x['LanguageHelpId']), 'a': AGE[k, i], 'c': cost(x['Cost'], x.get('TrainTime') or x.get('ResearchTime')), 'i': len(ORDER[k])}
        assert o['d'] and o['n'], (k, i)
        ORDER[k].append(i); OBJ[s] = o; ID[k, i] = s
        if k == 't': continue
        o['hp'] = x['HP']; o['los'] = num(x['LineOfSight'])
        if x.get('Speed'): o['sp'] = num(x['Speed'])
        at = {CLASSES[a['Class']]: num(a['Amount']) for a in x['Attacks'] if a['Class'] in CLASSES and a['Amount'] > 0}
        o['ar'] = {CLASSES[a['Class']]: num(a['Amount']) for a in x['Armours'] if a['Class'] in CLASSES}
        for c in 'mp': o['ar'].setdefault(c, 0)
        if at: o['at'] = at; o['rt'] = num(x['ReloadTime'])
        if x.get('Range'): o['r'] = num(x['Range'])
        if x.get('MinRange'): o['rm'] = num(x['MinRange'])
        if x.get('BlastWidth'): o['z'] = num(x['BlastWidth'])
        if k == 'u': o['f'] = [f for f, l in FAM.items() if i in l]
for b, (us, ts) in LIEU.items():
    for i in us: OBJ[ID['u', i]]['by'] = ID['b', b]
    for i in ts: OBJ[ID['t', i]]['by'] = ID['b', b]
LIG = [[ID['u', i] for i in l] for l in LIGNES] + [[ID['b', i] for i in l] for l in LIGNES_B]
for i, v in D['unit_upgrades'].items(): OBJ[ID['u', int(i)]]['uc'] = cost(v['Cost'], v['ResearchTime'])
for t, b in TECH_BAT.items(): OBJ[ID['b', b]]['uc'] = OBJ[ID['t', t]]['c']

# ---------- civilisations ----------
REF = re.compile(r'\[([^|\]]+)\|([^\]]+)\]')
civs = {}
for s, c in CIVS.items():
    T = TREES[c['en']]
    have = {ID[kk, y['id']] for k, kk in (('units', 'u'), ('buildings', 'b'), ('techs', 't')) for y in T[k]}
    have |= {ID['t', t] for t, b in TECH_BAT.items() if ID['b', b] in have}
    non = [i for i in OBJ if i not in have]
    for txt in c['forces'] + c['plan']:
        for _, i in REF.findall(txt):
            assert i in OBJ, (s, i); assert i not in non, (s, 'cite un objet absent', i)
    for txt in c['faibles']:
        for _, i in REF.findall(txt): assert i in OBJ, (s, i)
    for _, ids in c['plus']:
        for i in ids: assert i in OBJ and i not in non, (s, 'bonus sur un objet absent', i)
    civs[s] = {k: v for k, v in c.items() if k not in ('vue',)} | {'non': non}
assert len(civs) == len(TREES) == 17

# ---------- images ----------
IMG.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
for k, n, folder in (('u', 'unites', 'Units'), ('b', 'batiments', 'Buildings'), ('t', 'technos', 'Techs')):
    im = Image.new('RGB', (16 * 96, -(-len(ORDER[k]) // 16) * 96), '#2b2a27')
    for p, i in enumerate(ORDER[k]):
        a = Image.open(SRC / f'img/{folder}/{i}.png').convert('RGBA').resize((96, 96), Image.LANCZOS)
        im.paste(a, (p % 16 * 96, p // 16 * 96), a)
    im.save(IMG / f'{n}.webp', quality=80, method=6)
for s, c in CIVS.items():
    Image.open(SRC / f"img/Civs/{c['en'].lower()}.png").convert('RGBA').save(IMG / f'civ-{s}.webp', quality=90, method=6)

if len(sys.argv) > 2: atlas.illustrations(Path(sys.argv[2]), IMG, CIVS, (26, 36.5, 12))

dump = lambda p, x: p.write_text(json.dumps(x, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
dump(OUT / 'base.json', {'maj': MAJ, 'civs': civs})
dump(OUT / 'db.json', {'cols': 16, 'o': OBJ, 'lignes': LIG})
print({k: len(v) for k, v in ORDER.items()}, len(civs), 'civilisations')
