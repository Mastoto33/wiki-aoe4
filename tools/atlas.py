# Illustrations des civs (AoE I, II et III) : cartes dessinées façon atlas ancien. Appelé par tools/build_aoe1.py et les scripts suivants.
import json, math
from PIL import Image, ImageDraw, ImageFilter, ImageChops

def illustrations(ne, dossier, civs, hub):
    """Carte dessinée façon atlas ancien : une par civ, plus une pour l'écran de choix du jeu. Tracés Natural Earth (domaine public)."""
    geo = lambda n: [f['geometry'] for f in json.loads((ne / f'{n}.geojson').read_text(encoding='utf-8'))['features'] if f['geometry']]
    polys = lambda g: [r for x in g for p in ([x['coordinates']] if x['type'] == 'Polygon' else x['coordinates'] if x['type'] == 'MultiPolygon' else []) for r in p[:1]]
    lines = lambda g: [l for x in g for l in ([x['coordinates']] if x['type'] == 'LineString' else x['coordinates'] if x['type'] == 'MultiLineString' else [])]
    land, lakes, riv = polys(geo('ne_10m_land')), polys(geo('ne_50m_lakes')), lines(geo('ne_50m_rivers_lake_centerlines'))
    W, H = 1200, 600
    def carte(nom, lon, lat, demi, points, emb=None):
        S = 2; w, h = W * S, H * S; k = math.cos(math.radians(lat)); e = h / 2 / demi
        xy = lambda p: (w / 2 + (p[0] - lon) * k * e, h / 2 - (p[1] - lat) * e)
        vu = lambda r: any(abs((p[0] - lon) * k) < demi * 2.6 and abs(p[1] - lat) < demi * 1.6 for p in r[::3] + r[-1:])
        masque = Image.new('L', (w, h), 0); d = ImageDraw.Draw(masque)
        for r in land:
            xs, ys = [p[0] for p in r], [p[1] for p in r]
            if (max(xs) - lon) * k > -demi * 2.2 and (min(xs) - lon) * k < demi * 2.2 and max(ys) > lat - demi * 1.2 and min(ys) < lat + demi * 1.2: d.polygon([xy(p) for p in r], fill=255)
        for r in lakes:
            if vu(r): d.polygon([xy(p) for p in r], fill=0)
        masque = masque.resize((W, H), Image.LANCZOS)
        im = Image.new('RGB', (W, H), '#27424c')
        for ep, col in ((23, '#2c4953'), (15, '#33525c'), (8, '#3d5f69')):  # lignes de côte
            im.paste(col, mask=masque.filter(ImageFilter.GaussianBlur(ep / 2)).point(lambda v: 255 if v > 12 else 0))
        ombre = ImageChops.offset(masque.filter(ImageFilter.GaussianBlur(5)), 3, 5); im.paste('#1c3038', mask=ombre.point(lambda v: v * 5 // 10))
        im.paste('#cdb88d', mask=masque)
        bord = ImageChops.subtract(masque, masque.filter(ImageFilter.GaussianBlur(14))); im.paste('#a88d5c', mask=bord)
        lueur = Image.new('L', (W, H), 0); d = ImageDraw.Draw(lueur)
        for p in points if len(points) == 1 else []:
            x, y = (v / S for v in xy(p)); d.ellipse((x - 150, y - 110, x + 150, y + 110), fill=135)
        lueur = ImageChops.multiply(lueur.filter(ImageFilter.GaussianBlur(55)), masque); im.paste('#b5502f', mask=lueur)
        eau = Image.new('L', (w, h), 0); d = ImageDraw.Draw(eau)
        for l in riv:
            if vu(l): d.line([xy(p) for p in l], fill=255, width=5, joint='curve')
        im.paste('#4b7380', mask=ImageChops.multiply(eau.resize((W, H), Image.LANCZOS), masque))
        grain = Image.effect_noise((W // 3, H // 3), 26).resize((W, H), Image.BICUBIC).convert('RGB'); im = Image.blend(im, ImageChops.overlay(im, grain), .32)
        d = ImageDraw.Draw(im)
        for p in points:
            x, y = (v / S for v in xy(p)); d.ellipse((x - 8, y - 8, x + 8, y + 8), fill='#37352F'); d.ellipse((x - 5, y - 5, x + 5, y + 5), fill='#e9c46a')
        vign = Image.new('L', (W, H), 0); ImageDraw.Draw(vign).ellipse((-W * .2, -H * .35, W * 1.2, H * 1.35), fill=255); vign = ImageChops.invert(vign.filter(ImageFilter.GaussianBlur(90)))
        im.paste('#14211f', mask=vign.point(lambda v: v * 6 // 10))
        im.save(dossier / f'art-{nom}.webp', quality=74, method=6)
    for s, c in civs.items(): carte(s, *c['vue'], [c['cap'][1:]])
    carte('hub', *hub, [c['cap'][1:] for c in civs.values() if abs((c['cap'][1] - hub[0]) * math.cos(math.radians(hub[1]))) < hub[2] * 2 and abs(c['cap'][2] - hub[1]) < hub[2]])
