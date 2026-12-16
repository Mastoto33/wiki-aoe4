#!/usr/bin/env python3
"""Construit la base de données unités / bâtiments / technologies depuis aoe4world/data.

Usage :
    git clone --depth 1 https://github.com/aoe4world/data /tmp/aoe4data
    python3 tools/build_db.py /tmp/aoe4data

Sortie : data/db/<civ>.json (noms et descriptions officiels en français) et
img/db/<civ>.webp (planche d'icônes, 64 px, 16 par ligne).
Données : AoE4 World (MIT), contenu du jeu © Microsoft, Game Content Usage Rules.
"""
import json
import re
import os
import sys
from datetime import date

from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/aoe4data'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'data', 'db')
IMG = os.path.join(ROOT, 'img', 'db')
ICON, COLS = 64, 16

CIVS = {
    'francais': 'french', 'anglais': 'english', 'saint-empire': 'hre', 'rus': 'rus', 'byzantins': 'byzantines',
    'chinois': 'chinese', 'japonais': 'japanese', 'mongols': 'mongols', 'delhi': 'delhi', 'abbassides': 'abbasid',
    'ottomans': 'ottomans', 'maliens': 'malians', 'vikings': 'vikings', 'ecossais': 'scots', 'sengoku': 'sengoku',
    'zhu-xi': 'zhuxi', 'jin': 'jindynasty', 'horde-or': 'goldenhorde', 'tughluq': 'tughlaq', 'ayyubides': 'ayyubids',
    'ordre-dragon': 'orderofthedragon', 'jeanne': 'jeannedarc', 'templiers': 'templar', 'macedonienne': 'macedonian',
    'lancastre': 'lancaster',
}
# Classes ciblées par les bonus de dégâts, en français
CIBLES = {
    'heavy': 'blindés', 'light': 'légers', 'cavalry': 'cavalerie', 'infantry': 'infanterie', 'ranged': 'à distance',
    'melee': 'mêlée', 'siege': 'siège', 'building': 'bâtiments', 'ship': 'navires', 'naval_unit': 'navires',
    'worker': 'villageois', 'villager': 'villageois', 'elephant': 'éléphants', 'war_elephant': 'éléphants de guerre',
    'camel': 'chameaux', 'monk': 'religieux', 'religious': 'religieux', 'spearman': 'lanciers', 'knight': 'chevaliers',
    'horseman': 'cavaliers', 'archer': 'archers', 'crossbowman': 'arbalétriers', 'man_at_arms': 'hommes d\'armes',
    'gunpowder': 'poudre', 'infantry_light': 'infanterie légère', 'cavalry_light': 'cavalerie légère',
    'fortified': 'fortifiés', 'wall': 'murs', 'gate': 'portes', 'tower': 'tours', 'keep': 'donjons', 'landmark': 'monuments',
    'military': 'militaires', 'land_military': 'militaires terrestres', 'human': 'humains', 'warship': 'navires de guerre',
}
# Groupes de classes traduits d'un bloc (prioritaires sur la traduction mot à mot)
GROUPES = {
    ('naval', 'unit'): 'navires', ('war', 'elephant'): 'éléphants de guerre', ('worker', 'elephant'): 'éléphants de trait',
    ('light', 'melee', 'infantry'): 'infanterie légère de mêlée', ('melee', 'infantry'): 'infanterie de mêlée',
    ('infantry', 'light'): 'infanterie légère', ('archer', 'ship'): 'navires archers', ('light', 'gunpowder'): 'poudre légère',
    ('light', 'gunpowder', 'infantry'): 'infanterie à poudre légère', ('naval', 'fireship'): 'brûlots',
    ('animal', 'huntable'): 'gibier', ('cavalry', 'archer'): 'archers montés', ('scout',): 'éclaireurs',
    ('massive',): 'unités massives', ('gaia',): 'nature',
}
WTYPE = {'melee': 'Mêlée', 'ranged': 'Distance', 'siege': 'Siège', 'fire': 'Feu'}


def load(p):
    with open(os.path.join(SRC, p), encoding='utf-8') as f:
        return json.load(f)


L = load('locales/fr.json')


NUM = re.compile(r'\d+(?:[.,]\d+)?')


def loc(kind, *ids, en=''):
    """Entrée française. La locale n'a qu'une entrée par id alors que les
    variantes de civ (Delhi/Tughluq, Byzantins/Macédoniens...) partagent les
    mêmes id : on garde le candidat dont les nombres collent au texte anglais."""
    cands = [L[kind][i] for i in ids if i and i in L.get(kind, {})]
    if len(cands) < 2 or not en:
        return cands[0] if cands else {}
    ref = set(NUM.findall(en))

    def score(c):
        got = set(n.replace(',', '.') for n in NUM.findall(c.get('description') or ''))
        return len(ref & got) - 0.5 * len(got - ref)
    return max(cands, key=score)


def cible(t):
    cls = (t or {}).get('class') or []
    parts = [GROUPES.get(tuple(group)) or ' '.join(CIBLES.get(c, c.replace('_', ' ')) for c in group) for group in cls]
    return ' / '.join(parts) or 'cibles'


def jetons(t):
    return [sorted({p for c in g for p in c.split('_')}) for g in ((t or {}).get('class') or [])]


