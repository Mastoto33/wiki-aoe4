#!/usr/bin/env python3
"""Fabrique data/aom/base.json, data/aom/db.json et img/aom/* (Age of Mythology: Retold).

Source : une copie locale de https://github.com/12sg3/aom_tech_tree (site aomtechtree.com, licence MIT),
qui contient les fichiers du jeu et les arbres de chaque dieu majeur.
Les noms et descriptions français (tools/aom/*) sont des traductions maison, pas les textes officiels.

Usage : python3 -I tools/build_aom.py /chemin/vers/aom_tech_tree
Aucun code du dépôt source n'est exécuté : ses fichiers sont lus comme du texte.
"""
import json, re, sys, unicodedata
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image

SRC = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parent.parent
TR, OUT, IMG = ROOT / 'tools/aom', ROOT / 'data/aom', ROOT / 'img/aom'
AGE = {'archaic': 1, 'classical': 2, 'heroic': 3, 'mythic': 4}
KIND = {'unit': 'u', 'building': 'b', 'tech': 't', 'god_power': 'p', 'bushido_god_blessing': 'p'}
FOLDER = {'unit': 'units', 'building': 'buildings', 'tech': 'techs', 'god_power': 'god_powers', 'bushido_god_blessing': 'bushido_god_blessings'}

# ---------- lecture de la source ----------
raw = json.loads((SRC / 'docs/data.json').read_text())
units_js = (SRC / 'docs/js/units.js').read_text()
IDS = {m[1]: m[2] for m in re.finditer(r"export const ([^\s=]+) = \{ id: (\d+),", units_js)}


def lanes(name):
    """{dieu: {colonne: [[constantes de la ligne], ...]}} ; la place de la ligne donne l'âge."""
    s = (SRC / 'docs/js' / name).read_text()
    s = re.sub(r'/\*.*?\*/', '', s[s.index('LaneMatrices = {'):], flags=re.S)
    out, god, lane = {}, None, '_'
    for line in s.split('\n'):
        code = line.split('//')[0]
        if m := re.match(r"^    ['\"]?([^\s'\":]+)['\"]?: [\{\[]\s*$", code):
            god, lane = m[1], '_'
            out[god] = {}
        elif m := re.match(r'^        (\w+): \[\s*$', code):
            lane = m[1]
        elif (m := re.match(r'^\s*\[(.*)\],?\s*$', code)) and god:
            out[god].setdefault(lane, []).append([t.strip() for t in m[1].split(',') if t.strip() and t.strip() != 'BLANK'])
    return out


MAJOR, MINOR = lanes('majorGodLaneMatrices.js'), lanes('minorGodLaneMatrices.js')
ROW_AGE = [1, 1, 2, 2, 3, 3, 3, 4, 4]      # 9 lignes par colonne d'un dieu majeur
MINOR_AGE = {2: 2, 3: 2, 4: 3, 5: 3, 6: 4, 7: 4}  # 2 choix par âge
# coquille de la source : la maison nordique est affichée chez Poséidon
FIX = {('poseidon', 'HOUSE_NORSE'): 'HOUSE_GREEK'}

plain = lambda s: unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode()
slug = lambda c: re.sub(r'[^a-z0-9]+', '-', plain(c).lower()).strip('-')
squash = lambda s: re.sub(r'[^a-z0-9]', '', plain(s).lower())
num = lambda x: num(x.get('#text') or x.get('text')) if isinstance(x, dict) else (int(f) if (f := round(float(x), 3)) == int(f) else f) if x not in (None, '') else 0

# ---------- traductions ----------
def table(name):
    return [l.rstrip('\n').split('|') for l in (TR / name).read_text().split('\n') if '|' in l]


sys.dont_write_bytecode = True
ns = {}
exec((TR / 'gen.py').read_text(), ns)  # modèles de noms, fichier du projet
gen, exp = ns['gen'], ns['exp']
name_of = lambda v: (v.get('NAME') or v.get('Name') or v.get('name') or '').strip()
key_of = lambda v: (v['Type'], re.sub(r'[\s_]+', '_', name_of(v)).upper())
FR = {}
for f in ('units.txt', 'technos.txt', 'pouvoirs.txt'):
    for r in table(f):
        FR[key_of(raw[r[0]])] = (r[1], exp(r[2]) if len(r) > 2 else '')
