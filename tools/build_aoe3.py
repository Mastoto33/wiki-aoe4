#!/usr/bin/env python3
# Construit data/aoe3/{base,db}.json et img/aoe3/*.webp pour Age of Empires III: Definitive Edition.
# Usage : python3 -I tools/build_aoe3.py <dossier du dépôt aoe3-de-skill> [<dossier Natural Earth>]
#   aoe3-de-skill : github.com/ikaros-ch/aoe3-de-skill (MIT, licence dans tools/aoe3/) : tableaux tirés des fichiers du jeu
#   Natural Earth : mêmes fichiers que tools/build_cartes.mjs ; sans lui, les illustrations de civ existantes sont gardées
# Les noms français et les textes sont écrits pour ce site : tools/aoe3/{unites,batiments,technos,passages}.txt et civs.json.
# Aucune image du jeu, sauf la couverture du hub : les pictogrammes et les drapeaux sont dessinés par js/aoe3.js.
import json, re, sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools')); import atlas
SRC, OUT, IMG, TXT = Path(sys.argv[1]) / 'aoe3-de/data', ROOT / 'data/aoe3', ROOT / 'img/aoe3', ROOT / 'tools/aoe3'
MAJ = {'nom': '19.18806', 'date': '2026-11-11', 'base': '19.17293'}
CIVS = json.loads((TXT / 'civs.json').read_text(encoding='utf-8'))
AGE = {'Exploration (I)': 1, 'Commerce (II)': 2, 'Fortress (III)': 3, 'Industrial (IV)': 4, 'Imperial (V)': 5}
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower().replace('’', '').replace("'", '')).strip('-')
num = lambda n: int(n) if float(n).is_integer() else round(float(n), 2)
def lignes(f): return [[x.strip() for x in l.split('|')] for l in (TXT / f).read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith('#')]
def tables(f):
    out, cur, hdr = {}, None, None
    for l in (SRC / f'{f}.md').read_text(encoding='utf-8').splitlines():
        if m := re.match(r'### .*? — (.*?)(?: \(\d+\))?$', l): cur = m[1]; out[cur] = []; hdr = None
        elif cur and l.startswith('|'):
            c = [x.strip() for x in l.strip()[1:-1].split('|')]
            if hdr is None: hdr = c
            elif not set(l) <= set('|- '): out[cur].append(dict(zip(hdr, c)))
        elif cur and l.startswith('- '): out[cur].append({'_': l})
    return out
T = {s: tables(c['src']) for s, c in CIVS.items()}
def cout(t):
    c = dict((b, num(a)) for a, b in re.findall(r'([\d.]+)(F|W|G|Inf|XP)\b', t)); return [c.get(k, 0) for k in ('F', 'W', 'G', 'Inf', 'XP')]

# ---------- classes ----------
CL = {'AbstractVillager': 'vil', 'AbstractArtillery': 'art', 'AbstractCavalry': 'cav', 'AbstractLightInfantry': 'choc', 'AbstractHeavyInfantry': 'infl', 'AbstractSiegeTrooper': 'sie', 'Ship': 'nav', 'AbstractLightCavalry': 'cavl',
      'AbstractRangedShockInfantry': 'chocd', 'AbstractHeavyCavalry': 'cavh', 'AbstractCoyoteMan': 'coy', 'AbstractInfantry': 'inf', 'Hero': 'heros', 'Mercenary': 'merc', 'AbstractSkirmisher': 'tir', 'AbstractWarship': 'guerre', 'AbstractWarShip': 'guerre',
      'Building': 'bat', 'AbstractWall': 'mur', 'Guardian': 'gar', 'Huntable': 'gibier', 'Arrow Knight': 'fleche', 'Rifle Rider': 'fusil', 'AbstractCounterSkirmisher': 'ctir'}
