/* Codex AoE III — Age of Empires III: Definitive Edition, dans le même cadre que le Codex AoE IV.
   Routes : #/aoe3, #/aoe3/civs/<style>, #/aoe3/civ/<civ>/<onglet>, #/aoe3/meta, #/aoe3/bo, #/aoe3/bo/<civ>, #/aoe3/bo/<build>,
   #/aoe3/contres/<âge>/<mode>/<civ>/<civ>, #/aoe3/comparer/<a>/<b>, #/aoe3/comparer/civs/<a>/<b>, #/aoe3/bases, #/aoe3/metropole, #/aoe3/histoire/<civ>,
   #/aoe3/db/<type>, #/aoe3/e/<objet>, #/aoe3/sources, #/aoe3/recherche/<texte>.
   Données : data/aoe3/ (base.json et db.json sont générés par tools/build_aoe3.py ; meta.json, bo.json et histoire/ sont écrits à la main).
   Aucune image du jeu, sauf la couverture du hub : les pictogrammes sont dessinés ici, les médaillons par tools/aoe3/drapeaux.mjs.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale (enTag, fr1… viennent de js/aom.js). */
'use strict';
const AO3_NAV = [
  [null, null, [['home', 'aoe3', 'home', 'Accueil'], ['civs', 'aoe3/civs', 'civs', 'Civilisations']]],
  ['Préparer une partie', 'aoe3/outils', [['bo', 'aoe3/bo', 'bo', 'Build orders'], ['contres', 'aoe3/contres', 'vs', 'Tableau des contres'], ['cmpu', 'aoe3/comparer', 'scale', 'Comparer deux unités'], ['cmpc', 'aoe3/comparer/civs', 'civs', 'Comparer deux civs'], ['meta', 'aoe3/meta', 'up', 'Taux de victoire']]],
  ['Apprendre', 'aoe3/apprendre', [['bases', 'aoe3/bases', 'guide', 'Les bases'], ['metropole', 'aoe3/metropole', 'star', 'La métropole'], ['histoire', 'aoe3/histoire', 'scroll', 'Histoire des civs']]],
  ['Encyclopédie', 'aoe3/encyclopedie', [['db', 'aoe3/db', 'db', 'Base de données']]],
  ['À propos', null, [['sources', 'aoe3/sources', 'info', 'Sources et fiabilité']]],
];
const AO3_TABS = [['home', 'aoe3', 'home', 'Accueil'], ['civs', 'aoe3/civs', 'civs', 'Civs'], ['outils', 'aoe3/outils', 'bo', 'Préparer'], ['apprendre', 'aoe3/apprendre', 'guide', 'Apprendre'], ['plus', 'aoe3/plus', 'more', 'Plus']];
const AO3_PILLAR = { home: 'home', civs: 'civs', bo: 'outils', contres: 'outils', cmpu: 'outils', cmpc: 'outils', 'aoe3/outils': 'outils', meta: 'outils', bases: 'apprendre', metropole: 'apprendre', histoire: 'apprendre', 'aoe3/apprendre': 'apprendre' };
const ao3NavKey = (r, a) => r === '' ? 'home' : r === 'comparer' ? (a === 'civs' ? 'cmpc' : 'cmpu') : { civ: 'civs', e: 'db', outils: 'aoe3/outils', apprendre: 'aoe3/apprendre', encyclopedie: 'aoe3/encyclopedie' }[r] || r;
const AO3_LIENS = [{ nom: 'Taux de victoire (AoE Scout)', url: 'https://aoescout.com/age-of-empires-3-de/civilization-stats' }, { nom: 'Decks et guides (Dori’s Companion)', url: 'https://aoe3-companion-app-next.vercel.app/' }, { nom: 'Nouvelles officielles', url: 'https://www.ageofempires.com/games/aoeiiide/' }];
function ao3Parent([r = '', a] = []) {
  if (r === 'civ') return '#/aoe3/civs';
  if (r === 'bo') return a ? '#/aoe3/bo' : '#/aoe3/outils';
  if (r === 'e') return a && Object.hasOwn(O3.o, a) ? '#/aoe3/db/' + O3_T[O3.o[a].k][2] : '#/aoe3/db';
  if (r === 'db') return '#/aoe3/encyclopedie';
  if (r === 'comparer' || r === 'contres' || r === 'meta') return '#/aoe3/outils';
  if (r === 'histoire' && a) return '#/aoe3/histoire';
  if (r === 'bases' || r === 'metropole' || r === 'histoire') return '#/aoe3/apprendre';
  return '#/aoe3';
}

/* ---------- données ---------- */
const O3 = { ok: null, idx: null, civs: {}, o: {}, bo: null, meta: null, hist: {}, guide: {} };
const O3_AGES = { 1: 'Âge des Découvertes', 2: 'Âge du Commerce', 3: 'Âge des Forteresses', 4: 'Âge industriel', 5: 'Âge impérial' };
const O3_T = { u: ['Unité', 'Unités', 'unites'], b: ['Bâtiment', 'Bâtiments', 'batiments'], t: ['Technologie', 'Technologies', 'technos'] };
const O3_RES = [['Nourriture', 'food'], ['Bois', 'wood'], ['Or', 'goldr'], ['Influence', 'stone'], ['Expérience', 'accent']];
const O3_FAM = { nav: 'Navire', art: 'Artillerie', eco: 'Économie', heros: 'Héros', soin: 'Soutien', bet: 'Bétail', arm: 'Armée groupée', ele: 'Éléphant', cavl: 'Cavalerie à distance', cavh: 'Cavalerie lourde', cav: 'Cavalerie', choc: 'Infanterie de choc', infl: 'Infanterie lourde', tir: 'Tir', inf: 'Infanterie' };
const O3_CL = { vil: 'les villageois', art: 'l’artillerie', cav: 'la cavalerie', choc: 'l’infanterie de choc', infl: 'l’infanterie lourde', sie: 'les unités de siège', nav: 'les navires', cavl: 'la cavalerie à distance', chocd: 'l’infanterie de choc à distance', cavh: 'la cavalerie lourde', coy: 'l’infanterie de choc au contact', inf: 'l’infanterie', heros: 'les héros', merc: 'les mercenaires', tir: 'l’infanterie légère', guerre: 'les troupes', bat: 'les bâtiments', mur: 'les murs', gar: 'les gardiens de trésor', gibier: 'le gibier', fleche: 'les chevaliers-flèches', fusil: 'les cavaliers au fusil', ctir: 'les tireurs au contact' };
const O3_RT = { m: 'contact', r: 'tir', s: 'siège' };
/* ce qui se construit à la place des politiciens */
const O3_MERV = ['agra-fort', 'charminar-gate', 'karni-mata', 'taj-mahal', 'tower-of-victory', 'confucian-academy', 'porcelain-tower', 'summer-palace', 'temple-of-heaven', 'white-pagoda', 'golden-pavilion', 'great-buddha', 'the-shogunate', 'torii-gates', 'toshogu-shrine'];
function ao3Load() {
  return O3.ok ||= Promise.all(['base', 'db', 'bo', 'meta'].map(f => getJSON(`data/aoe3/${f}.json`))).then(([base, db, bo, meta]) => {
    Object.assign(O3, { base, civs: base.civs, o: db.o, bo, meta });
    for (const c in O3.civs) O3.civs[c].set = new Set(O3.civs[c].a);
    Object.keys(O3.o).forEach((id, i) => { O3.o[id].i = i; });
  }).catch(e => { O3.ok = null; throw e; });
}
const C3 = c => Object.hasOwn(O3.civs, c) ? O3.civs[c] : null;
const ao3Slugs = () => Object.keys(O3.civs);
const ao3A = (c, id) => O3.civs[c].set.has(id);
const ao3Ids = k => Object.keys(O3.o).filter(id => O3.o[id].k === k).sort((a, b) => O3.o[a].a - O3.o[b].a || O3.o[a].i - O3.o[b].i);
const age3 = (c, id) => !O3_MERV.includes(id) && C3(c)?.ages?.[id] || O3.o[id].a;
const wr3 = c => O3.meta.wr[c];
const cls3 = v => v >= 51 ? 'p' : v > 49 ? 'e' : 'm';
const tag3 = v => `<span class="ev ${cls3(v)}">${fr1(v)} %</span>`;
const rangs3 = () => ao3Slugs().sort((a, b) => wr3(b) - wr3(a));
const ao3Bo = c => O3.bo.bo.filter(b => b.civs.includes(c));
const mesCivs3 = () => store.get('aoe3.civs', []).filter(c => !O3.base || C3(c));