for r in table('batiments.txt'):
    FR[('building', re.sub(r'[\s_]+', '_', r[0]).upper())] = (r[1], exp(r[2]))
FR_MINOR = {r[0]: r[1:] for r in table('mineurs.txt')}

# ---------- fichiers du jeu : classes d'unités, et stats des objets saisis à la main par la source ----------
PROTO = {u.get('name'): u for u in ET.parse(SRC / 'game_data/game_files/proto.xml').getroot().iter('unit')}
STR = dict(re.findall(r'ID = "([^"]+)"\s*;\s*Str = "([^"]*)"', (SRC / 'game_data/game_files/string_table_en.txt').read_text(errors='replace')))
BY_NAME = {}
for n, u in PROTO.items():
    BY_NAME.setdefault(squash(n), n)
for n, u in PROTO.items():
    BY_NAME.setdefault(squash(STR.get(u.findtext('displaynameid') or '', '') or n), n)
MANUAL = {'NEZHA_CHILD_HERO': 'NezhaChild', 'NEZHA_YOUTH_HERO': 'NezhaYouth', 'TZOMPANTLI_TOWER': 'TzompantliTowerTechTree'}


def proto_of(const, v):
    if const in MANUAL:
        return PROTO[MANUAL[const]]
    for k in (const, name_of(v), re.sub(r'_(HERO|TC|FT|TG|DK)\b', '', const), re.sub(r'_[A-Z]+$', '', const)):
        if squash(k) in BY_NAME:
            return PROTO[BY_NAME[squash(k)]]
    return None


CLASSES = {'AbstractInfantry': 'inf', 'AbstractArcher': 'arc', 'AbstractCavalry': 'cav', 'AbstractSiegeWeapon': 'siege', 'MythUnit': 'myth',
           'Hero': 'hero', 'AbstractVillager': 'vil', 'Ship': 'ship', 'HumanSoldier': 'hum', 'AbstractTitan': 'titan', 'AbstractArcherShip': 'arcship',
           'AbstractCloseCombatShip': 'ccship', 'AbstractSiegeShip': 'sship', 'LogicalTypeFlyingUnit': 'fly', 'AbstractScout': 'scout'}
BONUS = {'AbstractInfantry': 'inf', 'AbstractArcher': 'arc', 'AbstractCavalry': 'cav', 'AbstractSiegeWeapon': 'siege', 'MythUnit': 'myth', 'Hero': 'hero',
         'AbstractVillager': 'vil', 'Ship': 'ship', 'HumanSoldier': 'hum', 'AbstractTitan': 'titan', 'AbstractArcherShip': 'arcship', 'AbstractCloseCombatShip': 'ccship',
         'Building': 'bat', 'AbstractTower': 'tour', 'Huntable': 'gibier'}
WEAPON = {'HandAttack': 'Corps à corps', 'RangedAttack': 'À distance', 'ChargedHandAttack': 'Attaque chargée', 'ChargedRangedAttack': 'Attaque chargée à distance', 'FlyingUnitAttack': 'Contre les unités volantes',
          'RangedAttackFlying': 'Contre les unités volantes', 'RangedAttackMyth': 'À distance, contre les mythiques', 'JumpAttack': 'Saut', 'JumpAttackStealth': 'Saut furtif', 'AntiWallAttack': 'Contre les murs', 'TitanAttack': 'Contre les Titans',
          'Gore': 'Charge', 'BuckAttack': 'Ruade', 'Throw': 'Projection', 'LightningAttack': 'Foudre', 'BeamAttack': 'Rayon', 'FreezeAttack': 'Gel', 'SelfDestructAttack': 'Explosion', 'BuildingAttack': 'Contre les bâtiments',
          'BillowingSmog': 'Fumée', 'Trail': 'Traînée', 'AoEAttack': 'Attaque de zone', 'ChainAttack': 'Attaque en chaîne', 'FlyingUnitChainAttack': 'En chaîne, contre les volants', 'LandHandAttack': 'Corps à corps au sol', 'TeleportAttack': 'Attaque téléportée',
          'ChannelAttack': 'Attaque canalisée', 'ReincarnationAttack': 'Réincarnation', 'BirthAttack': 'À l’apparition', 'ReleaseSkyLantern': 'Lanterne céleste',
          'Abduct': 'Enlèvement', 'AntiBuildingAttack': 'Contre les bâtiments', 'AreaAttack': 'Attaque de zone', 'Banish': 'Bannissement', 'Capsize': 'Chavirage', 'ChainOfCorruption': 'Chaîne de corruption', 'ChaoticFear': 'Terreur', 'Charge': 'Charge',
          'Demolition': 'Démolition', 'Devour': 'Dévoration', 'DwarvenPunt': 'Coup de pied', 'Punt': 'Coup de pied', 'Footy': 'Coup de pied', 'FlameAttack': 'Flammes', 'FlashStrike': 'Frappe éclair', 'HandAttackLand': 'Corps à corps au sol',
          'LandChargedRangedAttack': 'Attaque chargée au sol', 'Lure': 'Envoûtement', 'Maul': 'Lacération', 'MictlansHowl': 'Hurlement de Mictlan', 'NavalHandAttack': 'Corps à corps naval', 'NavalThrow': 'Projection navale', 'PoisonousBreath': 'Souffle empoisonné',
          'ScorchingBreath': 'Souffle brûlant', 'ShockwaveAttack': 'Onde de choc', 'TauntAttack': 'Provocation', 'TorpedoAttack': 'Torpille', 'WreckingBallAttack': 'Boulet de démolition', 'Teleport': 'Téléportation', 'ConditionalShield': 'Bouclier', 'SpawnAssistUnit': 'Renfort'}
