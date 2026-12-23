// Dessine img/aoe3/civ-<civ>.svg : un médaillon par civ, d'après des drapeaux et emblèmes historiques simplifiés (dessins maison, aucun élément du jeu).
// Usage : node tools/aoe3/drapeaux.mjs
import fs from 'fs';
const out = new URL('../../img/aoe3/', import.meta.url);
const r = (c, x = 0, y = 0, w = 48, h = 48) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const p = (d, c, s = '') => `<path d="${d}" fill="${c}" ${s}/>`;
const t = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const c = (x, y, q, f, s = '') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${s}/>`;
const h3 = (a, b, d) => r(a, 0, 0, 48, 16) + r(b, 0, 16, 48, 16) + r(d, 0, 32, 48, 16);
const v3 = (a, b, d) => r(a, 0, 0, 16, 48) + r(b, 16, 0, 16, 48) + r(d, 32, 0, 16, 48);
const nord = (f, x) => r(f) + r(x, 14, 0, 7, 48) + r(x, 0, 20.5, 48, 7);
const tour = (n, f, dep = -90) => Array.from({ length: n }, (_, i) => f(dep + i * 360 / n, i)).join('');
const pol = (a, q, x = 24, y = 24) => [x + q * Math.cos(a * Math.PI / 180), y + q * Math.sin(a * Math.PI / 180)].map(v => +v.toFixed(1));
const etoile = (x, y, q, f, n = 5, k = .4) => p('M' + Array.from({ length: n * 2 }, (_, i) => pol(-90 + i * 180 / n, i % 2 ? q * k : q, x, y).join(' ')).join('L') + 'Z', f);
const lys = (x, y, k, f) => `<g transform="translate(${x} ${y}) scale(${k})">${p('M0-8C3-5 3.4-1 1.4 3h-2.8C-3.4-1-3-5 0-8ZM-2 3C-3-2-8-3-8 1c0 2 2 3 3.5 2C-5 1.5-3 1.5-3 4ZM2 3C3-2 8-3 8 1c0 2-2 3-3.5 2C5 1.5 3 1.5 3 4ZM-4 4h8v1.600h-8ZM-1.2 6h2.400L2 9 0 10.5-2 9Z', f)}</g>`;
const aigle = (f, bec) => p('M24 9c-2 0-3 1.5-3 3l-2 1 2.5 1C21 16 20 17 18 17c-4 0-8-3-11-6 0 5 1 8 3 10l-3-.5c1 3 3 5 5.5 6L10 27c2 3 5 4 8.5 4l-3.5 7 5-2 .5 4L24 37l3.5 3 .5-4 5 2-3.5-7c3.5 0 6.5-1 8.5-4l-2.5-.5C38 25.5 40 23.5 41 20.500L38 21c2-2 3-5 3-10-3 3-7 6-11 6-2 0-3-1-3.5-3l2.5-1-2-1c0-1.5-1-3-3-3Z', f) + p('M22 11.5 18.5 13l3 1Z', bec);
const D = {
  britanniques: r('#1f3a7a') + t('M0 0 48 48M48 0 0 48', '#fff', 9) + t('M0 0 48 48M48 0 0 48', '#c0273a', 3.5) + t('M24 0V48M0 24H48', '#fff', 14) + t('M24 0V48M0 24H48', '#c0273a', 8),
  francais: r('#24479b') + lys(24, 14, 1, '#f0cf6a') + lys(14, 31, 1, '#f0cf6a') + lys(34, 31, 1, '#f0cf6a'),
  neerlandais: h3('#e8862a', '#fff', '#2a4d94'),
  allemands: r('#e8bd3c') + aigle('#1f1d1a', '#b8322a'),
  espagnols: r('#f5efe0') + t('M4 4 44 44M44 4 4 44', '#b5262c', 5) + t('M10 5v8M5 12h8M17 12v8M12 19h8M38 5v8M35 12h8M31 12v8M28 19h8M17 28v8M12 29h8M10 35v8M5 36h8M31 28v8M28 29h8M38 35v8M35 36h8', '#b5262c', 2.6),
  portugais: r('#f7f3e8') + p('M11 9h26v17c0 8-6 12-13 15-7-3-13-7-13-15Z', '#b5262c') + p('M16 14h16v12c0 5-3.5 7.5-8 9.5-4.5-2-8-4.5-8-9.500Z', '#fff') + [[24, 17], [19.5, 23], [24, 23], [28.5, 23], [24, 29]].map(([x, y]) => r('#23469a', x - 1.7, y - 2, 3.4, 4)).join(''),
  russes: h3('#fff', '#2a4d94', '#c0273a'),
  ottomans: r('#b5262c') + c(21, 24, 12, '#fff') + c(25, 24, 9.6, '#b5262c') + etoile(35, 24, 5.5, '#fff'),
  suedois: nord('#2562a4', '#f1c93f'),
  italiens: v3('#2f8a4c', '#fff', '#c0333c'),
  maltais: r('#b5262c') + p('M24 24 18 7l6 4 6-4ZM24 24 41 18l-4 6 4 6ZM24 24l6 17-6-4-6 4ZM24 24 7 30l4-6-4-6Z', '#fff'),
  danois: nord('#c0273a', '#fff'),
  polonais: r('#c0273a') + aigle('#fff', '#e8bd3c') + p('M20 9 19 5l3 2 2-3 2 3 3-2-1 4Z', '#e8bd3c'),
  azteques: r('#2b7a68') + c(24, 24, 18, '#e3b64a') + c(24, 24, 14.5, '#8c3b22') + tour(8, a => `<path d="M${pol(a - 9, 14).join(' ')}L${pol(a, 21).join(' ')}L${pol(a + 9, 14).join(' ')}Z" fill="#e3b64a"/>`) + c(24, 24, 9, '#e3b64a') + c(20.5, 22.5, 1.8, '#4a2115') + c(27.5, 22.5, 1.8, '#4a2115') + p('M20 27h8l-1.5 4h-5Z', '#4a2115'),
  haudenosaunee: r('#4b2f83') + t('M0 26H48', '#fff', 2.4) + [[3, 19], [33, 19]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="14" fill="#4b2f83" stroke="#fff" stroke-width="2.4"/>`).join('') + p('M24 10l4 7h-2l4 7h-3l5 9h-6.500v4h-3v-4H16l5-9h-3l4-7h-2Z', '#fff'),
  lakotas: r('#8f2b26') + etoile(24, 24, 20, '#f1c93f', 8, .62) + etoile(24, 24, 14.5, '#fff', 8, .62) + etoile(24, 24, 9, '#26334f', 8, .62) + c(24, 24, 3, '#f1c93f'),
  incas: r('#a5282b') + tour(12, a => `<path d="M${pol(a - 8, 10).join(' ')}L${pol(a, 20).join(' ')}L${pol(a + 8, 10).join(' ')}Z" fill="#f1c93f"/>`) + c(24, 24, 11, '#f1c93f') + c(20.5, 22, 1.6, '#7a3315') + c(27.5, 22, 1.6, '#7a3315') + t('M20 27.500c2.5 2 5.5 2 8 0', '#7a3315', 1.8),
  chinois: r('#efc23a') + c(35, 13, 5, '#c0273a') + t('M9 14c6-5 13-1 12 5s-8 6-6 11 11 3 14-1 9-3 9 2-5 8-10 8', '#2a5ba8', 5) + c(9, 14, 3.6, '#2a5ba8') + c(8, 13, 1, '#fff'),
  indiens: r('#1f7a4d') + tour(16, a => `<path d="M${pol(a - 6, 11).join(' ')}L${pol(a, 19).join(' ')}L${pol(a + 6, 11).join(' ')}Z" fill="#f1c93f"/>`) + c(24, 24, 12, '#f1c93f') + p('M17 29c0-6 2-9 7-12 5 3 7 6 7 12Z', '#fff', 'stroke="#1f7a4d" stroke-width="1.5"') + r('#1f7a4d', 22.5, 25, 3, 4),
  japonais: r('#f5f0e4') + c(24, 24, 18, '#26221d') + c(24, 24, 15.5, '#f5f0e4') + tour(3, a => `<g transform="rotate(${a + 90} 24 24)">${p('M24 23C16 21 16 13 19 11c2 0 4 0 5 2 1-2 3-2 5-2 3 2 3 10-5 12Z', '#26221d')}${t('M24 22V14M24 19l-3-3M24 19l3-3', '#f5f0e4', 1)}</g>`),
  ethiopiens: h3('#2f8a4c', '#f1c93f', '#c0273a') + `<g fill="none" stroke="#2b2116" stroke-width="2"><path d="M24 14V34M14 24H34"/><circle cx="24" cy="24" r="6"/></g>` + c(24, 13, 2.2, '#2b2116') + c(24, 35, 2.2, '#2b2116') + c(13, 24, 2.2, '#2b2116') + c(35, 24, 2.2, '#2b2116'),
  haoussas: r('#1d6b52') + `<g fill="none" stroke="#f5f0e4" stroke-width="2.6"><rect x="14" y="14" width="20" height="20"/><rect x="14" y="14" width="20" height="20" transform="rotate(45 24 24)"/><circle cx="24" cy="24" r="4.5"/></g>`,
  'etats-unis': Array.from({ length: 7 }, (_, i) => r(i % 2 ? '#fff' : '#b5313a', 0, i * 6.860, 48, 6.9)).join('') + r('#2b3f73', 0, 0, 30, 27.5) + tour(13, a => etoile(...pol(a, 9.5, 15, 14), 2.1, '#fff')),
  mexicains: v3('#24714a', '#fff', '#b5262c') + `<g transform="translate(12 12) scale(.5)">${aigle('#7a4a22', '#e3b64a')}</g>` + t('M17 34c4 3 10 3 14 0', '#24714a', 2),
};
fs.mkdirSync(out, { recursive: true });
for (const [s, d] of Object.entries(D)) fs.writeFileSync(new URL(`civ-${s}.svg`, out), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><clipPath id="m"><circle cx="24" cy="24" r="23"/></clipPath></defs><g clip-path="url(#m)">${d}</g><circle cx="24" cy="24" r="22.5" fill="none" stroke="#c9a85a" stroke-width="1.5"/></svg>\n`);
console.log(Object.keys(D).length, 'médaillons');