/* ---------- pictogrammes maison ---------- */
const P3 = {
  mousquet: '<path d="M4 20 19 5M19 5l2-2M7 17l3 3M10 14l1.5 1.5"/><path d="M4 20l1-4 3 3z" fill="currentColor"/>',
  pique: '<path d="M5 20 17 7"/><path d="M15 6l6-3-3 6z" fill="currentColor"/><path d="M4 12l7 7"/>',
  epee: '<path d="M6 18 19 5V3h-2L4 16M4 14l6 6M3 21l3-3"/>',
  viseur: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2.500v5M12 16.500v5M2.5 12h5M16.5 12h5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  arc: '<path d="M6 3c10 1 14 7 15 15M6 3 21 18M4 20 15 9M15 9h-4M15 9v4M3 17l4 4"/>',
  grenade: '<circle cx="11" cy="14.5" r="6"/><path d="M14.5 9.500l2-2M16 6l3 3M19 5.500l1-2M20.5 7l2-.5"/>',
  cheval: '<path d="M8 21c0-4 1-6 3-8-2 1-4 2-6 1l-1-2 5-6 1-3 2 2c5 1 8 5 8 11v5z"/><path d="M11 8.500h.01"/>',
  chevaltir: '<path d="M5 21c0-4 1-6 3-8-2 1-3.5 1.5-5 1l-1-2 4.5-5L7.5 4l2 2c4 1 6 4 6 9v6z"/><path d="M14 6h8M18 3v6"/>',
  canon: '<circle cx="8" cy="16" r="4"/><path d="M4 9l14-4 1.5 4.500L10 12.500M8 16h.01M12 17l8 3"/>',
  mortier: '<path d="M8 4l7 3-4 10H5z"/><path d="M3 20h18M14 17c1-5 4-8 8-8"/>',
  navire: '<path d="M3 16h18l-3 5H6zM11 16V3M11 4c4 1 6 4 6 8h-6M9 6c-2 1-4 3-4 6h4"/>',
  pioche: '<path d="M4 9c5-6 11-6 16 0M12 5v16"/>',
  chapeau: '<path d="M2 16c4 3 16 3 20 0-2-1-4-2-5-2 0-5-1-7-3-7l-2 1-2-1c-2 0-3 2-3 7-1 0-3 1-5 2z"/>',
  croix: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  bete: '<path d="M4 11c0-3 2-4 5-4h6l2-3 1 3 3 2-1 3h-2v3l-1 5h-2l-1-5H9l-1 5H6l-1-5z"/>',
  elephant: '<path d="M3 19v-8c0-4 3-6 7-6h4c4 0 6 3 6 6v7c0 2-2 2-2 0M16 11c-3 1-5-1-5-4M3 19h3v-4h5v4h3v-5"/>',
  course: '<circle cx="15" cy="4.5" r="2"/><path d="M4 11l5-3 4 1 2 4 4 1M12 9l-2 5 4 3-1 5M10 14l-2 4-5 1"/>',
  etendard: '<path d="M5 22V3M5 4h14l-3 4 3 4H5"/>',
  maison: '<path d="M3 12 12 4l9 8M6 10v10h12V10M10 20v-6h4v6"/>',
  tour: '<path d="M7 21V9H5V4h3v2h2.500V4h3v2H16V4h3v5h-2v12zM10.5 21v-4h3v4"/>',
  forum: '<path d="M3 21V10l5-3 4-4 4 4 5 3v11zM9 21v-5h6v5M12 3v4M7 13h.01M17 13h.01"/>',
  champ: '<path d="M12 21V8M12 12c-4 0-5-2-5-5 3 0 5 2 5 5ZM12 12c4 0 5-2 5-5-3 0-5 2-5 5ZM12 18c-4 0-5-2-5-5 3 0 5 2 5 5ZM12 18c4 0 5-2 5-5-3 0-5 2-5 5ZM12 8c-2-2-2-4 0-6 2 2 2 4 0 6Z"/>',
  port: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 10h8M4 13c0 5 3 8 8 8s8-3 8-8M4 13l-2 3M4 13l3 2M20 13l2 3M20 13l-3 2"/>',
  marche: '<path d="M3 9l2-5h14l2 5M3 9c0 3 4.5 3 4.5 0 0 3 4.5 3 4.5 0 0 3 4.5 3 4.5 0 0 3 4.5 3 4.5 0M5 12v9h14v-9M9 21v-5h6v5"/>',
  eglise: '<path d="M12 2v5M10 4h4M12 7l-5 5v9h10v-9zM7 14l-4 2v5h4M17 14l4 2v5h-4M10.5 21v-4h3v4"/>',
  usine: '<path d="M3 21V11l6 3v-3l6 3V5h4v16zM7 17h.01M11 17h.01M15 17h.01"/>',
  or: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v5c0 1.7 3 3 7 3s7-1.3 7-3V6M5 11v5c0 1.7 3 3 7 3s7-1.3 7-3v-5"/>',
  mur: '<path d="M3 20V8h3v2h3V8h6v2h3V8h3v12zM3 14h18M9 14v6M15 14v6"/>',
  merveille: '<path d="M12 2l2 3h-4zM5 10c2 0 5-2 7-5 2 3 5 5 7 5M4 10h16M7 10v4M17 10v4M3 16c1-1 2-1 3-2h12c1 1 2 1 3 2M6 16v5M18 16v5M10 21v-4h4v4"/>',
  bois: '<path d="M3 9h13M3 9a3 3 0 0 0 0 6h13M8 12h5M6 15v4h11"/><circle cx="17" cy="12" r="3"/><path d="M18.500 19h.01"/>',
  chariot: '<path d="M3 5c4-2 9-2 12 0l1 9H4zM16 13l6-2"/><circle cx="7" cy="18" r="3"/><circle cx="14" cy="18" r="3"/>',
  ballon: '<path d="M12 2c5 0 7 4 7 7 0 4-4 6-5 9h-4c-1-3-5-5-5-9 0-3 2-7 7-7zM12 2c-3 4-3 11 0 16M12 2c3 4 3 11 0 16M10 18v4h4v-4"/>',
  livre: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
  tente: '<path d="M12 3 3 21h18zM12 3l2-2M12 3l-2-2M12 13l-3 8h6z"/>',
  enclume: '<path d="M3 8h12c0 0 3 0 6-1-1 4-4 5-6 5v2c0 2 2 3 3 3v3H7v-3c1 0 3-1 3-3v-2C6 12 4 11 3 8z"/>',
};
const O3_PIC_U = { grenadier: 'grenade', humbaraci: 'grenade', petard: 'grenade', 'fire-thrower': 'grenade', flamethrower: 'grenade', shinobi: 'grenade', spy: 'epee', muhbir: 'epee', 'urumi-swordsman': 'epee', ram: 'canon', mantlet: 'mur', huaraca: 'grenade' };
const O3_PIC_B = [[/^(town-center|palace|castle|capitol|state-capitol|sejm|community-plaza)$/, 'forum'], [/market|marketplace|trading-post|customs|depot|consulate/, 'marche'], [/dock|port$/, 'port'], [/bank|lombard/, 'or'], [/mill|farm|field$|granary|rice|folwark|orchard|estate|hacienda|cherry/, 'champ'], [/pen$|corral/, 'bete'], [/church|cathedral|basilica|monaster|abbey/, 'eglise'], [/hospital/, 'croix'], [/factory/, 'usine'], [/foundry|fixed-gun/, 'canon'], [/arsenal/, 'enclume'], [/university|academy$/, 'livre'], [/^wall$/, 'mur'], [/stable|caravanserai/, 'cheval'], [/barracks|dojo|war-|nobles|kallanka/, 'etendard'], [/teepee/, 'tente'], [/fort$|tower$|outpost|blockhouse|stronghold|commandery/, 'tour']];
const O3_PIC_T = { market: 'pioche', mill: 'champ', estate: 'champ', 'livestock-pen': 'bete', dock: 'navire', 'trading-post': 'marche', arsenal: 'enclume', church: 'eglise', outpost: 'tour', fort: 'tour', wall: 'mur', 'artillery-foundry': 'canon', factory: 'usine', tavern: 'epee', capitol: 'forum' };
function pic3(id) {
  const x = O3.o[id];
  if (x.k === 't') return O3_PIC_T[x.by] || 'livre';
  if (x.k === 'b') return O3_MERV.includes(id) ? 'merveille' : (O3_PIC_B.find(([r]) => r.test(id)) || [0, 'maison'])[1];
  if (O3_PIC_U[id]) return O3_PIC_U[id];
  const f = x.f, r = x.at?.r;
  if (f.includes('nav')) return 'navire'; if (f.includes('art')) return /mortar|morutaru/.test(id) ? 'mortier' : 'canon';
  if (f.includes('ele')) return 'elephant'; if (f.includes('eco')) return 'pioche'; if (f.includes('heros')) return 'chapeau'; if (f.includes('soin')) return 'croix'; if (f.includes('bet') || /dog/.test(id)) return 'bete'; if (f.includes('arm')) return 'etendard';
  if (f.includes('cavl')) return 'chevaltir'; if (f.includes('cav') || f.includes('cavh')) return 'cheval'; if (f.includes('choc')) return 'course';
  if (/arch|bow|yumi|cetan|chu-ko|arrow/.test(id)) return 'arc';
  if (f.includes('infl')) return r ? 'mousquet' : /samurai|rodelero|doppel|rajput|sword|insurgente|mace|club|jaguar|skull|poruchik|hospitaller/.test(id) ? 'epee' : 'pique';
  return r ? 'viseur' : 'epee';
}
const ico3 = (id, cls = '') => { const x = O3.o[id]; return `<span class="ico i3 i3-${x.k === 'u' ? (x.f[0] || 'inf') : x.k} ${cls}"><svg viewBox="0 0 24 24" aria-hidden="true">${P3[pic3(id)]}</svg></span>`; };
const cico3 = (c, cls = '') => `<img class="flag gd c1 ${cls}" src="img/aoe3/civ-${c}.svg" alt="" loading="lazy">`;
const ville3 = c => `img/aoe3/ville-${c}.svg`;
const art3 = c => c === 'hub' ? 'img/aoe3/entete.webp' : `img/aoe3/art-${c}.webp`;

/* ---------- petits composants ---------- */
const cost3 = (x, t = true) => !x.c || !x.c.some(Boolean) ? '' : `<div class="costs">${O3_RES.map(([n, v], i) => x.c[i] ? `<span title="${n}"><i style="background:var(--${v})"></i>${x.c[i].toLocaleString('fr-FR')}</span>` : '').join('')}${t && x.tt ? `<span class="muted">${icon('clock', 'h-ic')}${fr1(x.tt)} s</span>` : ''}${t && x.pop ? `<span class="muted" title="Population">${x.pop} pop.</span>` : ''}</div>`;
const kind3 = x => (x.k !== 'u' ? O3_T[x.k][0] : x.f.map(f => O3_FAM[f]).slice(0, 2).join(', ') || 'Unité') + (x.q ? ', propre à une ou deux civs' : '');
const dbi3 = (id, sub) => { const x = O3.o[id]; return `<a class="dbi" href="#/aoe3/e/${id}">${ico3(id)}<div><b>${esc(x.n)}</b><span>${sub ?? esc(x.k === 'u' ? kind3(x) : x.d)}</span></div></a>`; };
const byAge3 = (ids, f = dbi3, c = null) => [1, 2, 3, 4, 5].map(a => { const l = ids.filter(id => age3(c, id) === a); return l.length ? `<div class="sec-title" style="margin-top:18px"><h2 style="font-size:16px">${O3_AGES[a]}</h2><span class="muted" style="font-size:13px">${l.length}</span></div><div class="dbgrid">${l.map(id => f(id)).join('')}</div>` : ''; }).join('');
const head3 = (c, k, t, s, ic = '') => `<div class="dbhead" style="background-image:url(${art3(c)})"><div>${ic}<div><div class="k">${k}</div><h1>${t}</h1><span>${s}</span></div></div></div>`;
const cLink3 = c => `<a class="glink" href="#/aoe3/civ/${c}">${cico3(c, 'sm')}${esc(C3(c).nom)}</a>`;
/* textes : [nom|identifiant] devient un lien vers la fiche */
const txt3 = t => esc(t).replace(REFO, (_, n, id) => Object.hasOwn(O3.o, id) ? `<a class="elink" href="#/aoe3/e/${id}">${n}</a>` : n);
const ics3 = t => [...new Set([...t.matchAll(REFO)].map(m => m[2]))].filter(id => O3.o[id]).slice(0, 4).map(id => ico3(id, 'sm')).join('');
function ao3Mine() {
  const f = mesCivs3().filter(C3);
  return f.length ? `<h4>${f.length > 1 ? 'Mes civs' : 'Ma civ'}</h4>${f.map((c, i) => `<a class="mine" href="#/aoe3/civ/${c}">${cico3(c, 'sm')}<b>${esc(C3(c).nom)}</b>${i ? '' : '<small>principale</small>'}</a>`).join('')}` : '';
}

/* ---------- combat ---------- */
const res3 = x => x.c.reduce((s, n) => s + n, 0);
const guerre3 = id => { const x = O3.o[id]; return x.k === 'u' && !!(x.at && (x.at.m || x.at.r)) && !x.inc && !['spy', 'muhbir'].includes(id) && x.f.length > 0 && !x.f.some(f => ['nav', 'art', 'eco', 'heros', 'soin', 'bet', 'arm'].includes(f)) && res3(x) > 0; };
/* règle du jeu : dégâts x tous les multiplicateurs qui visent la cible, puis réduction par sa résistance à ce type */
const coup3 = (a, y) => a.v * Object.entries(a.b || {}).reduce((m, [c, n]) => y.cl.includes(c) ? m * n : m, 1) * (1 - (y.res?.[a.t] || 0) / 100);
/* à distance, on compare le tir et le corps à corps quand la cible vient au contact */
function frappe3(x, y) {
  const l = ['r', ...(x.at.r && y.at.r ? [] : ['m'])].map(k => x.at[k]).filter(Boolean), v = l.length ? l : [x.at.m];
  return v.map(a => ({ a, d: coup3(a, y), s: coup3(a, y) / a.rt })).sort((p, q) => q.s - p.s)[0];
}
const portee3 = x => x.at.r?.r || 0;
/* rapport de force à dépense égale, ou à nombre égal (loi de Lanchester), avec les tirs gratuits pendant l'approche ; > 1 : a gagne */
function duel3(a, b, nombre) {
  const X = O3.o[a], Y = O3.o[b], nx = nombre ? 1 : 1 / res3(X), ny = nombre ? 1 : 1 / res3(Y), fa = frappe3(X, Y), fb = frappe3(Y, X);
  let fx = 1, fy = 1; const ecart = portee3(X) - portee3(Y);
  if (ecart > 0) fy = Math.max(.05, 1 - nx * coup3(X.at.r, Y) / X.at.r.rt * (ecart / Y.sp) / (ny * Y.hp)); else if (ecart < 0) fx = Math.max(.05, 1 - ny * coup3(Y.at.r, X) / Y.at.r.rt * (-ecart / X.sp) / (nx * X.hp));
  const r = Math.sqrt((nx * fx) ** 2 * fa.s * X.hp / ((ny * fy) ** 2 * fb.s * Y.hp)), coups = Math.ceil(Y.hp / fa.d - 1e-9);
  return { r, d: fa.d, coups, t: coups * fa.a.rt, fuit: ecart > 0 && !Y.at.r && X.sp > Y.sp ? 1 : ecart < 0 && !X.at.r && Y.sp > X.sp ? -1 : 0 };
}
const V3 = V2; // mêmes seuils et mêmes couleurs que pour AoE II