SKIP = {'ChopAttack', 'HuntingRangedAttack', 'Hunting', 'Gather', 'Eat'}
unknown = set()


def weapon(kind, dmg, rng, mini, rof, bonus, rech):
    if isinstance(kind, dict):
        kind = kind.get('#text', '')
    m = re.search(r"'#text': '(\w+)'", str(kind))
    kind = m[1] if m else str(kind)
    if kind in SKIP or not any(dmg):
        return None
    if kind not in WEAPON:
        unknown.add(kind)
    w = {'t': WEAPON.get(kind, 'Attaque spéciale'), 'd': dmg}
    if rng: w['r'] = rng
    if mini: w['rm'] = mini
    if rof: w['s'] = rof
    if bonus: w['b'] = bonus
    if rech: w['cd'] = rech
    return w


def from_data(v):
    ws = []
    for a in v.get('Attack_List') or []:
        b = {BONUS[k[20:]]: num(x) for k, x in a.items() if k.startswith('Bonus_Multiplier_vs_') and k[20:] in BONUS and num(x) != 1}
        ws.append(weapon(a.get('Attack_Type'), [num(a.get(k + '_Damage')) for k in ('Hack', 'Pierce', 'Crush', 'Divine')], num(a.get('Range')), num(a.get('Min_Range')), num(a.get('Rate_of_fire')), b, num(a.get('Recharge_Time'))))
    return {'hp': num(v.get('Hitpoints')), 'ar': [round(num(v.get(k + '_Armor')) * 100) for k in ('Hack', 'Pierce', 'Crush')], 'sp': num(v.get('Velocity')), 'los': num(v.get('Line_of_Sight')), 'pop': num(v.get('Pop_Cost')),
            'c': [num(v.get(k + '_Cost')) for k in ('Food', 'Wood', 'Gold', 'Favor')] + [num(v.get('Training_Time'))], 'bp': num(v.get('Buildpoints')), 'w': [w for w in ws if w]}


def from_proto(u):
    g = lambda t: num(u.findtext(t))
    cost = {c.get('resourcetype'): num(c.text) for c in u.findall('cost')}
    ar = {a.get('type'): num(a.get('value')) for a in u.findall('armor')}
    ws = []
    for a in u.findall('protoaction'):
        dm = {x.get('type'): num(x.text) for x in a.findall('damage')}
        b = {BONUS[x.get('type')]: num(x.text) for x in a.findall('damagebonus') if x.get('type') in BONUS and num(x.text) != 1}
        ws.append(weapon((a.findtext('name') or ''), [dm.get(k, 0) for k in ('Hack', 'Pierce', 'Crush', 'Divine')], num(a.findtext('maxrange')), num(a.findtext('minrange')), num(a.findtext('rof')), b, 0))
    return {'hp': g('maxhitpoints'), 'ar': [round(ar.get(k, 0) * 100) for k in ('Hack', 'Pierce', 'Crush')], 'sp': g('maxvelocity'), 'los': g('los'), 'pop': g('populationcount'),
            'c': [cost.get(k, 0) for k in ('Food', 'Wood', 'Gold', 'Favor')] + [g('trainpoints')], 'bp': g('buildpoints'), 'w': [w for w in ws if w]}