FAM = [('nav', r'\bShip\b|AbstractFishingBoat|AbstractWarship'), ('art', 'AbstractArtillery'), ('ele', 'AbstractElephant|AbstractSiegeElephant'), ('cavl', 'AbstractLightCavalry|AbstractRangedCavalry'), ('cavh', 'AbstractHeavyCavalry'), ('cav', 'AbstractCavalry\\b'),
       ('choc', 'AbstractLightInfantry|AbstractRangedShockInfantry|AbstractCoyoteMan'), ('infl', 'AbstractHeavyInfantry'), ('tir', 'AbstractRangedInfantry|AbstractArcher|AbstractRifleman|AbstractSkirmisher'), ('inf', 'AbstractInfantry')]
ROLE = {'Siege': 's', 'Melee': 'm', 'Ranged': 'r', 'Cannon': 'r'}
TYPE = {'Hand': 'm', 'Ranged': 'r', 'Siege': 's'}
def attaques(t):
    out = {}
    for m in re.finditer(r'(Siege|Melee|Ranged|Cannon) ([\d.]+) (Hand|Ranged|Siege) (?:r([\d.]+) )?/([\d.]+)s(?: area ([\d.]+))?(?: \(([^)]*)\))?', t):
        a = {'v': num(m[2]), 't': TYPE[m[3]], 'rt': num(m[5])}
        if m[4]: a['r'] = num(m[4])
        if m[6]: a['z'] = num(m[6])
        b = {CL[c]: num(x) for x, c in re.findall(r'x([\d.]+) vs ([^,)]+)', m[7] or '') if c in CL and num(x) != 1}
        if b: a['b'] = b
        k = ROLE[m[1]]
        if m[1] == 'Cannon' and 'r' in out: out['r2'] = out['r']
        out[k] = a
    return out
# équilibrage 19.18806 du 11 novembre 2026, ajouté à la main (notes officielles) ; les tableaux du dépôt sont de la mise à jour précédente
def maj(e, o):
    at = o.get('at', {})
    if e == 'Otontin Slinger': at['r'] |= {'v': 14.4, 'rt': 3}
    if e == 'Bow Rider': o['hp'] = 225
    if e == 'Gunboat': at['r']['v'] = 30
    if e == 'Huaraca': o['hp'] = 128
    if e == 'Morutaru': at['r']['r'] = 38
    if e == 'Piechur': at['r']['b']['infl'] = 1.75
    if e == 'Canoe':
        o['sp'] = 7.5; o['tt'] = 15
        for k in at: at[k]['r'] = 16