/* ---------- accueil ---------- */
const picker3 = () => `<div class="fpick"><div class="fpg">${ao3Slugs().map(c => `<button class="fp" data-aoe3-main="${c}" title="${esc(C3(c).nom)}">${cico3(c, 'fpf')}<span>${esc(C3(c).nom)}</span></button>`).join('')}</div></div>`;
const O3_CATIC = { equi: 'scale', rush: 'helmet', ff: 'castle', eco: 'up' };
function ao3Home() {
  const c = mesCivs3()[0], X = c && C3(c);
  return `${homeHead('aoe3')}
  <div class="hero"><div class="hl"><div class="card">
      <p class="lead">Choisis ta civ, prépare ta métropole et retrouve l’essentiel d’Age of Empires III: Definitive Edition en quelques secondes.</p>
      <div class="home-actions"><a class="btn primary" href="#/aoe3/civs">${icon('civs')}Explorer les civs</a><a class="btn" href="#/aoe3/bo">Choisir un build order</a></div></div>
    <div class="quick hq">
      ${tile('#/aoe3/apprendre', 'guide', 'Apprendre', 'Les bases, la métropole, l’histoire')}
      ${tile('#/aoe3/encyclopedie', 'db', 'Encyclopédie', 'Unités, bâtiments, technos')}
      ${tile('#/aoe3/outils', 'target', 'Préparer une partie', 'Builds, contres et comparateurs')}
      ${tile('#/aoe3/sources', 'info', 'Sources et fiabilité', 'D’où viennent les infos, et ce qui manque')}
    </div></div>
    <div class="card minecard"><div class="mclabel">Ma civ</div>
      ${X ? `<a href="#/aoe3/civ/${c}" class="mchead">${cico3(c, 'lg')}<div><h2 class="display" style="font-size:22px">${esc(X.nom)}</h2><span class="muted">${esc(X.focus)}</span></div></a>
        <p class="muted" style="margin:0 0 12px;font-size:14px">${esc(X.phrase)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn sm" href="#/aoe3/civ/${c}/metropole">Sa métropole</a><a class="btn sm" href="#/aoe3/civ/${c}/histoire">Son histoire</a></div>
        <div class="mclinks"><details class="chg"><summary>Changer de civ principale</summary>${picker3()}</details></div>`
      : `<p style="margin:6px 0 10px;font-size:14px">Épingle ta civ pour la retrouver ici et dans le menu.</p><details class="home-pick"><summary class="btn">Choisir ma civ</summary>${picker3()}</details>`}
    </div></div>
  <div class="sec-title"><h2>En ce moment</h2><a href="#/aoe3/meta">Taux de victoire →</a></div>
  <div class="patchband"><div><span class="pill acc">Mise à jour ${esc(O3.base.maj.nom)}</span><b>Équilibrage du ${fmtDate(O3.base.maj.date)}</b></div><ul><li>Definitive Edition, avec ses 24 civs : les Danois et les Polonais, arrivés en septembre 2026, sont dedans.</li><li>Les nations obtenues par révolution et les maisons royales ne sont pas couvertes.</li></ul></div>
  <div class="metagrid">
    <div class="card ladder"><h3>Elles gagnent le plus <small>1 contre 1, mode Suprématie</small></h3>
      ${rangs3().slice(0, 6).map((s, i) => `<a class="l1" href="#/aoe3/civ/${s}">${cico3(s, 'sm')}<div><b>${i + 1}. ${esc(C3(s).nom)}</b> ${tag3(wr3(s))}<p>${esc(C3(s).focus)}</p></div></a>`).join('')}
      <p class="src">AoE Scout, relevé le ${fmtDate(O3.meta.date)}. <a class="txt" href="#/aoe3/meta">Les 24 civs →</a></p></div>
    <div class="card trend"><h3>Un plan par style <small>tirés de guides publiés</small></h3>
      ${O3.bo.cats.map(([k, n, t]) => { const l = O3.bo.bo.filter(b => b.cat === k); return `<a class="l1" href="#/aoe3/bo/${k}"><span class="mi bat">${icon(O3_CATIC[k])}</span><div><b>${n} <small class="muted">${l.length}</small></b><p>${t}</p></div></a>`; }).join('')}</div>
  </div>`;
}

/* ---------- la ville : une image par civ (tools/aoe3/villes.mjs) et ses sept bâtiments cliquables ----------
   [onglet, position en %, nom du lieu, contenu, pictogramme, repère au-dessus du bâtiment en %] */
const LIEUX3 = [['bo', 9.4, 'Taverne', 'Build orders', 'etendard', 60], ['batiments', 23.4, 'Marché', 'Bâtiments', 'marche', 58], ['unites', 37.2, 'Académie militaire', 'Unités', 'epee', 46], ['apercu', 52.2, 'Palais', 'Aperçu', 'forum', 22], ['histoire', 66.9, 'Cathédrale', 'Histoire', 'livre', 32], ['technos', 79.7, 'Manufacture', 'Technologies', 'usine', 44], ['metropole', 91.8, 'Port', 'Cartes et envois', 'navire', 50]];
const NOMS3 = {
  apercu: { britanniques: 'Parlement', francais: 'Versailles', neerlandais: 'Hôtel de ville', allemands: 'Hôtel de ville', portugais: 'Tour de Belém', russes: 'Saint-Basile', ottomans: 'Topkapi', italiens: 'Saint-Pierre', maltais: 'Fort', danois: 'Château', polonais: 'Château royal', azteques: 'Grand Temple', haudenosaunee: 'Maison longue', lakotas: 'Grand tipi', incas: 'Temple du Soleil', chinois: 'Cité interdite', indiens: 'Taj Mahal', japonais: 'Château', ethiopiens: 'Château', 'etats-unis': 'Capitole', mexicains: 'Cathédrale' },
  histoire: { ottomans: 'Mosquée', azteques: 'Temple', haudenosaunee: 'Arbre de la paix', lakotas: 'Feu du conseil', incas: 'Temple', chinois: 'Pagode', indiens: 'Temple', japonais: 'Sanctuaire', ethiopiens: 'Église', haoussas: 'Mosquée', 'etats-unis': 'Église', mexicains: 'Église' },
  bo: { ottomans: 'Café', azteques: 'Halte', haudenosaunee: 'Halte', lakotas: 'Halte', incas: 'Halte', haoussas: 'Halte', ethiopiens: 'Halte', indiens: 'Caravansérail', chinois: 'Maison de thé', japonais: 'Maison de thé' },
  unites: { azteques: 'Maison des guerriers', haudenosaunee: 'Camp des guerriers', lakotas: 'Camp des guerriers', incas: 'Maison des guerriers' },
  technos: { azteques: 'Atelier', haudenosaunee: 'Atelier', lakotas: 'Atelier', incas: 'Atelier', haoussas: 'Forge' },
  metropole: { haudenosaunee: 'Rive', lakotas: 'Rive' },
};
const vue3 = (c, tab = '') => `<div class="vil3"><div class="vil3-in" style="background-image:url(${ville3(c)})">${LIEUX3.map(([k, x, n, t, ic, y]) => `<a class="lieu3 ${k === tab ? 'on' : ''}" href="#/aoe3/civ/${c}${k === 'apercu' ? '' : '/' + k}" style="left:${x}%;--y:${y}%"><span class="l3i"><svg viewBox="0 0 24 24" aria-hidden="true">${P3[ic]}</svg></span><span class="l3t"><b>${NOMS3[k]?.[c] || n}</b><small>${t}</small></span></a>`).join('')}</div></div>`;
/* sur mobile la ville défile de côté : on la cale sur le bâtiment ouvert */
function centrer3() {
  const v = $('.vil3'); if (!v || v.scrollWidth <= v.clientWidth) return;
  const on = $('.lieu3.on', v); v.scrollLeft = (on ? on.offsetLeft : v.scrollWidth * .522) - v.clientWidth / 2;
}

/* ---------- civilisations ---------- */
const O3_EUR = ['britanniques', 'francais', 'neerlandais', 'allemands', 'espagnols', 'portugais', 'russes', 'ottomans', 'suedois', 'italiens', 'maltais', 'danois', 'polonais'];
const O3_STYLES = [['europe', 'Europe', c => O3_EUR.includes(c)], ['ameriques', 'Amériques', c => ['azteques', 'haudenosaunee', 'lakotas', 'incas', 'etats-unis', 'mexicains'].includes(c)], ['asie', 'Asie', c => ['chinois', 'indiens', 'japonais'].includes(c)], ['afrique', 'Afrique', c => ['ethiopiens', 'haoussas'].includes(c)],
  ['cav', 'Cavalerie', c => /cavalerie|dragons/i.test(C3(c).focus)], ['inf', 'Infanterie', c => /infanterie|janissaires/i.test(C3(c).focus)], ['art', 'Poudre et siège', c => /artillerie|siège|poudre|tireurs|tirailleurs/i.test(C3(c).focus)], ['eco', 'Économie', c => /économie|banques|finance|douane|influence|haciendas|immigration/i.test(C3(c).focus)]];
const cCard3 = c => { const X = C3(c), n = ao3Bo(c).length; return `<a class="gcard" href="#/aoe3/civ/${c}"><div class="gc v3" style="background-image:url(${ville3(c)})"><span class="dot ${cls3(wr3(c))}">${fr1(wr3(c))} %${n ? ` · ${n} plan${n > 1 ? 's' : ''}` : ''}</span>${cico3(c, 'gf1')}</div><div class="gb"><b>${esc(X.nom)}</b><p>${esc(X.focus)}</p></div></a>`; };
function ao3Civs(st) {
  const S = O3_STYLES.find(x => x[0] === st), l = ao3Slugs().filter(c => !S || S[2](c)), liste = store.get('aoe3.vue', 'ville') === 'liste';
  return `<h1 style="font-size:34px">Civilisations</h1><p class="lead">24 civs qui se jouent vraiment différemment : troupes propres, <b>métropole</b> qui envoie des renforts, et façon à elle de changer d’âge. Le pourcentage est le taux de victoire du moment.</p>
  <div class="vue3" role="group" aria-label="Affichage"><button class="${liste ? '' : 'on'}" data-aoe3-vue="ville">Métropoles</button><button class="${liste ? 'on' : ''}" data-aoe3-vue="liste">Liste</button></div>
  <div class="filters"><a class="chip ${S ? '' : 'on'}" href="#/aoe3/civs">Toutes (${ao3Slugs().length})</a>${O3_STYLES.map(([k, n]) => `<a class="chip ${k === st ? 'on' : ''}" href="#/aoe3/civs/${k}">${n}</a>`).join('')}</div>
  ${liste ? `<div class="gallery aomg c1g">${l.map(cCard3).join('')}</div>` : comptoir3(l)}`;
}
/* le comptoir : une métropole à la fois, comme l'écran du jeu, et les médaillons pour passer à une autre */
function comptoir3(l) {
  const v = store.get('aoe3.ville', null), c = l.includes(v) ? v : l.includes(mesCivs3()[0]) ? mesCivs3()[0] : l[0], X = C3(c), i = l.indexOf(c), n = ao3Bo(c).length;
  const va = (d, t) => `<button class="cpt-f ${d < 0 ? 'g' : 'd'}" data-aoe3-ville="${l[(i + d + l.length) % l.length]}" aria-label="${t}">${d < 0 ? '‹' : '›'}</button>`;
  return `<div class="cpt3" data-cpt3="${esc(l.join(' '))}">
    <div class="cpt-v">${vue3(c)}<div class="cpt-n">${cico3(c, 'lg')}<div><h2>${esc(X.nom)}</h2><span>${esc(X.cap[0])}</span></div></div>${l.length > 1 ? va(-1, 'Métropole précédente') + va(1, 'Métropole suivante') : ''}</div>
    <div class="cpt-b"><div><div class="meta"><span class="pill acc">${esc(X.focus)}</span>${tag3(wr3(c))}<span class="muted">${n ? `${n} build order${n > 1 ? 's' : ''}` : 'plan par âge, pas de build relevé'}</span></div><p>${esc(X.phrase)}</p></div>
      <div class="cpt-a"><a class="btn primary" href="#/aoe3/civ/${c}">Entrer dans la métropole</a><a class="btn" href="#/aoe3/civ/${c}/metropole">Voir ses cartes</a></div></div>
    <div class="cpt-s">${l.map(x => `<button class="${x === c ? 'on' : ''}" data-aoe3-ville="${x}" ${x === c ? 'aria-current="true"' : ''}>${cico3(x)}<span>${esc(C3(x).nom)}</span></button>`).join('')}</div></div>`;
}
const C3_TABS = [['apercu', 'Aperçu'], ['histoire', 'Histoire'], ['bo', 'Build orders'], ['metropole', 'Métropole'], ['unites', 'Unités'], ['batiments', 'Bâtiments'], ['technos', 'Technologies']];
async function ao3Civ(c, tab = 'apercu') {
  const X = C3(c); if (!X) return ao3404();
  if (!C3_TABS.some(t => t[0] === tab)) tab = 'apercu';
  const mine = mesCivs3(), bos = ao3Bo(c);
  const head = `<div class="cover">${vue3(c, tab)}</div><div class="civhead">${cico3(c, 'lg')}<div><h1>${esc(X.nom)}</h1>
      <div class="meta">${enTag(X.en, X.nom)}<span class="pill acc">${esc(X.focus)}</span>${tag3(wr3(c))}</div></div>
    <div class="acts">${mine[0] === c ? `<span class="pill">${icon('star')}Ma civ principale</span><button class="btn sm" data-aoe3-pin="${c}">Retirer</button>` : mine.includes(c) ? `<button class="btn sm" data-aoe3-main="${c}">${icon('star')}Mettre en principale</button><button class="btn sm" data-aoe3-pin="${c}">Retirer</button>` : `<button class="btn sm" data-aoe3-pin="${c}">${icon('star')}Ajouter à mes civs</button>`}</div></div>
    <nav class="tabs">${C3_TABS.map(([k, l]) => `<a href="#/aoe3/civ/${c}${k === 'apercu' ? '' : '/' + k}" class="${k === tab ? 'on' : ''}">${l}${k === 'bo' ? ` (${bos.length})` : ''}</a>`).join('')}</nav>`;
  if (tab === 'histoire') return head + await civHistoire3(c);
  if (tab === 'bo') return head + boCiv3(c);
  if (tab === 'metropole') return head + metro3(c);
  const k = { unites: 'u', batiments: 'b', technos: 't' }[tab];
  if (k) {
    const all = ao3Ids(k).filter(id => ao3A(c, id)), dehors = all.filter(id => O3.o[id].env), l = all.filter(id => !O3.o[id].env);
    return head + `<p class="lead" style="margin-top:0">Ce que ${esc(X.nom)} peut ${{ u: 'former', b: 'construire', t: 'rechercher' }[k]}, à l’âge où ça se débloque${k === 't' ? '. Les améliorations de troupes (vétéran, garde…) et les technologies propres à la civ n’y sont pas' : ''}.</p>${byAge3(l, dbi3, c)}
      ${dehors.length ? `<div class="sec-title"><h2>${hic('star')}Seulement par envoi ou par carte</h2></div><div class="dbgrid">${dehors.map(id => dbi3(id)).join('')}</div>` : ''}`;
  }
  const uq = id => { const x = O3.o[id], a = x.at?.r || x.at?.m; return `<a class="card uq2" href="#/aoe3/e/${id}"><div class="mchead">${ico3(id)}<div><b>${esc(x.n)}</b><span class="muted">${x.env ? 'Par envoi' : O3_AGES[age3(c, id)]}</span></div></div><p>${esc(x.d)}</p>${cost3(x, false)}${x.hp ? `<p class="muted fine">${x.hp.toLocaleString('fr-FR')} PV${a ? `, ${fr1(a.v)} de dégâts${x.at.r ? `, portée ${fr1(x.at.r.r)}` : ' au contact'}` : ''}.</p>` : ''}</a>`; };
  return head + `<div class="layout"><div>
    <p class="lead" style="margin-top:0"><b>${esc(X.phrase)}</b></p>
    <div class="sec-title"><h2>${hic('up', 'good')}Ses particularités</h2></div><div class="card"><ul class="list b1">${X.bonus.map(t => `<li class="fb"><span>${txt3(t)}</span>${ics3(t) ? `<span class="sics">${ics3(t)}</span>` : ''}</li>`).join('')}</ul></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Points forts</h3><ul class="list">${X.forces.map(t => `<li class="fb"><span>${txt3(t)}</span></li>`).join('')}</ul></div>
    <div class="card"><h3>Points faibles</h3><ul class="list">${X.faibles.map(t => `<li class="fb bad"><span>${txt3(t)}</span></li>`).join('')}</ul></div></div>
    <div class="sec-title"><h2>${hic('target')}Plan de jeu par âge</h2><a href="#/aoe3/bo/${c}">Ses build orders →</a></div>
    <div class="steps">${X.plan.map((t, i) => `<div class="step plan1"><div class="when"><b>${['Commerce', 'Forteresses', 'Industriel'][i]}</b></div><div class="stx"><span>${txt3(t)}</span></div><span class="sics">${ics3(t)}</span></div>`).join('')}</div>
    <p class="src">Conseils écrits pour ce site à partir des troupes, des cartes et des bonus de la civ. Quand un guide est mentionné, il est cité dans les build orders.</p>
    <div class="sec-title"><h2>${hic('star')}Ce qui la distingue</h2><a href="#/aoe3/civ/${c}/unites">Toutes ses unités →</a></div><div class="grid g2">${X.uniq.map(uq).join('')}</div>
    <div class="sec-title"><h2>${hic('star')}Ses cartes à connaître</h2><a href="#/aoe3/civ/${c}/metropole">Toute la métropole →</a></div>${cartes3(X.cartes.slice(0, 4))}
  </div><aside class="aside">
    <div class="card"><h3>Tu commences avec</h3><p style="margin:0">${esc(X.debut)}.</p></div>
    <div class="card"><h3>En ce moment</h3><p style="margin:0">${tag3(wr3(c))} de victoires, <b>${rangs3().indexOf(c) + 1}<sup>${rangs3().indexOf(c) ? 'e' : 're'}</sup></b> sur 24.</p><p class="muted fine" style="margin:8px 0 0">Sur ${O3.meta.n[c].toLocaleString('fr-FR')} parties relevées.</p></div>
    <div class="card"><h3>Build orders</h3>${bos.length ? bos.map(b => `<a class="elink" href="#/aoe3/bo/${b.id}">${esc(b.nom)}</a>`).join('<br>') : '<p class="muted" style="margin:0">Aucun guide relevé pour cette civ. Suis son plan par âge.</p>'}</div>
    <div class="card"><h3>Ses contres</h3><p style="margin:0 0 10px">Ses troupes contre celles d’une autre civ.</p><a class="btn sm" href="#/aoe3/contres/3/depense/${c}">Voir le tableau</a></div>
    <div class="card"><h3>Dans l’Histoire</h3><p style="margin:0 0 10px">${esc(X.periode)}</p><a class="btn sm" href="#/aoe3/civ/${c}/histoire">Comprendre cette civ</a></div>
    <div class="card"><h3>Comparer</h3><p style="margin:0 0 10px">Troupes et cartes côte à côte avec une autre civ.</p><a class="btn sm" href="#/aoe3/comparer/civs/${c}">Comparer</a></div>
  </aside></div>`;
}

/* ---------- métropole ---------- */
/* pictogramme d'une carte, d'après ce qu'elle livre (on regarde le premier élément) ou ce qu'elle dit */
const PIC_CARTE = [
  [/pistolier|cavalier au fusil|cavaliers au fusil|cavaliers? à carabine/i, 'chevaltir', 'cavl'], [/chariot|travois|pousse-pousse|bâtisseur/i, 'chariot', 'b'], [/caravelle|galion|frégate|monitor|corsaires?$|baleinier|bateau|canoë|pirogue|galère|galéasse|chébec|sloop|brûlot|jonque|fuchuan|radeau|fune|bune|tekk|boutre|flûte|vapeur|cuirassés? ?(de bataille)?$|navire|flotte|\bports?\b/i, 'navire', 'nav'],
  [/mortier|morutaru/i, 'mortier', 'art'], [/canons? |canon(s)?$|fauconneau|couleuvrine|artillerie|bombarde|orgues|gatling|lance-flammes|flèches enflammées|fusées|corbeau|bélier|mantelet/i, 'canon', 'art'], [/éléphant|howdah|mahout/i, 'elephant', 'ele'],
  [/d’or|influence|banque|commerce|douane/i, 'or', 'heros'], [/de bois$|de bois,|scierie/i, 'bois', 'b'], [/nourriture|moulin|ferme|plantation|récolte|champ/i, 'champ', 'eco'], [/mouton|cochon|vache|bison|chien|bétail/i, 'bete', 'bet'], [/colon|villageois|coureurs des bois|travail/i, 'pioche', 'eco'],
  [/hussard|cavali|cavaler|dragon|uhlan|cosaque|lanciers?$|lanciers jats|sipahi|chevaliers? (lifidi|hosp)|ruyter|carabin|cuirassier|delis|keshik|mandchou|steppe|écuyer|sowar|zamburak|chameau|méhariste|gascenya|hakka|salteador|chinaco|tashunke|kanya|pillard|météore|\bcheva(l|ux)\b/i, 'cheval', 'cav'],
  [/mosquée|sanctuaire|temple/i, 'merveille', 't'], [/comptoir|marché/i, 'marche', 'b'], [/tipi/i, 'tente', 'b'], [/éclaireur/i, 'course', 'inf'], [/archer|chass(e|eur)$|chasse |arbal|frondeur|chu ko|huaraca|bolas|cranequinier/i, 'arc', 'tir'], [/chirurgien|prêtre|missionnaire|guérisseur|derviche|église|foi|soigne/i, 'croix', 'soin'], [/espion|muhbir/i, 'viseur', 'heros'], [/ballon/i, 'ballon', 'heros'], [/grenad|humbaraci|pétard/i, 'grenade', 'inf'], [/livres|école|université|académie|recherche/i, 'livre', 't'],
  [/piquier|lancier|chevalier|hallebard|lansquenet|épéiste|samoura|rōnin|ninja|guerrier|rodelero|doppel|massue|rajput|gallowglass|coureurs|chevaliers?-|crâne|hospitalier|highlander|au contact|fléau/i, 'epee', 'choc'], [/fort|muraille|tour|avant-poste|bâtiment|château/i, 'tour', 'b'], [/manufacture|usine|forge|arsenal/i, 'usine', 'b']];
/* une troupe connue de la base garde son pictogramme ; sinon on se fie aux mots */
const sing3 = t => t.toLowerCase().replace(/[sx](?=[\s-]|$)/g, '');
function picCarte3(t) {
  O3.noms ||= new Map(Object.keys(O3.o).filter(id => O3.o[id].k === 'u').map(id => [sing3(O3.o[id].n), id]));
  const id = O3.noms.get(sing3(t)); if (id) return [1, pic3(id), O3.o[id].f[0] || 'inf'];
  return PIC_CARTE.find(([r]) => r.test(t)) || [0, 'mousquet', 'inf'];
}
const imCarte3 = ([, p, k]) => `<span class="ci3 ico i3 i3-${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${P3[p]}</svg></span>`;
const ROM3 = ['', 'I', 'II', 'III', 'IV', 'V'];
const cartes3 = l => `<div class="ca3">${l.map(([a, n, en, t]) => { const i = picCarte3(n); return `<div class="crt3">${imCarte3(i[0] ? i : picCarte3(t))}<i class="ag3" title="${O3_AGES[a]}">${ROM3[a]}</i><div><h3>${esc(n)}</h3>${enTag(en, n)}<p>${esc(t)}</p></div></div>`; }).join('')}</div>`;
/* envoi simple : « 3 hussards » ou « 700 de bois » */
const envoi3 = ([a, t, inf]) => { const m = t.match(/^([\d   ]+)(.*)$/), un = (m ? m[2] : t).split(',')[0].trim(); return `<div class="crt3 mini">${imCarte3(picCarte3(un))}<i class="ag3" title="${O3_AGES[a]}">${ROM3[a]}</i>${inf ? '<i class="inf3" title="Réutilisable">∞</i>' : ''}<div>${m ? `<b>${esc(m[1].trim())}</b> ${esc(m[2])}` : esc(t)}</div></div>`; };
function metro3(c) {
  const X = C3(c), merv = O3_MERV.filter(id => ao3A(c, id)), ages = [2, 3, 4, 5], vers = a => O3_AGES[a].replace('Âge', 'l’âge');
  const qui = ['ethiopiens', 'haoussas'].includes(c) ? ['Alliances', 'Tu t’allies à un peuple voisin, qui t’apporte ses troupes et ses technologies.'] : c === 'etats-unis' ? ['États fédérés', 'Tu fais entrer un État dans l’Union. Chacun donne un envoi et ouvre des cartes.'] : c === 'mexicains' ? ['États fédérés', 'Tu choisis un État du Mexique. Chacun donne un envoi et ouvre des cartes.'] : ['azteques', 'haudenosaunee', 'lakotas', 'incas'].includes(c) ? ['Conseil de la tribu', 'Un membre du conseil t’aide à chaque passage. Le même peut revenir.'] : ['Politiciens', 'Tu choisis un politicien, avec un bonus immédiat.'];
  return `<p class="lead" style="margin-top:0">La métropole envoie des renforts chaque fois que tu gagnes assez d’expérience. Tu choisis 25 cartes avant la partie. <a class="txt" href="#/aoe3/metropole">Comment ça marche →</a></p>
    <div class="sec-title"><h2>${hic('star')}Les cartes à connaître</h2><span class="muted" style="font-size:13px">choix de ce site</span></div>${cartes3(X.cartes)}
    <div class="sec-title"><h2>${hic('up')}Changer d’âge : ${merv.length ? 'merveilles' : qui[0].toLowerCase()}</h2></div>
    ${merv.length ? `<p class="muted" style="margin-top:0">Pas de politicien : tes villageois construisent une merveille, et chacune garde un effet pour toute la partie.</p><div class="dbgrid">${merv.map(id => dbi3(id)).join('')}</div>` : `<p class="muted" style="margin-top:0">${qui[1]}</p>${ages.map((a, i) => { const l = X.pass.filter(p => p[0] === a); return l.length ? `<details class="chg pa3" ${i ? '' : 'open'}><summary><b>Vers ${vers(a)}</b> <span class="muted">${l.length} choix</span></summary><div class="tw"><table>${l.map(([, n, en, t]) => `<tr><td><b>${esc(n)}</b> ${enTag(en, n)}</td><td>${esc(t)}${t ? '.' : '<span class="muted">Effet non repris</span>'}</td></tr>`).join('')}</table></div></details>` : ''; }).join('')}`}
    <div class="sec-title"><h2>${hic('target')}Envois de troupes et de ressources</h2></div><p class="muted" style="margin-top:0">Toutes les cartes simples, celles qui livrent quelque chose sans autre effet. Le signe ∞ veut dire que tu peux la renvoyer autant que tu veux.</p>
    ${ages.map(a => a - 1).map((a, i) => { const l = X.envois.filter(e => e[0] === a); return l.length ? `<details class="chg pa3" ${i ? '' : 'open'}><summary><b>${O3_AGES[a]}</b> <span class="muted">${l.length}</span></summary><div class="en3">${l.map(envoi3).join('')}</div></details>` : ''; }).join('')}
    <p class="src">Fichiers du jeu, version ${esc(O3.base.maj.base)}. Quelques envois de mercenaires sans nom français sûr sont laissés de côté. Certains apparaissent sous deux formes quand la carte change selon la partie.</p>`;
}
function ao3Metropole() {
  const li = (n, t) => `<li><span><b>${n}</b> ${t}</span></li>`;
  return head3('hub', 'Apprendre', 'La métropole', 'Ce qui rend Age of Empires III unique : une ville de l’autre côté de l’océan, qui t’envoie de l’aide.') + `
  <div class="sec-title"><h2>${hic('star')}Le principe</h2></div><div class="card"><ul class="list">
    ${li('L’expérience paie les envois.', 'Tu en gagnes en construisant, en formant des troupes, en combattant, en ramassant des trésors et avec les comptoirs. La jauge pleine donne un envoi.')}
    ${li('Un envoi, une carte.', 'Des colons, du bois, des soldats, ou une amélioration permanente. Il arrive au forum après un petit délai.')}
    ${li('Ton paquet compte 25 cartes.', 'Tu le composes avant la partie. En Definitive Edition, toutes les cartes sont débloquées dès le début, et chaque civ a des paquets tout faits.')}
    ${li('Une carte suit ton âge.', 'Celles du Commerce ne s’envoient qu’à partir du Commerce. Prévois quelques cartes par âge, pas vingt pour la fin.')}
    ${li('La plupart ne servent qu’une fois.', 'Celles marquées ∞ sont réutilisables : utiles en longue partie.')}</ul></div>
  <div class="sec-title"><h2>${hic('check')}Un paquet solide pour commencer</h2></div><div class="card"><ul class="list">
    ${li('Découvertes :', '3 colons. C’est presque toujours le premier envoi.')}
    ${li('Commerce :', '700 de bois, 700 d’or, 600 de bois, deux ou trois envois de troupes, et 4 ou 5 colons si ta civ en a.')}
    ${li('Forteresses :', '1 000 de bois, 1 000 d’or, 2 fauconneaux, tes meilleures troupes, et une ou deux améliorations de l’armée que tu joues.')}
    ${li('Industriel :', 'les manufactures si ta civ en a, et deux ou trois gros envois.')}</ul></div>
  <div class="sec-title"><h2>${hic('target')}Quand envoyer quoi</h2></div><div class="card"><ul class="list">
    ${li('Ressources', 'pour changer d’âge ou poser un bâtiment tout de suite.')}
    ${li('Troupes', 'pour répondre à une attaque : elles arrivent sans passer par la caserne.')}
    ${li('Améliorations', 'quand ton armée est déjà grosse. Avec dix soldats, un bonus de 15 % ne sert à rien.')}</ul></div>
  <div class="sec-title"><h2>La métropole de chaque civ</h2></div><div class="exs">${ao3Slugs().map(c => `<a class="glink" href="#/aoe3/civ/${c}/metropole">${cico3(c, 'sm')}${esc(C3(c).nom)}</a>`).join('')}</div>
  <p class="src">Règles du jeu, conseils rédigés pour ce site.</p>`;
}

/* ---------- build orders ---------- */
const an3 = b => b.date.length === 4;
const pill3 = b => `${an3(b) || (new Date(O3.bo.maj) - new Date(b.date)) / 864e5 > 365 ? '<span class="pill warn">À revérifier</span>' : ''}<span class="pill">${esc(b.niv)}</span>`;
function boBody3(b) {
  const S = O3.bo.sources[b.src]; let age = 0;
  return `${b.att ? `<div class="callout">${esc(b.att)}</div>` : ''}<div class="steps" style="margin-top:10px">${b.e.map((s, i) => { const bar = s.a !== age ? `<div class="agebar">${O3_AGES[age = s.a]}</div>` : ''; const ic = ics3(s.t);
      return `${bar}<div class="step ${s.cle ? 'cle' : ''}"><div class="when"><b>${i + 1}</b></div><div class="stx"><span>${s.q ? `<b>${esc(s.q)}</b> · ` : ''}${txt3(s.t)}</span>${ic ? `<span class="sics">${ic}</span>` : ''}</div></div>`; }).join('')}</div>
    ${b.rep ? `<div class="card" style="margin-top:14px"><h3>Tu es dans les temps si…</h3><ul class="list">${b.rep.map(t => `<li><span>${esc(t)}</span></li>`).join('')}</ul></div>` : ''}
    ${b.contre ? `<div class="callout" style="margin-top:12px"><b>Ce qui l’arrête</b> ${txt3(b.contre)}</div>` : ''}
    <h3 style="margin:16px 0 8px;font-size:15px">Avec quelle civ</h3><div class="exs">${b.civs.map(cLink3).join('')}</div>
    <p class="bosrc">${icon('ext')}D’après ${esc(b.auteur || S.auteur)}, sur <a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(S.site)} ↗</a>, résumé et traduit. ${an3(b) ? `Publié vers ${b.date} : la page ne donne qu’une ancienneté, pas une date.` : `Publié le ${fmtDate(b.date)}.`}</p>`;
}
const boAcc3 = l => `<div class="bolist">${l.map((b, i) => `<details class="boacc" ${i ? '' : 'open'} id="bo-${b.id}"><summary><div class="bs-l">${pill3(b)}</div><h3>${esc(b.nom)}</h3><p>${esc(b.but)}</p><span class="chev">${icon('down')}</span></summary><div class="boin">${boBody3(b)}</div></details>`).join('')}</div>`;
function boCiv3(c) {
  const l = ao3Bo(c), X = C3(c);
  return `${l.length ? `<p class="lead" style="margin-top:0">Les plans publiés pour cette civ.</p>${boAcc3(l)}` : `<div class="card"><h2 style="font-size:18px">Pas de build relevé pour cette civ</h2><p>Je n’ai pas trouvé de guide récent et détaillé pour ${esc(X.nom)}, et j’ai préféré laisser vide plutôt que d’inventer. Voici de quoi partir :</p><ul class="list">${X.plan.map((t, i) => `<li><span><b>${['Commerce', 'Forteresses', 'Industriel'][i]} :</b> ${txt3(t)}</span></li>`).join('')}</ul><p class="muted fine" style="margin:10px 0 0">Plan rédigé pour ce site, sans minutage.</p></div>`}
    <p style="margin-top:16px"><a class="btn" href="#/aoe3/bo">Tous les build orders →</a></p>`;
}
function ao3Meta() {
  const l = rangs3(), lo = 44, hi = 56;
  return head3('hub', 'Préparer une partie', 'Taux de victoire', '1 contre 1, mode Suprématie, tous niveaux') + `
    <p class="lead" style="margin-top:18px">Au-dessus de 51 %, la civ gagne un peu plus que sa part. En dessous de 49 %, elle demande plus de travail. <b>Entre les deux, joue ce qui te plaît.</b></p>
    <div class="card wr2">${l.map((c, i) => `<a href="#/aoe3/civ/${c}" title="${O3.meta.n[c].toLocaleString('fr-FR')} parties"><small>${i + 1}</small>${cico3(c, 'sm')}<b>${esc(C3(c).nom)}</b><span><i class="b-${cls3(wr3(c))}" style="width:${((wr3(c) - lo) / (hi - lo) * 100).toFixed(1)}%"></i></span>${tag3(wr3(c))}</a>`).join('')}</div>
    <p class="src">Source : <a href="${O3.meta.url}" target="_blank" rel="noopener">AoE Scout ↗</a>, ${O3.meta.total.toLocaleString('fr-FR')} parties annoncées pour la version en cours, relevé le ${fmtDate(O3.meta.date)}. La page ne précise pas la période exacte. Les barres partent de ${lo} % pour rendre les écarts visibles. Aucun chiffre civ contre civ n’est publié : je n’en affiche donc pas.</p>`;
}
function ao3BO(x) {
  const B = O3.bo.bo.find(b => b.id === x), K = O3.bo.cats.find(k => k[0] === x);
  if (B) return head3(B.civs[0], 'Build order · ' + O3.bo.cats.find(k => k[0] === B.cat)[1], esc(B.nom), esc(B.but)) + `<div class="bs-l" style="margin:16px 0 12px">${pill3(B)}</div>${boBody3(B)}
    <div class="sec-title"><h2>Dans la même famille</h2></div><div class="hits">${O3.bo.bo.filter(b => b.cat === B.cat && b !== B).map(b => `<a class="hit" href="#/aoe3/bo/${b.id}">${cico3(b.civs[0], 'sm')}<span class="ht"><b>${esc(b.nom)}</b><span>${esc(b.but)}</span></span></a>`).join('')}</div>`;
  if (x && !K) return C3(x) ? head3(x, 'Build orders', esc(C3(x).nom), esc(C3(x).focus)) + `<div style="margin-top:18px">${boCiv3(x)}</div>` : ao3404();
  const cats = K ? [K] : O3.bo.cats, avec = ao3Slugs().filter(c => ao3Bo(c).length);
  return `<h1 style="font-size:34px">Build orders</h1><p class="lead">${O3.bo.bo.length} plans tirés de guides publiés, avec leur auteur et le lien. Ils couvrent ${avec.length} civs sur 24 : pour les autres, je n’ai rien trouvé d’assez détaillé.</p>
    <div class="filters"><a class="chip ${K ? '' : 'on'}" href="#/aoe3/bo">Tous</a>${O3.bo.cats.map(([k, n]) => `<a class="chip ${k === x ? 'on' : ''}" href="#/aoe3/bo/${k}">${n}</a>`).join('')}</div>
    ${cats.map(([k, n, t]) => `<div class="sec-title"><h2>${n}</h2><span class="muted" style="font-size:13px">${t}</span></div><div class="grid g2 bo1">${O3.bo.bo.filter(b => b.cat === k).map(b => `<a class="card" href="#/aoe3/bo/${b.id}"><div class="bs-l">${pill3(b)}</div><h3>${esc(b.nom)}</h3><p>${esc(b.but)}</p><div class="exs">${b.civs.map(c => `<span class="glink">${cico3(c, 'sm')}${esc(C3(c).nom)}</span>`).join('')}</div></a>`).join('')}</div>`).join('')}
    <div class="sec-title"><h2>Par civ</h2></div><div class="exs">${avec.map(c => `<a class="glink" href="#/aoe3/bo/${c}">${cico3(c, 'sm')}${esc(C3(c).nom)} <small class="muted">${ao3Bo(c).length}</small></a>`).join('')}</div>`;
}

/* ---------- contres ---------- */
function ao3Contres(age = '3', mode, ca, cb) {
  const nb = mode === 'nombre', a = [2, 3, 4].includes(+age) ? +age : 3; if (!C3(ca)) ca = ''; if (!C3(cb)) cb = '';
  const u = (x, m = nb) => `#/aoe3/contres/${x}/${m ? 'nombre' : 'depense'}${ca || cb ? '/' + (ca || 'toutes') : ''}${cb ? '/' + cb : ''}`;
  const base = ao3Ids('u').filter(id => guerre3(id) && !O3.o[id].q && !['revolutionary', 'uhlan', 'hospitaller'].includes(id)), liste = c => (c ? ao3Ids('u').filter(id => guerre3(id) && ao3A(c, id) && !O3.o[id].env) : base).filter(id => age3(c, id) <= a);
  const L = liste(ca), K = liste(cb), opt = s => `<option value="toutes">Unités communes</option>${ao3Slugs().map(c => `<option value="${c}" ${c === s ? 'selected' : ''}>${esc(C3(c).nom)}</option>`).join('')}`;
  return `<h1 style="font-size:34px">Tableau des contres</h1><p class="lead">Lis la ligne : que vaut cette unité contre celle de la colonne, <b>${nb ? 'à nombre égal' : 'à dépense égale'}</b> ?</p>
  <div class="picker"><label>En ligne<select data-aoe3ct="a">${opt(ca)}</select></label><span class="vs">contre</span><label>En colonne<select data-aoe3ct="b">${opt(cb)}</select></label></div>
  <div class="filters" style="margin-top:14px" data-aoe3ctx="${a}/${nb ? 'nombre' : 'depense'}">${[2, 3, 4].map(n => `<a class="chip ${n === a ? 'on' : ''}" href="${u(n)}">${O3_AGES[n]}</a>`).join('')}<span class="sep1"></span><a class="chip ${nb ? '' : 'on'}" href="${u(a, false)}">À dépense égale</a><a class="chip ${nb ? 'on' : ''}" href="${u(a, true)}">À nombre égal</a></div>
  <div class="ctmx"><table><tr><th class="cn">Attaquant</th>${K.map(id => `<th><a href="#/aoe3/e/${id}">${ico3(id, 'sm')}<small>${esc(O3.o[id].n)}</small></a></th>`).join('')}</tr>
    ${L.map(x => `<tr><th class="rn"><a href="#/aoe3/e/${x}">${ico3(x, 'sm')}<span>${esc(O3.o[x].n)}</span></a></th>${K.map(y => { if (x === y) return '<td class="na">·</td>'; const d = duel3(x, y, nb), v = V3(d.r); return `<td class="v-${v[0]}" title="${esc(O3.o[x].n)} contre ${esc(O3.o[y].n)} : ${v[2]}${d.fuit > 0 ? ', et peut reculer en tirant' : d.fuit < 0 ? ', mais la cible peut reculer en tirant' : ''}">${v[1]}${d.fuit > 0 ? '<sup>›</sup>' : ''}</td>`; }).join('')}</tr>`).join('')}</table></div>
  <div class="ctleg"><span class="v-pp">++</span>très favorable<span class="v-p">+</span>favorable<span class="v-e">=</span>équilibré<span class="v-m">−</span>défavorable<span class="v-mm">−−</span>très défavorable<span>›</span>tire en reculant, donc souvent mieux que la note</div>
  <div class="callout" style="margin-top:14px">C’est un <b>calcul</b> maison à partir des chiffres de base, pas un résultat de parties : dégâts, multiplicateurs, résistances, vie, coût et tirs pendant l’approche. Il ne compte ni les améliorations (vétéran, garde), ni les cartes, ni les dégâts de zone. L’artillerie, les navires, les héros et les troupes dont les chiffres sont incomplets n’y figurent pas.</div>
  <div class="sec-title"><h2>Hors tableau, mais décisifs</h2></div><div class="meca">
    ${[['falconet', 'Fauconneau', 'Il fait fondre l’infanterie groupée. La cavalerie et la couleuvrine le détruisent.'], ['culverin', 'Couleuvrine', 'L’artillerie qui tue l’artillerie. Presque inutile contre le reste.'], ['mortar', 'Mortier', 'Uniquement contre les bâtiments et les navires.'], ['horse-artillery', 'Artillerie à cheval', 'Plus mobile que le fauconneau, à l’âge industriel.']].map(([i, n, t]) => `<a class="mc" href="#/aoe3/e/${i}">${ico3(i)}<div><b>${n}</b><p>${t}</p></div></a>`).join('')}</div>`;
}

/* ---------- encyclopédie ---------- */
const O3_DB = [['unites', 'u'], ['batiments', 'b'], ['technos', 't']];
function ao3Rows(k, q = '') {
  const nq = searchNorm(q), l = ao3Ids(k).filter(id => { const x = O3.o[id]; return !nq || searchNorm(`${x.n} ${x.en} ${kind3(x)}`).includes(nq); });
  return l.length ? byAge3(l, id => { const n = ao3Slugs().filter(c => ao3A(c, id)); return dbi3(id, `${esc(k === 't' ? O3.o[id].d : kind3({ ...O3.o[id], q: 0 }))}<em class="mgk only">${n.length === 24 ? 'Toutes les civs' : n.length === 1 ? esc(C3(n[0]).nom) : n.length + ' civs sur 24'}</em>`); }) : '<p class="muted">Rien ne correspond.</p>';
}
function ao3DB(type) {
  const [t, k] = O3_DB.find(x => x[0] === type) || O3_DB[0];
  return head3('hub', 'Base de données', 'Tout le contenu du jeu', `données de la mise à jour ${O3.base.maj.nom}`) + `<nav class="tabs" style="margin-top:12px">${O3_DB.map(([s, x]) => `<a href="#/aoe3/db/${s}" class="${s === t ? 'on' : ''}">${O3_T[x][1]} (${ao3Ids(x).length})</a>`).join('')}</nav>
    <div class="dbbar"><input type="search" placeholder="Filtrer : nom français, nom anglais, type…" data-aoe3q="${k}" aria-label="Filtrer"></div><div data-aoe3list>${ao3Rows(k)}</div>`;
}
const bonus3 = a => Object.entries(a.b || {}).filter(([c]) => O3_CL[c]).sort((p, q) => q[1] - p[1]);
const stat3 = x => `<div class="stat">${x.hp ? `<div><b>${x.hp.toLocaleString('fr-FR')}</b>Points de vie</div>` : ''}${['m', 'r', 's'].filter(k => x.res?.[k]).map(k => `<div><b>${x.res[k]} %</b>Résistance, ${O3_RT[k]}</div>`).join('')}${x.sp ? `<div><b>${fr1(x.sp)}</b>Vitesse</div>` : ''}${x.los ? `<div><b>${fr1(x.los)}</b>Vue</div>` : ''}${x.pop != null && x.k === 'u' ? `<div><b>${x.pop}</b>Population</div>` : ''}</div>`;
const O3_ATQ = { r: 'À distance', m: 'Au contact', s: 'Contre les bâtiments' };
const atq3 = x => !x.at ? '' : `<div class="tw" style="margin-top:12px"><table><tr><th>Attaque</th><th>Dégâts</th><th>Cadence</th><th>Portée</th><th>Multiplicateurs</th></tr>${['r', 'm', 's'].filter(k => x.at[k]).map(k => { const a = x.at[k], b = bonus3(a); return `<tr><td><b>${O3_ATQ[k]}</b>${k !== 's' && a.t === 's' ? '<br><small class="muted">dégâts de siège</small>' : ''}</td><td>${fr1(a.v)}${a.z ? `<br><small class="muted">zone de ${fr1(a.z)}</small>` : ''}</td><td>${fr1(a.rt)} s</td><td>${a.r ? fr1(a.r) : '-'}</td><td>${b.length ? b.map(([c, n]) => `<span class="mu3 ${n > 1 ? 'p' : 'm'}">×${fr1(n)} ${O3_CL[c]}</span>`).join(' ') : '<span class="muted">aucun</span>'}</td></tr>`; }).join('')}</table></div>`;
function ao3E(id) {
  const x = Object.hasOwn(O3.o, id || '') ? O3.o[id] : null; if (!x) return ao3404();
  const ont = ao3Slugs().filter(c => ao3A(c, id)), sans = ao3Slugs().filter(c => !ao3A(c, id));
  let body = x.k === 't' ? `<div class="sec-title"><h2>Coût</h2></div>${cost3(x) || '<p class="muted">Gratuit.</p>'}` : x.arm ? `<div class="sec-title"><h2>Coût</h2></div>${cost3(x)}<p class="muted fine">Un groupe formé d’un coup : regarde les fiches de ses troupes pour leurs chiffres.</p>`
    : `<div class="sec-title"><h2>Statistiques de base</h2><span class="muted" style="font-size:13px">sans amélioration ni carte</span></div>${cost3(x)}${stat3(x)}${atq3(x)}${x.inc ? '<p class="muted fine">Les fichiers consultés ne donnent pas toutes ses attaques : pas de duel calculé.</p>' : ''}${bonus3(x.at?.r || {}).length > 1 ? '<p class="muted fine">Quand une cible entre dans plusieurs familles, les multiplicateurs se multiplient entre eux.</p>' : ''}`;
  if (guerre3(id)) {
    const d = ao3Ids('u').filter(y => y !== id && guerre3(y) && !O3.o[y].q && !['revolutionary'].includes(y)).map(y => [y, duel3(id, y)]).sort((p, q) => q[1].r - p[1].r);
    const li = ([y, D]) => { const v = V3(D.r); return dbi3(y, `<em class="mgk v-${v[0]} vt1">${v[1]}</em> ${D.coups} coup${D.coups > 1 ? 's' : ''} pour l’abattre${D.fuit > 0 ? ', tire en reculant' : D.fuit < 0 ? ', la cible peut reculer' : ''}`); };
    const bons = d.filter(p => p[1].r >= 1.25).slice(0, 5), durs = d.filter(p => p[1].r <= .8).slice(-5).reverse();
    body += `<div class="sec-title"><h2>${hic('vs')}À dépense égale, contre les unités communes</h2><a href="#/aoe3/contres/3/depense/${ont[0]}">Tout le tableau →</a></div><div class="grid g2"><div class="card"><h3>Il prend l’avantage sur</h3>${bons.length ? `<div class="uql">${bons.map(li).join('')}</div>` : '<p class="muted" style="margin:0">Personne nettement.</p>'}</div><div class="card"><h3>Il a du mal contre</h3>${durs.length ? `<div class="uql">${durs.map(li).join('')}</div>` : '<p class="muted" style="margin:0">Personne nettement.</p>'}</div></div>
      <p class="src">Calcul maison, sans amélioration ni carte. L’artillerie, les navires et les héros n’y figurent pas.</p><p><a class="btn" href="#/aoe3/comparer/${id}">Comparer avec une autre unité →</a></p>`;
  }
  if (x.k === 'b') { const l = Object.keys(O3.o).filter(y => O3.o[y].by === id).sort((p, q) => (O3.o[p].k < O3.o[q].k) - (O3.o[p].k > O3.o[q].k) || O3.o[p].i - O3.o[q].i); if (l.length) body += `<div class="sec-title"><h2>Ce qu’on y fait surtout</h2></div>${byAge3(l)}`; }
  const lieu = x.by && O3.o[x.by];
  return head3(ont.length < 4 && ont[0] || 'hub', `Encyclopédie · ${O3_T[x.k][0]}`, esc(x.n), `${kind3(x)} · ${x.env ? 'par envoi de la métropole' : 'dès l’' + O3_AGES[x.a].replace('Âge', 'âge')}`, ico3(id, 'lg')) +
    `<div class="layout" style="margin-top:18px"><div><div class="aomline">${enTag(x.en, x.n)}${lieu ? `<span class="muted">${x.k === 't' ? 'Se recherche dans' : 'Se forme dans'} : <a class="elink" href="#/aoe3/e/${x.by}">${esc(lieu.n)}</a></span>` : ''}</div><p class="lead" style="margin-top:8px">${esc(x.d)}</p>${body}</div>
    <aside class="aside">${sans.length ? [['Disponible chez', ont], ['Absent chez', sans]].map(([t, l]) => { const ex = `<div class="exs">${l.map(cLink3).join('')}</div>`; return `<div class="card">${l.length > 12 ? `<details class="chg"><summary><b>${t} ${l.length} civs</b></summary>${ex}</details>` : `<h3>${t} ${l.length > 1 ? l.length + ' civs' : 'une seule civ'}</h3>${ex}`}</div>`; }).join('') : '<div class="card"><h3>Disponible partout</h3><p style="margin:0">Les 24 civs l’ont.</p></div>'}</aside></div>`;
}

/* ---------- comparateurs ---------- */
function ao3Comparer(a, b, c) {
  const tabs = k => `<nav class="tabs"><a href="#/aoe3/comparer" class="${k === 'u' ? 'on' : ''}">Deux unités</a><a href="#/aoe3/comparer/civs" class="${k === 'c' ? 'on' : ''}">Deux civs</a></nav>`;
  if (a === 'civs') return cmpCivs3(b, c, tabs('c'));
  const U = ao3Ids('u').filter(id => O3.o[id].hp); if (!U.includes(a)) a = 'musketeer'; if (!U.includes(b)) b = a === 'hussar' ? 'musketeer' : 'hussar';
  const opt = s => [1, 2, 3, 4, 5].map(g => { const l = U.filter(id => O3.o[id].a === g); return l.length ? `<optgroup label="${O3_AGES[g]}">${l.sort((x, y) => O3.o[x].n.localeCompare(O3.o[y].n, 'fr')).map(id => `<option value="${id}" ${id === s ? 'selected' : ''}>${esc(O3.o[id].n)}</option>`).join('')}</optgroup>` : ''; }).join('');
  const X = O3.o[a], Y = O3.o[b];
  const row = (l, f, dir = 1, s = '') => { const x = f(X), y = f(Y); return `<tr><td>${l}</td>${[[x, y], [y, x]].map(([m, o]) => `<td class="${dir && m !== o && m != null && o != null && (m > o) === (dir > 0) ? 'win' : ''}">${m == null ? '-' : fr1(m) + s}</td>`).join('')}</tr>`; };
  const D = guerre3(a) && guerre3(b) && a !== b && [duel3(a, b), duel3(b, a)], v = D && V3(D[0].r);
  return `<h1 style="font-size:34px">Comparateur</h1>${tabs('u')}
  <div class="picker"><label>Unité 1<select data-aoe3cmp="a">${opt(a)}</select></label><span class="vs">contre</span><label>Unité 2<select data-aoe3cmp="b">${opt(b)}</select></label></div>
  <div class="tw" style="margin-top:16px"><table class="cmpt"><tr><th></th>${[a, b].map(id => `<th><a class="mcell" href="#/aoe3/e/${id}">${ico3(id)}<span><b>${esc(O3.o[id].n)}</b><small>${O3_AGES[O3.o[id].a]}</small></span></a></th>`).join('')}</tr>
    <tr><td>Coût</td><td>${cost3(X, false)}</td><td>${cost3(Y, false)}</td></tr>${row('Formation (s)', u => u.tt, -1)}${row('Population', u => u.pop, -1)}${row('Points de vie', u => u.hp)}${row('Dégâts à distance', u => u.at?.r?.v)}${row('Portée', u => u.at?.r?.r)}${row('Dégâts au contact', u => u.at?.m?.v)}${row('Résistance, contact', u => u.res?.m || 0, 1, ' %')}${row('Résistance, tir', u => u.res?.r || 0, 1, ' %')}${row('Vitesse', u => u.sp || 0)}${row('Vue', u => u.los)}
    ${D ? `<tr><td>Dégâts par coup sur l’autre</td>${D.map(d => `<td>${fr1(+d.d.toFixed(1))}</td>`).join('')}</tr><tr><td>Coups pour l’abattre</td>${D.map((d, i) => `<td class="${d.coups < D[1 - i].coups ? 'win' : ''}">${d.coups}</td>`).join('')}</tr><tr><td>Temps pour l’abattre (s)</td>${D.map((d, i) => `<td class="${d.t < D[1 - i].t ? 'win' : ''}">${fr1(+d.t.toFixed(1))}</td>`).join('')}</tr>` : ''}</table></div>
  ${D ? `<div class="callout" style="margin-top:14px"><b>À dépense égale</b>, c’est <b>${v[2]}</b> pour ${esc(X.n)}${D[0].fuit > 0 ? ', qui peut en plus reculer en tirant' : D[0].fuit < 0 ? ', et l’autre peut reculer en tirant' : ''}.</div>` : ''}
  <p class="muted fine">Valeurs de base, sans amélioration ni carte.${D ? ' Chaque unité est supposée utiliser sa meilleure attaque. Le verdict est un calcul, pas une simulation.' : ' Pas de duel calculé pour ce couple : l’une des deux n’est pas une troupe de ligne, ou ses chiffres sont incomplets.'}</p>`;
}
function cmpCivs3(a, b, tabs) {
  if (!C3(a)) a = mesCivs3()[0] || 'francais'; if (!C3(b)) b = a === 'britanniques' ? 'francais' : 'britanniques';
  const opt = s => ao3Slugs().map(c => `<option value="${c}" ${c === s ? 'selected' : ''}>${esc(C3(c).nom)}</option>`).join('');
  const seul = (c, d, k) => ao3Ids(k).filter(id => ao3A(c, id) && !ao3A(d, id));
  const col = (c, d) => { const Z = C3(c); return `<div class="card">${cLink3(c)}<p style="margin:10px 0"><b>${esc(Z.phrase)}</b></p><p>${tag3(wr3(c))} <span class="muted">de victoires, toutes civs confondues</span></p><h3>Particularités</h3><ul class="list">${Z.bonus.map(p => `<li class="fb"><span>${txt3(p)}</span></li>`).join('')}</ul><h3 style="margin-top:14px">Départ</h3><p style="margin:0">${esc(Z.debut)}.</p>
    ${['u', 'b'].map(k => { const m = seul(c, d, k); return m.length ? `<h3 style="margin-top:14px">${O3_T[k][1]} que l’autre n’a pas <small class="muted">${m.length}</small></h3><div class="uql">${m.map(id => dbi3(id, O3.o[id].env ? 'Par envoi' : O3_AGES[age3(c, id)])).join('')}</div>` : ''; }).join('')}</div>`; };
  return `<h1 style="font-size:34px">Comparateur</h1>${tabs}
  <div class="picker"><label>Civ 1<select data-aoe3cmpc="a">${opt(a)}</select></label><span class="vs">contre</span><label>Civ 2<select data-aoe3cmpc="b">${opt(b)}</select></label></div>
  ${a === b ? '' : `<p style="margin:14px 0 0"><a class="btn" href="#/aoe3/contres/3/depense/${a}/${b}">Leurs troupes face à face →</a></p>`}
  <div class="grid g2" style="margin-top:16px">${col(a, b)}${a === b ? '<div class="card"><p class="muted" style="margin:0">Choisis une deuxième civ.</p></div>' : col(b, a)}</div>`;
}

/* ---------- histoire ---------- */
const histMd3 = c => O3.hist[c] ||= fetch(`data/aoe3/histoire/${c}.md`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(`histoire ${c} : ${r.status}`); return r.text(); }).catch(e => { delete O3.hist[c]; throw e; });
const guide3 = c => O3.guide[c] ||= getJSON(`data/aoe3/histoire/cles/${c}.json`).catch(() => { delete O3.guide[c]; return null; }); // le récit s'affiche quand même
const refMd3 = t => t.replace(REFO, (_, n, id) => Object.hasOwn(O3.o, id) ? `[${n}](#/aoe3/e/${id})` : n);
async function civHistoire3(c) {
  const X = C3(c), [t, g] = await Promise.all([histMd3(c), guide3(c)]);
  const [, sources = ''] = t.match(/^sources: (.*)$/m) || [];
  const rep = `<dl><dt>Période</dt><dd>${esc(X.periode)}</dd><dt>Centre</dt><dd>${esc(X.cap[0])}</dd></dl><p class="src">À lire sur Wikipédia : ${esc(sources).replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g, '<a class="txt" href="$2" target="_blank" rel="noopener">$1</a>')}.</p>`;
  return mdHist(refMd3(t.replace(/^sources: .*\n+/m, '')), g ? sectionsHist(g, a => [`#/aoe3/civ/${a.civ}/histoire`, C3(a.civ).nom]) : {}, rep);
}
function ao3Histoire(c) {
  if (c) return C3(c) ? ao3Civ(c, 'histoire') : ao3404();
  const lo = 1400, hi = 1930, rep = [1500, 1600, 1700, 1800, 1900], pos = y => ((y - lo) / (hi - lo) * 100).toFixed(2) + '%';
  const l = ao3Slugs().sort((a, b) => C3(a).per[0] - C3(b).per[0]);
  return head3('hub', 'Apprendre', 'Histoire des civs', 'Des caravelles portugaises à la fin des empires. Le jeu les fait se battre, l’Histoire pas toujours.') + `
  <div class="sec-title"><h2>Qui a vécu en même temps ?</h2></div><div class="card frise1"><div class="fr1h">${rep.map(y => `<span style="left:${pos(y)}">${y}</span>`).join('')}</div>
    ${l.map(x => { const [a, b] = C3(x).per; return `<a class="fr1" href="#/aoe3/civ/${x}/histoire"><b>${cico3(x, 'sm')}${esc(C3(x).nom)}</b><span class="frb">${rep.map(y => `<u style="left:${pos(y)}"></u>`).join('')}<i style="left:${pos(a)};width:${((b - a) / (hi - lo) * 100).toFixed(2)}%"></i></span><small>${a} à ${b}</small></a>`; }).join('')}</div>
  <p class="src">Dates arrondies, celles de la période que le jeu représente. Chaque page dit d’où elles viennent.</p>
  <div class="gallery aomg c1g" style="margin-top:20px">${l.map(x => `<a class="gcard" href="#/aoe3/civ/${x}/histoire"><div class="gc" style="background-image:url(${art3(x)})">${cico3(x, 'gf1')}</div><div class="gb"><b>${esc(C3(x).nom)}</b><p>${esc(C3(x).periode)}</p></div></a>`).join('')}</div>`;
}