# ---------- objets ----------
OBJ, ALIAS, SEEN, ORDER, SRCID = {}, {}, {}, {k: [] for k in 'ubtp'}, {}
no_class = []


def add(const):
    if const in ALIAS:
        return ALIAS[const]
    if const not in IDS:
        raise SystemExit('constante inconnue : ' + const)
    v = raw[IDS[const]]
    k = KIND[v['Type']]
    key = key_of(v)
    fr = FR.get(key) or gen(key[1]) or gen(const)
    if not fr:
        raise SystemExit(f'pas de traduction : {const} {key}')
    en = name_of(v)
    en = en.replace('_', ' ').title().replace("'S", "'s").replace('’S', '’s') if en.isupper() or en.islower() else en
    if v.get('Schema_Type') == 'TI': en = re.sub(r' (Greek|Egyptian|Norse|Atlantean|Chinese|Japanese|Aztec)$', '', en)
    en = en.replace(' Of ', ' of ')
    o = {'k': k, 'n': fr[0], 'en': en, 'd': fr[1]}
    if k in 'ub':
        p = proto_of(const, v)
        hand = v.get('Schema_Type') == 'TI'
        if hand and p is None:
            raise SystemExit('absent des fichiers du jeu : ' + const)
        o.update(from_proto(p) if hand else from_data(v))
        if k == 'u':
            cl = [CLASSES[t.text] for t in (p.findall('unittype') if p is not None else []) if t.text in CLASSES]
            o['cl'] = list(dict.fromkeys(cl))
            if p is None: no_class.append(const)
    elif k == 't':
        o['c'] = [num(v.get(x + '_Cost')) for x in ('Food', 'Wood', 'Gold', 'Favor')] + [num(re.sub(r'[^\d.].*', '', str(v.get('Training_Time') or '')))]
        if v.get('Schema_Type') == 'TI': o['ti'] = 1   # coût saisi à la main par la source
    else:
        if isinstance(v.get('cost'), dict): o['copie'] = 1   # Miroir d'obsidienne : prix du pouvoir copié
        elif v.get('cost'): o['fav'] = [num(v['cost']), num(v.get('repeatcost')), num(v.get('cooldown_time'))]
        if v['Type'] == 'bushido_god_blessing' or not v.get('cost'): o['passif'] = 1
    sig = json.dumps([k, {a: b for a, b in o.items() if a != 'cl'}], sort_keys=True)
    if sig in SEEN:
        ALIAS[const] = SEEN[sig]
        return SEEN[sig]
    s = slug(const)
    if k == 'p' and s in OBJ: s += '-pouvoir'
    assert s not in OBJ, s
    o['i'] = len(ORDER[k]); ORDER[k].append((FOLDER[v['Type']], IDS[const]))
    OBJ[s] = o; SEEN[sig] = s; ALIAS[const] = s
    return s


gods_fr = json.loads((TR / 'dieux.json').read_text())
MIN, GODS = {}, {}
GOD_ID = {v['Name'].lower(): str(v['id']) for v in raw.values() if v['Type'] == 'major_god'}
MIN_ORDER = []
for pan in gods_fr['pantheons']:
    for g in pan['dieux']:
        tree = []
        for lane, rows in MAJOR[g].items():
            items = []
            assert len(rows) <= 9, (g, lane)
            for r, toks in enumerate(rows):
                items += [[ROW_AGE[r], add(FIX.get((g, t), t))] for t in toks]
            if items: tree.append(items)
        rows = MINOR[g]['_']
        start = [add(t) for t in rows[0]]
        choices = []
        for r, age in MINOR_AGE.items():
            t = rows[r]
            mid = IDS[t[0]]; ms = slug(t[0].replace('_MINOR_GOD', '')); mv = raw[mid]
            assert mv['Type'] == 'minor_god', t
            if ms not in MIN:
                fr = FR_MINOR[mid]
                MIN[ms] = {'n': fr[0], 'en': mv['NAME'].title(), 'titre': fr[1], 'focus': fr[2], 'age': age, 'c': [num(mv.get('Food_Cost')), 0, num(mv.get('Gold_Cost')), 0, num(mv.get('Training_Time'))], 'i': len(MIN_ORDER)}
                MIN_ORDER.append(('minor_gods', mid))
            assert MIN[ms]['age'] == age, (g, ms)
            choices.append([ms, [add(x) for x in t[1:]]])
        mj = raw[GOD_ID[g]]
        GODS[g] = {**gods_fr['dieux'][g], 'en': mj['Name'].title(), 'pan': pan['id'], 'start': start, 'choix': choices, 'tree': tree}