# ---------- objets ----------
OBJ, NOMFR, HAVE, AGES = {}, {}, defaultdict(set), defaultdict(dict)
ALIAS = {'Veteran Halberdier': 'Halberdier', 'xpIroquoisWarchief': 'War Chief', 'Shrine': 'Shrine'}
def lire(k, fichier, sections):
    noms = {l[0].replace('’', "'"): l for l in lignes(fichier)}; tout, sautes = defaultdict(list), Counter()
    for s, t in T.items():
        tags = {}
        for r in t.get('Unit and building details', []):
            if m := re.match(r'- \*\*(.*?)\*\* \(`(.*?)`', r['_']): tags[m[2]] = r['_'].split('Tags: ')[-1]
        for sec in sections:
            for r in t.get(sec, []):
                if 'Name' not in r: continue
                e = ALIAS.get(r['Name'], re.sub(r'^(Veteran|Elite) ', '', r['Name']))
                if e not in noms:
                    if r['Access'] == 'Standard' and not re.search('Wagon|Builder|Rickshaw|Travois|Mansabdar| the |Pet ', r['Name']): sautes[r['Name']] += 1
                    continue
                tout[e].append((r['Access'] != 'Standard', s, r, tags.get(r['ID'].strip('`'), '')))
    for e, l in noms.items():
        if e not in tout:
            if e != 'Factory': print('!! absent des données :', e)
            else: OBJ['factory'] = {'k': 'b', 'n': l[1], 'en': e, 'd': l[2], 'a': 4, 'c': [0] * 5, 'env': 1}; HAVE_TOUS.add('factory')
            continue
        i = slug(e); std = [x for x in tout[e] if not x[0]] or tout[e]
        # même nom, plusieurs versions dans les fichiers : on garde la plus répandue
        r = Counter((x[2]['Cost'], x[2]['HP'], x[2]['Attacks']) for x in std).most_common(1)[0][0]
        a, s, r, tg = next(x for x in std if (x[2]['Cost'], x[2]['HP'], x[2]['Attacks']) == r)
        ag = Counter(AGE.get(x[2]['Age'], 1) for x in std).most_common(1)[0][0]
        o = {'k': k, 'n': l[1], 'en': e, 'd': l[2], 'a': ag, 'c': cout(r['Cost'])}
        if r['Train']: o['tt'] = num(r['Train'].rstrip('s'))
        if r['Pop']: o['pop'] = num(r['Pop'])
        if r['HP']: o['hp'] = num(r['HP'])
        if r['Speed'] and float(r['Speed']): o['sp'] = num(r['Speed'])
        if r['LOS']: o['los'] = num(r['LOS'])
        res = {TYPE[a]: num(b) for a, b in re.findall(r'(Hand|Ranged|Siege) ([\d.]+)%', r['Resist']) if num(b)}
        if res: o['res'] = res
        at = attaques(r['Attacks'])
        if at: o['at'] = at
        if k == 'u':
            o['f'] = [f for f, x in FAM if re.search(x, tg)]; o['cl'] = sorted({c for n, c in CL.items() if re.search(rf'\b{n}\b', tg)} | ({'fleche'} if e == 'Arrow Knight' else {'fusil'} if e == 'Rifle Rider' else set()))
            if a: o['env'] = 1
            if e.endswith(' Army'): o['arm'] = 1; o['f'] = ['arm']; [o.pop(x, None) for x in ('hp', 'at', 'res', 'sp', 'los')]  # un groupe : les fichiers ne donnent pas ses chiffres
            elif re.search('Herdable', tg): o['f'] = ['bet']
            elif re.search('AbstractVillager', tg) or e in ('Architect', 'Envoy', 'Settler Wagon'): o['f'] = ['eco']
            elif 'heros' in o['cl']: o['f'] = ['heros']
            elif re.search('AbstractHealer|AbstractPriest', tg): o['f'] = ['soin']
            # tir absent des tableaux du dépôt : chiffres incomplets, pas de duel calculé
            if e in ('Bow Rider', 'Keshik', 'Flamethrower') or 'at' in o and 'r' not in o['at'] and 'm' not in o['at'] and 'nav' not in o['f']: o['inc'] = 1
        maj(e, o); o['de'] = [x.strip() for x in Counter(y.strip() for x in std for y in re.split(r'[,;]', x[2]['From'])) if x.strip()]
        OBJ[i] = o; NOMFR[e] = l[1]
        for hors, s, r, _ in tout[e]:
            if not hors or a: HAVE[s].add(i)
            if not hors and AGE.get(r['Age'], ag) != ag: AGES[s][i] = AGE[r['Age']]
    if sautes: print(k, 'sans fiche :', dict(sautes))
HAVE_TOUS = set()
lire('b', 'batiments.txt', ['Roster: Buildings'])
NATIFS = 'Native warriors (only with that native settlement on the map): Units'  # les gurkhas y sont rangés, mais la caserne indienne les forme
for s, t in T.items():
    if s == 'indiens': t['Roster: Units'] += [r | {'Access': 'Standard'} for r in t[NATIFS] if r['Name'] == 'Gurkha']
lire('u', 'unites.txt', ['Roster: Units', 'Roster: Ships'])
B = {o['en']: i for i, o in OBJ.items() if o['k'] == 'b'}
for o in OBJ.values():
    l = [x for x in o.pop('de', []) if x in B and B[x] != o]
    if o['k'] == 'u' and l: o['by'] = B[next((x for x in l if x not in ('Fort', 'Dock', 'Castle', 'Palace', 'Town Center')), l[0])]
    if o['k'] == 'u' and 'nav' in o['f'] and 'Dock' in l: o['by'] = 'dock'