/* ---------- apprendre, outils, sources ---------- */
const mc3 = (id, t, d) => `<a class="mc" href="#/aoe3/e/${id}">${ico3(id)}<div><b>${t}</b><p>${d}</p></div></a>`;
function ao3Bases() {
  return head3('hub', 'Apprendre', 'Les bases', 'Ce qu’il faut comprendre avant sa première partie, surtout si tu viens d’AoE IV.') + `
  <div class="sec-title"><h2>${hic('vs')}Ce qui change par rapport à AoE IV</h2></div><div class="card"><ul class="list">
    <li><span><b>Ta métropole t’envoie des renforts.</b> C’est le cœur du jeu : 25 cartes choisies avant la partie, payées en expérience. <a class="txt" href="#/aoe3/metropole">Tout comprendre →</a></span></li>
    <li><span><b>Pas de dépôt de ressources.</b> Tes colons récoltent sur place, sans faire d’allers-retours. Pose-les, et c’est tout.</span></li>
    <li><span><b>Pas de pierre.</b> Trois ressources : nourriture, bois et or. Les civs africaines ajoutent l’influence.</span></li>
    <li><span><b>La carte rapporte.</b> Trésors gardés à ramasser avec ton héros, comptoirs sur la route commerciale, villages natifs qui te prêtent des guerriers.</span></li>
    <li><span><b>Le héros ne meurt pas vraiment.</b> Il tombe, puis se relève quand des alliés sont proches, ou contre une rançon.</span></li>
    <li><span><b>Les contres sont des multiplicateurs.</b> Un piquier fait plusieurs fois ses dégâts à la cavalerie. Se tromper d’unité coûte très cher.</span></li></ul></div>
  <div class="sec-title"><h2>${hic('target')}Qui bat qui</h2><a href="#/aoe3/contres">Tableau des contres →</a></div><div class="meca">
    ${mc3('musketeer', 'Infanterie lourde, contre la cavalerie', 'Mousquetaires, piquiers, hallebardiers. La base de l’armée. Craint les tirailleurs et les canons.')}${mc3('skirmisher', 'Tirailleurs, contre l’infanterie lourde', 'Ils tirent de loin et font fondre mousquetaires et piquiers. La cavalerie lourde les écrase.')}${mc3('hussar', 'Cavalerie lourde, contre tirailleurs et canons', 'Rapide et solide. Craint piquiers, mousquetaires et dragons.')}
    ${mc3('dragoon', 'Cavalerie à distance, contre la cavalerie lourde', 'Les dragons tirent en reculant. Craignent les tirailleurs.')}${mc3('falconet', 'Artillerie, contre les paquets d’infanterie', 'Puissante, chère et lente. À protéger de la cavalerie et des couleuvrines.')}${mc3('coyote-runner', 'Infanterie de choc, comme une cavalerie à pied', 'Chez les Aztèques et les Incas : mêmes cibles que les hussards, mêmes contres.')}</div>
  <div class="sec-title"><h2>${hic('up')}Passer d’un âge à l’autre</h2></div><div class="tw"><table><tr><th>Vers</th><th>Coût habituel</th><th>Ce que ça ouvre</th></tr>
    <tr><td><b>${O3_AGES[2]}</b></td><td>800 de nourriture</td><td>Casernes, écuries, premières vraies armées</td></tr><tr><td><b>${O3_AGES[3]}</b></td><td>1 200 de nourriture et 1 000 d’or</td><td>Tirailleurs, dragons, fauconneaux, forts</td></tr><tr><td><b>${O3_AGES[4]}</b></td><td>2 000 de nourriture et 1 200 d’or</td><td>Canons lourds, manufactures, améliorations de garde, révolution</td></tr><tr><td><b>${O3_AGES[5]}</b></td><td>4 000 de nourriture et 4 000 d’or</td><td>Le Capitole et les dernières améliorations</td></tr></table></div>
  <p class="muted fine">Les Européens choisissent un politicien, les Asiatiques bâtissent une merveille, les Africains s’allient à un peuple, les États-Unis et le Mexique font entrer un État, les peuples natifs suivent un membre du conseil. Certaines civs ont leurs propres coûts.</p>
  <div class="sec-title"><h2>${hic('bulb')}Les technologies à ne pas rater</h2></div><div class="meca">${mc3('hunting-dogs', 'Chiens de chasse', 'La première, dès que le marché est posé.')}${mc3('steel-traps', 'Pièges en acier', 'La suite, dès l’âge du Commerce.')}${mc3('gang-saw', 'Scie multiple', 'Du bois plus vite, pour pas cher.')}${mc3('placer-mines', 'Mines alluviales', 'De l’or plus vite, avant de changer d’âge.')}${mc3('stagecoach', 'Diligence', 'Si tu tiens deux comptoirs ou plus.')}${mc3('great-coat', 'Grand manteau', 'Des colons plus durs à tuer quand tu te fais raider.')}</div>
  <div class="sec-title"><h2>${hic('check')}Tes premières parties</h2></div><div class="card"><ul class="list"><li><span>Ne laisse jamais le forum sans colon en formation. C’est la règle qui fait le plus progresser.</span></li><li><span>Presque tous les plans commencent pareil : ramasser les caisses, tout le monde à la chasse, envoi de 3 colons, marché, puis changement d’âge vers 14 à 17 colons.</span></li><li><span>Promène ton explorateur dès la première seconde : un trésor de bois ou de nourriture accélère tout.</span></li><li><span>Prends une civ simple : <a class="elink" href="#/aoe3/civ/britanniques">Britanniques</a> pour l’économie, <a class="elink" href="#/aoe3/civ/francais">Français</a> pour une armée complète.</span></li><li><span>Répète un seul plan, par exemple <a class="elink" href="#/aoe3/bo/fr-standard">Standard comptoir et marché</a>.</span></li></ul></div>
  <p class="src">Règles et coûts : données du jeu. Conseils rédigés pour ce site.</p>`;
}
const ao3Apprendre = () => head3('hub', 'Apprendre', 'Apprendre à jouer', 'Les règles propres à Age of Empires III, puis les civs et leur histoire.') + `<div class="quick" style="margin-top:18px">${tile('#/aoe3/bases', 'guide', 'Les bases', 'Âges, contres, technologies clés')}${tile('#/aoe3/metropole', 'star', 'La métropole', 'Cartes, envois, et quoi mettre dans ton paquet')}${tile('#/aoe3/histoire', 'scroll', 'Histoire des civs', 'Du XVe au XXe siècle, avec carte et dates')}${tile('#/aoe3/bo', 'bo', 'Build orders', 'Des plans étape par étape')}${tile('#/aoe3/civs', 'civs', 'Choisir sa civ', 'Les 24, par continent et par style')}</div>`;
const ao3Outils = () => head3('hub', 'Stratégie', 'Préparer une partie', 'Choisis ton plan, vérifie tes contres.') + `<div class="quick" style="margin-top:18px">${tile('#/aoe3/bo', 'bo', 'Build orders', `${O3.bo.bo.length} plans sourcés`)}${tile('#/aoe3/contres', 'vs', 'Tableau des contres', 'Tes troupes contre celles d’en face')}${tile('#/aoe3/comparer', 'scale', 'Comparer deux unités', 'Statistiques et duel')}${tile('#/aoe3/comparer/civs', 'civs', 'Comparer deux civs', 'Troupes et particularités côte à côte')}${tile('#/aoe3/meta', 'up', 'Taux de victoire', 'Les 24 civs en ce moment')}</div>`;
const ao3Encyclo = () => head3('hub', 'Encyclopédie', 'Encyclopédie', 'Le contenu du jeu, tiré de ses fichiers de données.') + `<form class="psearch" data-qsearch style="margin-top:18px"><input name="q" type="search" placeholder="Une unité, une carte, une civ, en français ou en anglais…" aria-label="Rechercher dans l'encyclopédie"><button class="btn primary" type="submit">Chercher</button></form><div class="quick" style="margin-top:18px">${tile('#/aoe3/db/unites', 'helmet', 'Unités', `${ao3Ids('u').length}, avec multiplicateurs et contres`)}${tile('#/aoe3/db/batiments', 'castle', 'Bâtiments', `${ao3Ids('b').length}, et ce qu’on y fait`)}${tile('#/aoe3/db/technos', 'bulb', 'Technologies', `${ao3Ids('t').length}, effet et coût`)}${tile('#/aoe3/civs', 'civs', 'Civilisations', 'Les 24, par continent et par style')}${tile('#/aoe3/histoire', 'scroll', 'Histoire', 'Ce que raconte chaque civ')}</div>`;
const ao3Plus = () => `<h1 style="font-size:30px">Plus</h1>${AO3_NAV.filter(([t]) => t && t !== 'Apprendre').map(([t, hub, items]) => `<div class="sec-title"><h2>${t}</h2>${hub ? `<a href="#/${hub}">Tout voir →</a>` : ''}</div><div class="hits">${items.map(([, h, ic, l]) => `<a class="hit" href="#/${h}"><span class="mi bat">${icon(ic)}</span><span class="ht"><b>${l}</b></span></a>`).join('')}</div>`).join('')}<div class="sec-title"><h2>Hub</h2></div><div class="hits"><a class="hit" href="#/jeux"><span class="mi bat">${icon('more')}</span><span class="ht"><b>Changer de jeu</b></span></a></div>`;
function ao3Sources() {
  const sans = ao3Slugs().filter(c => !ao3Bo(c).length), li = (ev, t, d) => `<tr><td><span class="ev ${ev[0]}">${ev[1]}</span></td><td><b>${t}</b></td><td>${d}</td></tr>`;
  const S = ['p', 'Sourcé'], M = ['e', 'À nuancer'], N = ['m', 'Manquant'];
  return `<h1 style="font-size:34px">Sources et fiabilité</h1><p class="lead">Ce qui est solide, ce qui l’est moins, et ce qui manque.</p>
  <div class="tw"><table><tr><th>État</th><th>Contenu</th><th>D’où ça vient</th></tr>
    ${li(S, 'Coûts, statistiques, cartes et envois', `Fichiers du jeu, version ${O3.base.maj.base}, mis en tableaux par un <a href="https://github.com/ikaros-ch/aoe3-de-skill" target="_blank" rel="noopener">projet libre ↗</a>.`)}
    ${li(M, `Équilibrage ${O3.base.maj.nom}`, `Les changements de statistiques du ${fmtDate(O3.base.maj.date)} que j’ai relevés dans les notes officielles sont reportés à la main. Ceux qui touchent des cartes ne le sont pas tous.`)}
    ${li(M, 'Noms français', 'Traductions de ce site : je n’ai pas eu accès aux textes français du jeu. Le nom anglais officiel est toujours affiché à côté.')}
    ${li(S, 'Taux de victoire', `<a href="${O3.meta.url}" target="_blank" rel="noopener">AoE Scout ↗</a>, 1 contre 1, relevé à la main le ${fmtDate(O3.meta.date)}. Ils ne se mettent pas à jour tout seuls.`)}
    ${li(M, 'Tableau des contres et duels', 'Calcul maison à partir des chiffres de base, sans amélioration ni carte. Bon pour comprendre une tendance, pas pour prédire une bataille.')}
    ${li(M, 'Points forts, points faibles, plan par âge et cartes conseillées', 'Rédigés pour ce site à partir des données. Un joueur expert peut ne pas être d’accord.')}
    ${li(M, 'Build orders', `${O3.bo.bo.length} plans tirés de guides de joueurs, résumés et traduits. Tous ont plus d’un an : l’ordre des étapes reste une bonne base, vérifie les cartes.`)}
    ${li(M, 'Histoire', 'Récits écrits pour ce site. Pour la plupart des civs, les grandes dates ont été recoupées avec Wikipédia, pas chaque détail. Les sujets sensibles, comme la conquête et l’esclavage, sont traités sans détour.')}
    ${li(S, 'Cartes, illustrations, icônes et médaillons', 'Dessinés pour ce site, tracés Natural Earth. Les icônes montrent un type d’unité, pas l’icône du jeu. Les médaillons s’inspirent de drapeaux et d’emblèmes historiques, simplifiés. Les métropoles aussi sont dessinées ici : de vrais monuments, mais une ville imaginée, qui mélange les époques. Seules l’image de l’écran de choix et celle des bandeaux viennent du jeu (© Microsoft).')}
    ${li(N, 'Matchups civ contre civ', 'Aucune source publique fiable trouvée. Le tableau des contres permet de comparer les troupes de deux civs.')}
    ${li(N, 'Améliorations de troupes, révolutions, maisons royales, guerriers natifs', 'Pas encore couverts.')}
    ${li(N, 'Civs sans build', `${sans.map(c => esc(C3(c).nom)).join(', ')}. Leur page donne un plan par âge, sans minutage.`)}
  </table></div>`;
}
const ao3404 = () => `<h1>Page introuvable</h1><p>Cette page n’existe pas dans le Codex AoE III.</p><a class="btn" href="#/aoe3">Retour à l’accueil</a>`;