# ---------- équilibrage du patch 19.18883 (2 décembre 2026), pas encore dans les fichiers de la source ----------
PATCH = '19.18883'
def patch(s, note, fn):
    fn(OBJ[s]); OBJ[s]['maj'] = note
def amazon(o):
    o.update(sp=4.5, los=28); o['c'][4] = 14
    for w in o['w']:
        if w['t'] == 'À distance':
            w['r'] = 25; w['d'][1] = 13; w['d'][3] = 1.75; w.setdefault('b', {})['bat'] = 2
for s, o in list(OBJ.items()):
    if o['k'] == 'u' and o['en'].startswith('Amazon Archer'): patch(s, 'Archère amazone revue par le patch', amazon)
    if o['k'] == 'b' and (o['en'] == 'Sentry Tower' or 'Wall' in o['en']):
        assert o['ar'][0] == 50, (s, o['ar'])
        def armor(o):
            o['ar'][0] = 55
            if 'Wall' in o['en']: o['los'] = 2
        patch(s, 'Armure contre le tranchant : 50 → 55 %' + (', vue : 1 → 2' if 'Wall' in o['en'] else ''), armor)
    if o['k'] == 'u' and 'Lykaon' in o['en'] and o['pop'] == 1: patch(s, 'Population : 1 → 2', lambda o: o.update(pop=2))
for o in OBJ.values():
    for k in [k for k in ('bp', 'pop', 'sp', 'los', 'hp') if k in o and not o[k]]: del o[k]
    if o.get('cl') == []: del o['cl']

# ---------- images ----------
IMG.mkdir(parents=True, exist_ok=True)
def sprite(name, items, size, cols):
    im = Image.new('RGB', (cols * size, -(-len(items) // cols) * size), '#2b2a27')
    for n, (folder, i) in enumerate(items):
        p = SRC / f'docs/img/{folder}/{i}.webp'
        if not p.exists(): print('image absente', p); continue
        a = Image.open(p).convert('RGBA').resize((size, size), Image.LANCZOS)
        im.paste(a, (n % cols * size, n // cols * size), a)
    im.save(IMG / name, quality=78, method=6)
for k, n in (('u', 'unites'), ('b', 'batiments'), ('t', 'technos'), ('p', 'pouvoirs')): sprite(n + '.webp', ORDER[k], 96, 16)
sprite('mineurs.webp', MIN_ORDER, 144, 10)
for g in GODS:
    i = GOD_ID[g]
    Image.open(SRC / f'docs/img/major_gods/{i}.webp').convert('RGB').resize((192, 192), Image.LANCZOS).save(IMG / f'dieu-{g}.webp', quality=82, method=6)
    a = Image.open(SRC / f'docs/img/major_gods_artwork/{i}.webp').convert('RGB')
    a.resize((900, round(a.height * 900 / a.width)), Image.LANCZOS).save(IMG / f'art-{g}.webp', quality=72, method=6)

dump = lambda p, x: p.write_text(json.dumps(x, ensure_ascii=False, separators=(',', ':')) + '\n')
OUT.mkdir(parents=True, exist_ok=True)
pans = [{**p} for p in gods_fr['pantheons']]
dump(OUT / 'base.json', {'patch': PATCH, 'donnees': '19.16313', 'pantheons': pans, 'dieux': {g: {k: v for k, v in x.items() if k not in ('tree',)} for g, x in GODS.items()}, 'mineurs': MIN})
dump(OUT / 'db.json', {'cols': 16, 'o': OBJ, 'tree': {g: x['tree'] for g, x in GODS.items()}})
print({k: len(v) for k, v in ORDER.items()}, len(MIN), 'dieux mineurs ;', len(GODS), 'dieux majeurs')
if unknown: print('attaques sans libellé :', sorted(unknown))
if no_class: print('sans classe :', no_class)
print('mis à jour au', PATCH, ':', [s for s, o in OBJ.items() if o.get('maj')])