for e, n, a, d in lignes('technos.txt'):
    q = e.replace('’', "'"); l = [(s, r) for s, t in T.items() for r in t['Technologies'] if r.get('Technology') == q and r['Access'] == 'Standard']
    assert l, e
    r = Counter((r['Cost'], r['Time'], r['Researched at']) for _, r in l).most_common(1)[0][0]; i = slug(e)
    OBJ[i] = {'k': 't', 'n': n, 'en': e, 'd': d, 'a': int(a), 'c': cout(r[0]), 'tt': num(r[1].rstrip('s') or 0)}
    if r[2] in B: OBJ[i]['by'] = B[r[2]]
    for s, _ in l: HAVE[s].add(i)

# ---------- envois et changements d'âge ----------
COLIS = {'Cord': 'de bois', 'Crate': 'de nourriture', 'Chest': 'd’or', 'Token': 'd’influence'}
LIVRES = {'Collection of Books': 'livres (expérience)', 'Large Collection of Books': 'gros lots de livres (expérience)'}
CHARIOT = {'Covered Wagon': 'chariot de forum', 'Outpost Wagon': 'chariot d’avant-poste', 'Fort Wagon': 'chariot de fort', 'Military Wagon': 'chariot militaire', 'Arsenal Wagon': 'chariot d’arsenal', 'Factory Wagon': 'chariot de manufacture', 'Homestead Wagon': 'chariot de ferme',
    'Church Wagon': 'chariot d’église', 'Lombard Wagon': 'chariot de mont-de-piété', 'Travois': 'travois', 'Farm Travois': 'travois de ferme', 'Native Embassy Travois': 'travois d’ambassade', 'War Hut Travois': 'travois de hutte de guerre', 'Nobles\' Hut Travois': 'travois de hutte des nobles',
    'Rice Paddy Rickshaw': 'pousse-pousse de rizière', 'Market Rickshaw': 'pousse-pousse de marché', 'Castle Rickshaw': 'pousse-pousse de château', 'Military Rickshaw': 'pousse-pousse militaire', 'Orchard Rickshaw': 'pousse-pousse de verger', 'Indian Market Rickshaw': 'pousse-pousse de marché indien',
    'Camp Builder': 'bâtisseur de tour', 'Hausa Builder': 'bâtisseur haoussa', 'Advanced Hot Air Balloon': 'ballon', 'Leonardo\'s Tank': 'char de Léonard', 'Pig': 'cochons', 'Drummer': 'tambours', 'Papal Guard': 'gardes papaux', 'Papal Bombard': 'bombardes papales', 'Native Scout': 'éclaireur natif',
    'Haudenosaunee Tomahawk': 'guerriers haudenosaunee', 'Black Brunswicker': 'Brunswickois noirs', 'Royal Musketeer': 'mousquetaires royaux', 'Royal Dragoon': 'dragons royaux', 'Line Infantry': 'fantassins de ligne', 'Inuit Qamutik': 'traîneaux inuits',
    'Somali Issa Warrior': 'guerriers issas', 'Sudanese Dervish': 'derviches soudanais', 'Gatling Camel': 'chameaux à mitrailleuse', 'Akan Ankobia': 'gardes ankobia', 'Berber Camel Rider': 'méharistes berbères', 'Priestess': 'prêtresses', 'Healer': 'guérisseurs', 'Builder Travois': 'travois de construction',
    'Jaeger': 'chasseurs', 'Li\'l Bombard': 'petites bombardes', 'Highlander': 'highlanders', 'Battleship': 'cuirassé de bataille', 'Bison': 'bisons', 'Irish Brigadier': 'brigadistes irlandais', 'Harquebusier': 'carabins', 'Gurkha': 'gurkhas',
    'Giant Grenadier': 'grenadiers géants', 'Black Rider': 'cavaliers noirs', 'Landsknecht': 'lansquenets', 'Gallowglass': 'gallowglass', 'Royal Horseman': 'cavaliers royaux', 'LogicalTypePickableOutlaw': 'hors-la-loi', 'Ronin': 'rōnins', 'Xebec': 'chébecs',
    'Cranequinier': 'cranequiniers', 'Armored Pistoleer': 'pistoliers cuirassés', 'Swiss Pikeman': 'piquiers suisses', 'Fusilier': 'fusiliers', 'Mounted Infantry': 'fantassins montés', 'Bosniak': 'bosniaques', 'Pandour': 'pandours', 'Cannoneer': 'canonniers',
    'Manchu': 'Mandchous', 'Clansman': 'hommes de clan', 'Jat Lancer': 'lanciers jats', 'Mounted Rifleman': 'fusiliers montés', 'Fortified Wagon': 'chariots fortifiés', 'Ninja': 'ninjas', 'Boyar': 'boyards', 'Evzone': 'evzones', 'Askari': 'askaris',
    'Prospector Wagon': 'chariot de prospecteur', 'Flail Elephant': 'éléphants à fléau', 'War Dhow': 'boutres de guerre', 'Totenkopf Hussar': 'hussards à tête de mort', 'Bagpiper': 'joueurs de cornemuse', 'Trading Post Wagon': 'chariot de comptoir', 'Mill Wagon': 'chariot de moulin',
    'Estate Wagon': 'chariot de domaine', 'Trading Post Rickshaw': 'pousse-pousse de comptoir', 'Dock Rickshaw': 'pousse-pousse de port', 'Village Rickshaw': 'pousse-pousse de village', 'Monastery Rickshaw': 'pousse-pousse de monastère', 'Consulate Rickshaw': 'pousse-pousse de consulat',
    'Dojo Rickshaw': 'pousse-pousse de dojo', 'Commandery Wagon': 'chariot de commanderie', 'Hacienda Wagon': 'chariot d’hacienda', 'Torp Wagon': 'chariot de torp', 'Blockhouse Wagon': 'chariot de blockhaus', 'Bank Wagon': 'chariot de banque', 'Artillery Foundry Wagon': 'chariot de fonderie',
    'Shrine Wagon': 'chariot de sanctuaire', 'Palace Builder': 'bâtisseur de palais', 'University Builder': 'bâtisseur d’université', 'Stronghold Travois': 'travois de forteresse', 'Kallanka Travois': 'travois de kallanka', 'Trading Post Travois': 'travois de comptoir',
    'Battle Canoe': 'pirogues de guerre', 'Ranger': 'rangers', 'War Junk': 'jonques de guerre',
    'Customs Wagon': 'chariot de douane', 'Discovery Travois': 'travois de découverte', 'Livestock Market Builder': 'bâtisseur de marché au bétail', 'Collection of Books': 'lot de livres', 'Zebu': 'zébus', 'Sanga': 'sangas', 'Cow': 'vaches', 'General': 'général', 'Grand Master': 'grand maître', 'Chu Ko Nu': 'Chu Ko Nu', 'Carbine Cavalry': 'cavaliers à carabine', 'Iron Flail': 'fléaux de fer', 'Peruvian Dog': 'chiens péruviens'}