/* ---------- recherche ---------- */
function ao3Index() {
  return O3.idx ||= ao3Load().then(() => {
    const e = [], mi = ic => `<span class="mi">${icon(ic)}</span>`;
    for (const c of ao3Slugs()) { const X = C3(c); e.push({ k: 'civ', n: X.nom, a: X.en, s: X.focus, u: '#/aoe3/civ/' + c, html: cico3(c, 'sm') });
      e.push({ k: 'page', n: `Histoire : ${X.nom}`, a: 'histoire ' + X.en, s: X.periode, u: `#/aoe3/civ/${c}/histoire`, html: mi('scroll') });
      X.cartes.forEach(([a, n, en, t]) => e.push({ k: 'page', n: `Carte : ${n}`, a: en, s: `${X.nom}. ${t}`, u: `#/aoe3/civ/${c}/metropole`, html: cico3(c, 'sm') })); }
    for (const id in O3.o) { const x = O3.o[id]; e.push({ k: { u: 'unite', b: 'batiment', t: 'techno' }[x.k], n: x.n, a: x.en, s: x.d, u: '#/aoe3/e/' + id, html: ico3(id, 'sm') }); }
    O3.bo.bo.forEach(b => e.push({ k: 'bo', n: b.nom, a: b.civs.map(c => C3(c).nom).join(' '), s: b.but, u: '#/aoe3/bo/' + b.id, html: mi('bo') }));
    AO3_NAV.flatMap(n => n[2]).forEach(([, h, ic, l]) => e.push({ k: 'page', n: l, a: '', s: '', u: '#/' + h, html: mi(ic) }));
    return e.map(x => ({ ...x, _n: searchNorm(x.n), _a: searchNorm(x.a), _s: searchNorm(x.s), _tokens: searchNorm(x.n + ' ' + x.a).split(' ') }));
  }).catch(e => { O3.idx = null; throw e; });
}

