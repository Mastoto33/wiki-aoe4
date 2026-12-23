// Dessine la carte de chaque page Histoire à partir des lieux de data/histoire/cles/<slug>.json (AoE IV) , data/aom/histoire/cles/<panthéon>.json (Mythology), data/aoe1/histoire/cles/<civ>.json (AoE I), data/aoe2/histoire/cles/<civ>.json (AoE II) et data/aoe3/histoire/cles/<civ>.json (AoE III).
// Usage : node tools/build_cartes.mjs <dossier>
// <dossier> contient les tracés Natural Earth (domaine public), à prendre dans github.com/nvkelso/natural-earth-vector/geojson :
//   ne_10m_land, ne_50m_land, ne_50m_lakes, ne_50m_rivers_lake_centerlines (.geojson)
// À relancer après tout ajout ou déplacement d'un lieu. Le champ « carte » de chaque fichier est réécrit.
import fs from 'fs';
const dir = process.argv[2];
if (!dir) { console.error('Usage : node tools/build_cartes.mjs <dossier Natural Earth>'); process.exit(2); }
const W = 480, PIN = 21; // largeur du dessin, écart minimal entre deux pastilles
const geo = n => JSON.parse(fs.readFileSync(`${dir}/${n}.geojson`, 'utf8')).features.map(f => f.geometry).filter(Boolean);
const polys = g => g.flatMap(x => x.type === 'Polygon' ? x.coordinates : x.type === 'MultiPolygon' ? x.coordinates.flat() : []);
const lines = g => g.flatMap(x => x.type === 'LineString' ? [x.coordinates] : x.type === 'MultiLineString' ? x.coordinates : []);
const terre = { fin: polys(geo('ne_10m_land')), large: polys(geo('ne_50m_land')) };
const lacs = polys(geo('ne_50m_lakes')), fleuves = lines(geo('ne_50m_rivers_lake_centerlines'));

/* découpe d'un polygone par le cadre (Sutherland-Hodgman) */
function clip(ring, [x0, y0, x1, y1]) {
  const cotes = [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]];
  let out = ring;
  for (const [ax, v, s] of cotes) {
    const inn = p => (p[ax] - v) * s >= 0, src = out; out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[(i + src.length - 1) % src.length], b = src[i];
      const cut = () => { const t = (v - a[ax]) / (b[ax] - a[ax]); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; };
      if (inn(b)) { if (!inn(a)) out.push(cut()); out.push(b); } else if (inn(a)) out.push(cut());
    }
    if (!out.length) return out;
  }
  return out;
}
const aire = r => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const alleger = (pts, d) => pts.filter((p, i, a) => { if (!i || i === a.length - 1) { p.ok = 1; a.last = p; return true; } if (Math.hypot(p[0] - a.last[0], p[1] - a.last[1]) < d) return false; a.last = p; return true; });
const trace = (pts, fin) => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + fin;

for (const rep of ['../data/histoire/cles/', '../data/aom/histoire/cles/', '../data/aoe1/histoire/cles/', '../data/aoe2/histoire/cles/', '../data/aoe3/histoire/cles/'].map(d => new URL(d, import.meta.url)))
for (const f of fs.readdirSync(rep).filter(f => f.endsWith('.json'))) {
  const url = new URL(f, rep), g = JSON.parse(fs.readFileSync(url, 'utf8'));
  const lo = g.lieux.map(l => l.lon), la = g.lieux.map(l => l.lat);
  const cy = (Math.min(...la) + Math.max(...la)) / 2, cx = (Math.min(...lo) + Math.max(...lo)) / 2, k = Math.cos(cy * Math.PI / 180);
  /* cadre : tous les lieux, 18 % de marge, format entre 1,25 et 1,8 */
  let w = Math.max((Math.max(...lo) - Math.min(...lo)) * k * 1.36, 5), h = Math.max((Math.max(...la) - Math.min(...la)) * 1.36, 3.5);
  if (w / h > 1.8) h = w / 1.8; else if (w / h < 1.25) w = h * 1.25;
  const box = [cx - w / k / 2, cy - h / 2, cx + w / k / 2, cy + h / 2], e = W / w, H = Math.round(h * e);
  const xy = p => [(p[0] - box[0]) * k * e, (box[3] - p[1]) * e];
  const formes = (src, min) => src.map(r => clip(r.slice(0, -1), box)).filter(r => r.length > 2).map(r => alleger(r.map(xy), .9)).filter(r => r.length > 2 && aire(r) > min).map(r => trace(r, 'Z')).join('');
  const dans = p => p[0] >= box[0] && p[0] <= box[2] && p[1] >= box[1] && p[1] <= box[3];
  const eau = fleuves.flatMap(l => { const out = []; let c = []; for (const p of l) { if (dans(p)) c.push(xy(p)); else if (c.length) { out.push(c); c = []; } } if (c.length) out.push(c); return out; })
    .filter(l => l.length > 1).map(l => trace(alleger(l, 1.5), '')).join('');
  /* pastilles : on écarte celles qui se chevauchent, un trait les relie à leur vrai emplacement */
  const vrai = g.lieux.map(l => xy([l.lon, l.lat])), pos = vrai.map((p, i) => [p[0] + i * .01, p[1] + i * .007]);
  for (let t = 0; t < 400; t++) for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
    const dx = pos[j][0] - pos[i][0], dy = pos[j][1] - pos[i][1], d = Math.hypot(dx, dy) || .01;
    if (d < PIN) { const m = (PIN - d) / 2 / d; pos[i][0] -= dx * m; pos[i][1] -= dy * m; pos[j][0] += dx * m; pos[j][1] += dy * m; }
  }
  /* noms : à droite, à gauche, dessous ou dessus, seulement s'il y a la place */
  const pris = pos.map(p => [p[0] - 10, p[1] - 10, p[0] + 10, p[1] + 10]);
  const points = g.lieux.map((l, i) => {
    const [x, y] = pos[i], L = l.n.length * 5.7 + 2;
    const choix = [[12, 4, 'start', 12, 12 + L, -6, 7], [-12, 4, 'end', -12 - L, -12, -6, 7], [0, 21, 'middle', -L / 2, L / 2, 11, 24], [0, -13, 'middle', -L / 2, L / 2, -24, -11]];
    const c = choix.find(c => { const b = [x + c[3], y + c[5], x + c[4], y + c[6]]; return b[0] > 2 && b[2] < W - 2 && b[1] > 2 && b[3] < H - 2 && !pris.some(r => b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]); });
    if (c) pris.push([x + c[3], y + c[5], x + c[4], y + c[6]]);
    const n = v => +v.toFixed(1), loin = Math.hypot(x - vrai[i][0], y - vrai[i][1]) > 3;
    return { x: n(x), y: n(y), ...(loin ? { vx: n(vrai[i][0]), vy: n(vrai[i][1]) } : {}), ...(c ? { nom: [c[0], c[1], c[2]] } : {}) };
  });
  g.carte = { l: W, h: H, terre: formes(w < 16 ? terre.fin : terre.large, 2), lacs: formes(lacs, 4), fleuves: eau, points };
  fs.writeFileSync(url, JSON.stringify(g, null, 1).replace(/\{\n\s+"x"[^}]*\}/g, s => s.replace(/\s*\n\s*/g, ' ')) + '\n');
  console.log(f, `${W}×${H}`, Math.round(JSON.stringify(g.carte).length / 1024) + ' Ko', points.filter(p => !p.nom).length ? points.filter(p => !p.nom).length + ' nom(s) masqué(s)' : '');
}