manque = Counter()
def envoi(eff):
    """« ships 3 Cords of Wood; ships 2 Settler » devient « 300 de bois, 2 colons » ; None si l'effet n'est pas un simple envoi."""
    res, out = Counter(), []
    for n, x in re.findall(r'ships ([\d.-]+) ([^;]+)', eff):
        n, x = num(n), x.strip()
        if m := re.match(r'(Huge |Tiny |Plentiful )?(Cord|Crate|Chest|Token)s? of (?:(\d+) )?(Wood|Food|Coin|Influence)$', x):
            res[COLIS[m[2]]] += n * (int(m[3]) if m[3] else {'Huge ': 500, 'Plentiful ': 500, 'Tiny ': 50}.get(m[1], 100)); continue
        b = re.sub(r'^(Veteran|Elite) ', '', x); f = CHARIOT.get(x) or LIVRES.get(x) or (NOMFR.get(b) and (NOMFR[b][:1].lower() + NOMFR[b][1:]))
        if not f: manque[x] += 1; return None
        if n == 1 and x in CHARIOT: f = re.sub(r'^(?!rōnins)(\S+?)s( papale)?s?( |$)', r'\1\2\3', f) if not f.startswith(('travois', 'hommes', 'bateaux')) else f
        out.append(f if n == 1 and x in LIVRES else f'{n} {pluriel(f) if n > 1 else f}')
    return ', '.join([f'{v:,} {k}'.replace(',', '\u202f') for k, v in res.items()] + out)