/* ---------- routeur ---------- */
async function ao3Route([r = '', a, b, c, d]) {
  await ao3Load();
  $('[data-mine]').innerHTML = ao3Mine();
  const V = { '': ao3Home, civs: ao3Civs, civ: ao3Civ, bo: ao3BO, contres: ao3Contres, comparer: ao3Comparer, bases: ao3Bases, metropole: ao3Metropole, meta: ao3Meta, histoire: ao3Histoire, db: ao3DB, e: ao3E, apprendre: ao3Apprendre, outils: ao3Outils, encyclopedie: ao3Encyclo, plus: ao3Plus, sources: ao3Sources, recherche: viewRecherche };
  return Object.hasOwn(V, r) ? V[r](a, b, c, d) : ao3404();
}
const ao3Titre = ([r, a]) => { const n = r === 'civ' || r === 'histoire' ? C3(a)?.nom : r === 'bo' ? C3(a)?.nom || O3.bo?.bo.find(b => b.id === a)?.nom : r === 'e' && Object.hasOwn(O3.o, a || '') ? O3.o[a].n : ''; return (n ? n + ' · ' : '') + 'Codex AoE III'; };

document.addEventListener('click', e => {
  const t = e.target.closest('[data-aoe3-ville],[data-aoe3-vue]'); if (!t) return;
  if (t.dataset.aoe3Vue) { store.set('aoe3.vue', t.dataset.aoe3Vue); return route(); }
  /* on change de ville sans recharger la page : le défilement et le focus restent en place */
  store.set('aoe3.ville', t.dataset.aoe3Ville);
  const f = t.className, box = t.closest('.cpt3'), sc = $('.cpt-s', box).scrollLeft;
  box.outerHTML = comptoir3(box.dataset.cpt3.split(' '));
  const s = $('.cpt-s'), on = $('.on', s); s.scrollLeft = sc; if (on.offsetLeft < sc || on.offsetLeft + on.offsetWidth > sc + s.clientWidth) s.scrollLeft = on.offsetLeft - s.clientWidth / 2;
  centrer3(); (f.includes('cpt-f') ? $('.' + f.trim().replace(/ /g, '.')) : on)?.focus({ preventScroll: true });
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-aoe3-pin],[data-aoe3-main]'); if (!t) return;
  const f = mesCivs3(), c = t.dataset.aoe3Pin || t.dataset.aoe3Main;
  store.set('aoe3.civs', t.dataset.aoe3Main ? [c, ...f.filter(x => x !== c)].slice(0, 3) : f.includes(c) ? f.filter(x => x !== c) : [...f, c].slice(-3));
  route();
});
document.addEventListener('input', e => { if (e.target.matches('[data-aoe3q]')) $('[data-aoe3list]').innerHTML = ao3Rows(e.target.dataset.aoe3q, e.target.value); });
document.addEventListener('change', e => {
  if (e.target.matches('[data-aoe3cmp]')) location.hash = `#/aoe3/comparer/${$('[data-aoe3cmp="a"]').value}/${$('[data-aoe3cmp="b"]').value}`;
  if (e.target.matches('[data-aoe3cmpc]')) location.hash = `#/aoe3/comparer/civs/${$('[data-aoe3cmpc="a"]').value}/${$('[data-aoe3cmpc="b"]').value}`;
  if (e.target.matches('[data-aoe3ct]')) location.hash = `#/aoe3/contres/${$('[data-aoe3ctx]').dataset.aoe3ctx}/${$('[data-aoe3ct="a"]').value}/${$('[data-aoe3ct="b"]').value}`;
});