def weapons(ws):
    out = []
    for w in ws or []:
        if not w or w.get('type') not in WTYPE or not w.get('damage'):
            continue
        b = [[cible(m.get('target')), m['value'], jetons(m.get('target'))] for m in w.get('modifiers', []) if m.get('effect') == 'change' and m.get('value')]
        rng = (w.get('range') or {}).get('max') or 0
        out.append({'n': loc('weapons', w.get('id')).get('name') or w.get('name'), 't': WTYPE[w['type']], 'dmg': w['damage'],
                    'spd': w.get('speed'), 'rng': round(rng, 2) if rng > 1 else 0, **({'b': b} if b else {})})
    return out


def armor(a):
    d = {x['type']: x['value'] for x in a or []}
    return [d.get('melee', 0), d.get('ranged', 0)]


def costs(c):
    c = c or {}
    return [c.get('food', 0), c.get('wood', 0), c.get('gold', 0), c.get('stone', 0), c.get('time', 0), c.get('popcap', 0)]


def icon_file(url):
    if not url:
        return None
    rel = url.split('/images/', 1)[-1]
    p = os.path.join(SRC, 'images', rel)
    return p if os.path.exists(p) else None


def build(civ, src):
    icons, items = [], {'unites': [], 'batiments': [], 'technos': []}

    def add_icon(url):
        p = icon_file(url)
        if not p:
            return -1
        if p in icons:
            return icons.index(p)
        icons.append(p)
        return len(icons) - 1

    names = {}
    for kind, key, lk in (('units', 'unites', 'units'), ('buildings', 'batiments', 'buildings'), ('technologies', 'technos', 'technologies')):
        for x in load(f'{kind}/{src}-optimized.json')['data']:
            base = loc(lk, x['id'] + f"-{x.get('minAge', 1)}", x['id'], en=x.get('description') or '')
            e = {'id': x['id'], 'n': base.get('name') or x['name'], 'd': (base.get('description') or x.get('description') or '').strip(),
                 'cl': (base.get('displayClasses') or x.get('displayClasses') or [''])[0], 'a': x.get('minAge') or x.get('age') or 1,
                 'u': bool(x.get('unique')), 'i': add_icon(x.get('icon'))}
            names[x['id']] = e['n']
            if kind == 'technologies':
                m = {**x, **((x.get('variations') or [{}])[0])}
                e['c'] = costs(m.get('costs'))
                e['by'] = m.get('producedBy', [])
            else:
                vs = []
                for v in x.get('variations', []) or [{'id': x['id']}]:
                    m = {**x, **v, **(x.get('shared', {}).get(v['id'], {}))}
                    lv = loc(lk, v['id'])
                    vs.append({'a': m.get('age') or e['a'], 'n': lv.get('name') or m.get('name'), 'c': costs(m.get('costs')),
                               'hp': m.get('hitpoints'), 'ar': armor(m.get('armor')), 'w': weapons(m.get('weapons')),
                               'mv': (m.get('movement') or {}).get('speed')})
                # dédoublonne les variantes identiques
                seen, uniq = set(), []
                for v in sorted(vs, key=lambda v: v['a']):
                    k = json.dumps(v, sort_keys=True)
                    if k not in seen:
                        seen.add(k)
                        uniq.append(v)
                e['v'] = uniq
                e['by'] = x.get('producedBy', [])
                if kind == 'units':
                    e['k'] = sorted({p for c in (x.get('classes') or []) if not c.startswith(('find_', 'annihilation', 'included_by', 'formational')) for p in c.split('_')})
            items[key].append(e)

    # producteurs en noms français
    for lst in items.values():
        for e in lst:
            e['by'] = sorted({names.get(b) or loc('buildings', b).get('name') or loc('units', b).get('name') or b.replace('-', ' ') for b in e.get('by', [])})
        lst.sort(key=lambda e: (e['a'], not e['u'], e['n']))

    civdata = loc('civilizations', src)
    bonus = []
    for o in civdata.get('overview', []):
        bonus.append({'t': o.get('title'), **({'l': o['list']} if o.get('list') else {}), **({'d': o['description']} if o.get('description') else {})})

    rows = (len(icons) + COLS - 1) // COLS or 1
    sheet = Image.new('RGBA', (COLS * ICON, rows * ICON), (0, 0, 0, 0))
    for k, p in enumerate(icons):
        try:
            im = Image.open(p).convert('RGBA').resize((ICON, ICON), Image.LANCZOS)
            sheet.paste(im, ((k % COLS) * ICON, (k // COLS) * ICON))
        except OSError:
            pass
    sheet.save(os.path.join(IMG, f'{civ}.webp'), 'WEBP', quality=82, method=4)
    return {'civ': civ, 'maj': date.today().isoformat(), 'nom': civdata.get('name'), 'resume': civdata.get('description'),
            'axes': civdata.get('classes'), 'bonus': bonus, 'sprite': {'cols': COLS, 'rows': rows}, **items}


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(IMG, exist_ok=True)
    for civ, src in CIVS.items():
        d = build(civ, src)
        with open(os.path.join(OUT, f'{civ}.json'), 'w', encoding='utf-8') as f:
            json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
        print(f"{civ:14} {len(d['unites']):3} unités {len(d['batiments']):3} bâtiments {len(d['technos']):3} technos")


if __name__ == '__main__':
    main()