def pluriel(f):
    if f == 'lot de livres': return 'lots de livres'
    if f == 'chariot militaire': return 'chariots militaires'
    if f.startswith(('chariot ', 'travois', 'pousse-pousse ', 'bâtisseur ', 'cuirassé ')): return re.sub(r'^(\S+)', lambda m: m[1] if m[1].endswith('s') or m[1] == 'pousse-pousse' else m[1] + 's', f)
    if f in set(CHARIOT.values()): return f
    if f == 'villageois hindou': return 'villageois hindous'
    if re.search(r'^\S+(s|x|z)( |$)', f) and not re.match(r'(couleuvrine|corps)', f): return f
    t = f.split(' ')
    if '-' in t[0] and t[0].startswith('chevalier'): return ' '.join(['-'.join(p if p.endswith(('s', 'x')) else p + 's' for p in t[0].split('-'))] + t[1:])
    t[0] = t[0] + ('x' if t[0].endswith(('eau', 'eu')) else 's') if t[0] not in ('naginata',) else t[0]
    if len(t) > 1 and t[1] in ('volant', 'ailé', 'fixe', 'lourd', 'léger', 'enflammée', 'emplumé', 'lituanien', 'hindou', 'natif', 'magyar', 'quaker', 'warrior', 'guerrier', 'peul', 'lifidi', 'wakina', 'cetan', 'otontin', 'puma', 'coyote', 'incendiaire', 'mahout', 'oromo', 'ashigaru', 'yumi', 'yabusame', 'qiang', 'espagnol', 'corsaire', 'levé', 'tokala', 'tashunke', 'kanya', 'bombarde', 'militaire', 'fortifié', 'royal'): t[1] += 's'
    return ' '.join(t)
PASS = {l[0]: l[1:] for l in lignes('passages.txt')}
def passages(s):
    out = []
    for r in T[s]['Technologies']:
        n = r.get('Technology')
        if r.get('Access') != 'Standard' or r.get('Researched at') not in ('Town Center', 'Villager', 'Hindu Villager') : continue
        etats = s in ('etats-unis', 'mexicains') and n not in PASS and n not in ('Spies', 'Blockade', 'Immigrants')
        if n not in PASS and not etats: continue
        fr, txt = PASS.get(n, [n, ''])
        c = cout(r['Cost']); a = {600: 2, 700: 2, 800: 2, 900: 2, 1200: 3, 2000: 4, 4000: 5}.get(c[0])
        if not a: a = {'2': 2, '3': 3, '4': 4, '5': 5}.get((re.search(r'(\d)`?$', r['ID']) or [0, ''])[1], 0)
        v = envoi(r['Effect'])
        e = ', '.join(x for x in (v, txt[:1].lower() + txt[1:] if v and txt else txt) if x)
        if not e and '+1 Ships' in r['Effect'].replace('+ 1', '+1'): e = 'Un envoi de la métropole en plus'
        if not e and n == 'New York': e = 'Mercenaires plus forts'
        out.append([a, fr, n if fr != n else '', e[:1].upper() + e[1:]])
    vus = {}
    for a, f, n, e in out: vus.setdefault((a, f), [a, f, n, e])
    return sorted(vus.values(), key=lambda x: x[0])
