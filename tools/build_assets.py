"""Couvertures de civ, drapeaux de DLC et icônes de ressources, depuis aoe4world/explorer.

Usage : python3 tools/build_assets.py /chemin/vers/explorer /chemin/vers/aoe4world-data
Écrit img/covers/<slug>.webp (1200 px de large), img/dlc/<id>.png, img/res/<nom>.png
et le champ "dlc" de chaque civ dans data/civs.json.
"""
import json
import os
import sys

from PIL import Image

EXP = sys.argv[1]
ROOT = os.path.join(os.path.dirname(__file__), '..')
CIVS = {
    'francais': 'french', 'anglais': 'english', 'saint-empire': 'hre', 'rus': 'rus', 'byzantins': 'byzantines',
    'chinois': 'chinese', 'japonais': 'japanese', 'mongols': 'mongols', 'delhi': 'delhi', 'abbassides': 'abbasid',
    'ottomans': 'ottomans', 'maliens': 'malians', 'vikings': 'vikings', 'ecossais': 'scots', 'sengoku': 'sengoku',
    'zhu-xi': 'zhuxi', 'jin': 'jindynasty', 'horde-or': 'goldenhorde', 'tughluq': 'tughlaq', 'ayyubides': 'ayyubids',
    'ordre-dragon': 'orderofthedragon', 'jeanne': 'jeannedarc', 'templiers': 'templar', 'macedonienne': 'macedonian',
    'lancastre': 'lancaster',
}

# Pas d'illustration officielle pour les Jin : on reprend celle des Chinois.
REPLI = {'jindynasty': 'chinese'}
DLC = {
    'base': 'Jeu de base', 'sultans-ascend': 'The Sultans Ascend', 'knights-of-cross-and-rose': 'Knights of Cross and Rose',
    'dynasties-of-the-east': 'Dynasties of the East', 'yue-feis-legacy': "Yue Fei's Legacy", 'raiders-of-the-north': 'Raiders of the North',
}


def main():
    os.makedirs(os.path.join(ROOT, 'img/covers'), exist_ok=True)
    os.makedirs(os.path.join(ROOT, 'img/dlc'), exist_ok=True)
    os.makedirs(os.path.join(ROOT, 'img/res'), exist_ok=True)
    idx = json.load(open(os.path.join(sys.argv[2] if len(sys.argv) > 2 else EXP + '/../data', 'civilizations/civs-index.json')))
    exp = {v['slug']: v['expansion'][0] for v in idx.values()}
    for slug, src in CIVS.items():
        p = os.path.join(EXP, 'assets/backdrops', f'{REPLI.get(src, src)}-desktop.webp')
        im = Image.open(p)
        if im.mode == 'RGBA':  # illustrations du jeu de base : le dessin n'occupe que la droite
            im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 200 else 0).getbbox())
        im = im.convert('RGB')
        w = min(1200, im.width)
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        im.save(os.path.join(ROOT, f'img/covers/{slug}.webp'), quality=72)
    for d in DLC:
        if d == 'base':
            continue
        im = Image.open(os.path.join(EXP, f'assets/dlc-flag-{d}.png')).convert('RGBA')
        im.thumbnail((64, 64))
        im.save(os.path.join(ROOT, f'img/dlc/{d}.png'))
    for r in ['food', 'wood', 'gold', 'stone', 'time', 'popcap']:
        im = Image.open(os.path.join(EXP, f'assets/resources/{r}.png')).convert('RGBA')
        im.thumbnail((40, 40))
        im.save(os.path.join(ROOT, f'img/res/{r}.png'))
    cp = os.path.join(ROOT, 'data/civs.json')
    civs = json.load(open(cp))
    for c in civs['civs']:
        c['dlc'] = exp[CIVS[c['slug']]]
    civs['dlcs'] = DLC
    json.dump(civs, open(cp, 'w'), ensure_ascii=False, indent=1)
    print('ok')


if __name__ == '__main__':
    main()