def envois(s):
    vus = {}
    for r in T[s]['Home City cards']:
        if r.get('Access') != 'Standard' or not r['Effect'].startswith('ships') or re.search(r'(?:^|; )(?!ships)', r['Effect']): continue
        # cadeaux automatiques : uhlans allemands, coffre espagnol, cipayes indiens
        eff = '; '.join(x for x in r['Effect'].split('; ') if not (s == 'espagnols' and 'Treasure Chest' in x))
        if s == 'allemands' and len(eff.split('; ')) > 1: eff = '; '.join(x for x in eff.split('; ') if 'Uhlan' not in x) or eff
        if s == 'allemands': eff = '; '.join(x for x in eff.split('; ') if not re.search('Crossbowman|Prinz Chevauleger', x)) or eff  # les deux versions de la carte
        if s == 'ottomans': eff = '; '.join(x for x in eff.split('; ') if 'Nizam' not in x) or eff  # remplacent les janissaires après une réforme de l'église
        if s == 'indiens': eff = '; '.join(x for x in eff.split('; ') if not re.search(r'ships (1 Hindu Villager|2 Sepoy)$', x))
        if not eff: continue
        if len({x.split(' ', 2)[2] for x in eff.split('; ')}) == 1 and '; ' in eff and re.match(r'ships \d+ [A-Z][A-Za-z ]+$', eff.split('; ')[0]): eff = f"ships {sum(int(x.split()[1]) for x in eff.split('; '))} {eff.split('; ')[0].split(' ', 2)[2]}"
        v = envoi(eff)
        if v: vus.setdefault((AGE[r['Age']], v), [AGE[r['Age']], v, 1 if r['Uses'] == 'inf' else 0])
    return sorted(vus.values(), key=lambda x: (x[0], not x[1][0].isdigit()))

# ---------- civilisations ----------
REF = re.compile(r'\[([^|\]]+)\|([^\]]+)\]'); civs = {}
for s, c in CIVS.items():
    have = HAVE[s] | HAVE_TOUS; C = {r['Card']: r for r in T[s]['Home City cards'] if r.get('Access') == 'Standard'}
    x = {k: v for k, v in c.items() if k not in ('vue', 'src', 'cartes')}
    x['uniq'] = [slug(i) for i in c['uniq']]
    for i in x['uniq']:
        if i not in OBJ or i not in have: print('!!', s, 'unité propre absente :', i)
    x['cartes'] = []
    for n, f, t in c['cartes']:
        if n not in C: print('!!', s, 'carte absente :', n); continue
        x['cartes'].append([AGE[C[n]['Age']], f, n, t])
    x['cartes'].sort(key=lambda l: l[0])
    x['pass'], x['envois'] = passages(s), envois(s)
    if s == 'chinois': have.add('keshik')
    for txt in c['forces'] + c['plan'] + c['bonus'] + c['faibles'] + [c['phrase']]:
        for _, i in REF.findall(txt):
            if i not in OBJ or i not in have and txt not in c['faibles']: print('!!', s, 'cite un objet absent :', i)
    if AGES[s]: x['ages'] = AGES[s]
    x['a'] = [i for i in OBJ if i in have]
    d = re.search(r'\*\*Start:\*\* (.*)', (SRC / f"{c['src']}.md").read_text(encoding='utf-8'))[1]
    for a, b in {'deGrandMaster': 'Grand Master', 'xpIroquoisWarchief': 'War Chief', 'deGeneral': 'General', ' Cattle': '', '1 Crates': '1 Crate', '1 Chests': '1 Chest'}.items(): d = d.replace(a, b)
    x['debut'] = envoi('; '.join('ships ' + y.strip() for y in d.split(','))) or print('!! départ non traduit', s, d)
    civs[s] = x
for i, o in OBJ.items():
    n = sum(i in c['a'] for c in civs.values())
    if o['k'] != 't' and n <= 2 and (o['k'] == 'b' or 'nav' not in o['f'] or n == 1): o['q'] = 1
OBJ['factory'].update(a=4, env=1)  # elle n'arrive que par un chariot de la métropole
print('envois non traduits :', dict(manque.most_common(40)))
assert len(civs) == 24
OUT.mkdir(parents=True, exist_ok=True); IMG.mkdir(parents=True, exist_ok=True)
if len(sys.argv) > 2: atlas.illustrations(Path(sys.argv[2]), IMG, CIVS)
dump = lambda p, x: p.write_text(json.dumps(x, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
dump(OUT / 'base.json', {'maj': MAJ, 'civs': civs}); dump(OUT / 'db.json', {'o': OBJ})
print(Counter(o['k'] for o in OBJ.values()), len(civs), 'civilisations')
