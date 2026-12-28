/* Codex AoE II — Age of Empires II: Definitive Edition, dans le même cadre que le Codex AoE IV.
   Routes : #/aoe2, #/aoe2/civs/<continent>, #/aoe2/civ/<civ>/<onglet>, #/aoe2/meta, #/aoe2/bo, #/aoe2/bo/<civ>, #/aoe2/bo/<build>, #/aoe2/contres/<âge>/<mode>/<unités>,
   #/aoe2/comparer/<a>/<b>, #/aoe2/comparer/civs/<a>/<b>, #/aoe2/bases, #/aoe2/histoire/<civ>, #/aoe2/db/<type>, #/aoe2/e/<objet>,
   #/aoe2/sources, #/aoe2/recherche/<texte>.
   Données : data/aoe2/ (base.json et db.json sont générés par tools/build_aoe2.py ; meta.json, bo.json et histoire/ sont écrits à la main).
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale (enTag, fr1… viennent de js/aom.js). */
'use strict';
const AO2_NAV = [
  [null, null, [['home', 'aoe2', 'home', 'Accueil'], ['civs', 'aoe2/civs', 'civs', 'Civilisations']]],
  ['Préparer une partie', 'aoe2/outils', [['bo', 'aoe2/bo', 'bo', 'Build orders'], ['contres', 'aoe2/contres', 'vs', 'Tableau des contres'], ['cmpu', 'aoe2/comparer', 'scale', 'Comparer deux unités'], ['cmpc', 'aoe2/comparer/civs', 'civs', 'Comparer deux civs'], ['meta', 'aoe2/meta', 'up', 'Taux de victoire']]],
  ['Apprendre', 'aoe2/apprendre', [['bases', 'aoe2/bases', 'guide', 'Les bases'], ['histoire', 'aoe2/histoire', 'scroll', 'Histoire des civs']]],
  ['Encyclopédie', 'aoe2/encyclopedie', [['db', 'aoe2/db', 'db', 'Base de données']]],
  ['À propos', null, [['sources', 'aoe2/sources', 'info', 'Sources et fiabilité']]],
];
const AO2_TABS = [['home', 'aoe2', 'home', 'Accueil'], ['civs', 'aoe2/civs', 'civs', 'Civs'], ['outils', 'aoe2/outils', 'bo', 'Préparer'], ['apprendre', 'aoe2/apprendre', 'guide', 'Apprendre'], ['plus', 'aoe2/plus', 'more', 'Plus']];
const AO2_PILLAR = { home: 'home', civs: 'civs', bo: 'outils', contres: 'outils', cmpu: 'outils', cmpc: 'outils', 'aoe2/outils': 'outils', meta: 'outils', bases: 'apprendre', histoire: 'apprendre', 'aoe2/apprendre': 'apprendre' };
const ao2NavKey = (r, a) => r === '' ? 'home' : r === 'comparer' ? (a === 'civs' ? 'cmpc' : 'cmpu') : { civ: 'civs', e: 'db', outils: 'aoe2/outils', apprendre: 'aoe2/apprendre', encyclopedie: 'aoe2/encyclopedie' }[r] || r;
const AO2_LIENS = [{ nom: 'Arbre techno interactif', url: 'https://aoe2techtree.net/' }, { nom: 'Taux de victoire (AoE2Ladder)', url: 'https://aoe2ladder.com/civilizations' }, { nom: 'Nouvelles officielles', url: 'https://www.ageofempires.com/games/aoeiide/' }];
function ao2Parent([r = '', a, b] = []) {
  if (r === 'civ') return '#/aoe2/civs' + (C2(a) ? '/' + region2(a) : '');
  if (r === 'civs' && a) return '#/aoe2/civs';
  if (r === 'bo') return a ? '#/aoe2/bo' : '#/aoe2/outils';
  if (r === 'e') return a && O2.o[a] ? '#/aoe2/db/' + O2_T[O2.o[a].k][2] : '#/aoe2/db';
  if (r === 'db') return '#/aoe2/encyclopedie';
  if (r === 'comparer' || r === 'contres' || r === 'meta') return '#/aoe2/outils';
  if (r === 'histoire' && a) return '#/aoe2/histoire';
  if (r === 'bases' || r === 'histoire') return '#/aoe2/apprendre';
  return '#/aoe2';
}

/* ---------- données ---------- */
const O2 = { ok: null, idx: null, civs: {}, o: {}, lignes: [], bo: null, meta: null, hist: {}, guide: {} };
const O2_AGES = { 1: 'Âge sombre', 2: 'Âge féodal', 3: 'Âge des châteaux', 4: 'Âge impérial' };
const O2_T = { u: ['Unité', 'Unités', 'unites'], b: ['Bâtiment', 'Bâtiments', 'batiments'], t: ['Technologie', 'Technologies', 'technos'] };
const O2_RES = [['Nourriture', 'food'], ['Bois', 'wood'], ['Or', 'goldr'], ['Pierre', 'stone']];
const O2_FAM = { poudre: 'Poudre à canon', moine: 'Moine', siege: 'Siège', nav: 'Navire', ele: 'Éléphant', cham: 'Chameau', lance: 'Lancier', aigle: 'Infanterie de choc', carc: 'Tir monté', cav: 'Cavalerie', tirail: 'Tirailleur', inf: 'Infanterie', arc: 'Tir' };
const O2_CL = { inf: 'l’infanterie', cav: 'la cavalerie', arc: 'les archers', bat: 'les bâtiments', pierre: 'les tours et châteaux', mur: 'les murs', ele: 'les éléphants', cham: 'les chameaux', carc: 'les archers montés', lance: 'les lanciers', tirail: 'les tirailleurs', siege: 'le siège', bel: 'les béliers', poudre: 'la poudre à canon', moine: 'les moines', aigle: 'l’infanterie de choc', uni: 'les unités uniques', nav: 'les navires', condo: 'les condottières', mam: 'les mamelouks', chateau: 'les châteaux' };
const O2_CIVIL = ['villager', 'petard', 'flaming-camel', 'trade-cart'];
function ao2Load() {
  return O2.ok ||= Promise.all(['base', 'db', 'bo', 'meta'].map(f => getJSON(`data/aoe2/${f}.json`))).then(([base, db, bo, meta]) => {
    Object.assign(O2, { base, civs: base.civs, o: db.o, lignes: db.lignes, bo, meta });
    /* une unité unique ou régionale porte la liste de ses civs, le reste est noté absent civ par civ */
    for (const c in O2.civs) O2.civs[c].non = new Set([...O2.civs[c].non, ...Object.keys(db.o).filter(id => db.o[id].chez && !db.o[id].chez.includes(c))]);
  }).catch(e => { O2.ok = null; throw e; });
}
const C2 = c => Object.hasOwn(O2.civs, c) ? O2.civs[c] : null;
const ao2Slugs = () => Object.keys(O2.civs);
const ao2A = (c, id) => !O2.civs[c].non.has(id);
const ao2Ids = k => Object.keys(O2.o).filter(id => O2.o[id].k === k).sort((a, b) => O2.o[a].a - O2.o[b].a || O2.o[a].i - O2.o[b].i);
const age2 = (c, id) => C2(c)?.ages?.[id] || O2.o[id].a;
const wr2 = c => O2.meta.wr[c];
const cls2 = v => v >= 51 ? 'p' : v > 49 ? 'e' : 'm';
const tag2 = v => `<span class="ev ${cls2(v)}">${fr1(v)} %</span>`;
const rangs2 = () => ao2Slugs().sort((a, b) => wr2(b) - wr2(a));
/* relevé partiel : les duels publiés les plus nets, dans les deux sens */
/* un duel relevé sur les deux pages donne deux chiffres voisins : on garde leur moyenne, la même vue des deux côtés */
const duels2 = c => { const m = new Map(); for (const [a, b, v] of O2.meta.duels) { if (b === c) m.set(a, [...(m.get(a) || []), 100 - v]); else if (a === c) m.set(b, [...(m.get(b) || []), v]); }
  return [...m].map(([k, l]) => [k, +(l.reduce((s, x) => s + x, 0) / l.length).toFixed(1)]).sort((x, y) => y[1] - x[1]); };
const ao2Bo = c => O2.bo.bo.filter(b => b.civs.includes(c));
const mesCivs2 = () => store.get('aoe2.civs', []).filter(c => !O2.base || C2(c));

/* ---------- petits composants ---------- */
function ico2(id, cls = '') {
  const x = O2.o[id], s = cls === 'lg' ? 72 : cls === 'sm' ? 30 : 44;
  return `<span class="ico ${cls}" style="background-image:url(img/aoe2/${O2_T[x.k][2]}.webp);background-size:${16 * s}px auto;background-position:-${x.i % 16 * s}px -${Math.floor(x.i / 16) * s}px"></span>`;
}
const cico2 = (c, cls = '') => `<img class="flag gd c1 ${cls}" src="img/aoe2/civ-${c}.webp" alt="" loading="lazy">`;
const art2 = c => c === 'hub' ? 'img/aoe2/entete.webp' : `img/aoe2/art-${c}.webp`;
const cost2 = (c, t = true) => !c || !c.some(Boolean) ? '' : `<div class="costs">${O2_RES.map(([n, v], i) => c[i] ? `<span title="${n}"><i style="background:var(--${v})"></i>${fr1(c[i])}</span>` : '').join('')}${t && c[4] ? `<span class="muted">${icon('clock', 'h-ic')}${fr1(c[4])} s</span>` : ''}</div>`;
const kind2 = x => (x.k !== 'u' ? O2_T[x.k][0] : x.f.map(f => O2_FAM[f]).slice(0, 2).join(', ') || 'Unité') + (x.q === 'u' ? ', unique' : x.q === 'r' ? ', régionale'.slice(0, x.k === 'b' ? -1 : undefined) : '');
const dbi2 = (id, sub) => { const x = O2.o[id]; return `<a class="dbi" href="#/aoe2/e/${id}">${ico2(id)}<div><b>${esc(x.n)}</b><span>${sub ?? esc(x.k === 't' ? x.d : kind2(x))}</span></div></a>`; };
const byAge2 = (ids, f = dbi2, c = null) => [1, 2, 3, 4].map(a => { const l = ids.filter(id => age2(c, id) === a); return l.length ? `<div class="sec-title" style="margin-top:18px"><h2 style="font-size:16px">${O2_AGES[a]}</h2><span class="muted" style="font-size:13px">${l.length}</span></div><div class="dbgrid">${l.map(id => f(id)).join('')}</div>` : ''; }).join('');
const head2 = (c, k, t, s, ic = '') => `<div class="dbhead" style="background-image:url(${art2(c)})"><div>${ic}<div><div class="k">${k}</div><h1>${t}</h1><span>${s}</span></div></div></div>`;
const cLink2 = c => `<a class="glink" href="#/aoe2/civ/${c}">${cico2(c, 'sm')}${esc(C2(c).nom)}</a>`;
/* textes : [nom|identifiant] devient un lien vers la fiche */
const txt2 = t => esc(t).replace(REFO, (_, n, id) => O2.o[id] ? `<a class="elink" href="#/aoe2/e/${id}">${n}</a>` : n);
const ics2 = t => [...new Set([...t.matchAll(REFO)].map(m => m[2]))].filter(id => O2.o[id]).slice(0, 4).map(id => ico2(id, 'sm')).join('');
const chain2 = l => `<span class="lig1">${l.map(id => `<a href="#/aoe2/e/${id}" title="${esc(O2.o[id].n)}">${ico2(id, 'sm')}</a>`).join('<i>›</i>')}</span>`;
function ao2Mine() {
  const f = mesCivs2().filter(C2);
  return f.length ? `<h4>${f.length > 1 ? 'Mes civs' : 'Ma civ'}</h4>${f.map((c, i) => `<a class="mine" href="#/aoe2/civ/${c}">${cico2(c, 'sm')}<b>${esc(C2(c).nom)}</b>${i ? '' : '<small>principale</small>'}</a>`).join('')}` : '';
}

/* ---------- combat ---------- */
/* règle du jeu : pour chaque type d'attaque que la cible peut recevoir, attaque moins armure (jamais sous 0), et 1 dégât au minimum */
const dmg2 = (u, v) => Math.max(1, Object.entries(u.at || {}).reduce((s, [c, n]) => s + (c in v.ar ? Math.max(0, n - (u.ig === c ? 0 : v.ar[c])) : 0), 0));
const res2 = x => x.c[0] + x.c[1] + x.c[2] + x.c[3];
const guerre2 = id => { const x = O2.o[id]; return x.k === 'u' && x.at && !x.mul && !x.f.some(f => ['nav', 'siege', 'moine'].includes(f)) && !O2_CIVIL.includes(id) && res2(x) > 0; };
/* rapport de force à dépense égale, ou à nombre égal (loi de Lanchester), avec les tirs gratuits pendant l'approche ; > 1 : a gagne */
function duel2(a, b, nombre) {
  const X = O2.o[a], Y = O2.o[b], nx = nombre ? 1 : 1 / res2(X), ny = nombre ? 1 : 1 / res2(Y);
  const dx = dmg2(X, Y) / X.rt, dy = dmg2(Y, X) / Y.rt;
  let fx = 1, fy = 1; const ecart = (X.r || 0) - (Y.r || 0);
  if (ecart > 0) fy = Math.max(.05, 1 - nx * dx * (ecart / Y.sp) / (ny * Y.hp)); else if (ecart < 0) fx = Math.max(.05, 1 - ny * dy * (-ecart / X.sp) / (nx * X.hp));
  const r = Math.sqrt((nx * fx) ** 2 * dx * X.hp / ((ny * fy) ** 2 * dy * Y.hp));
  /* tireur plus rapide qu'une cible de corps à corps : il peut reculer en tirant */
  return { r, fuit: ecart > 0 && !Y.r && X.sp > Y.sp ? 1 : ecart < 0 && !X.r && Y.sp > X.sp ? -1 : 0, coups: Math.ceil(Y.hp / dmg2(X, Y)), t: Math.ceil(Y.hp / dmg2(X, Y)) * X.rt };
}
const V2 = r => r >= 2 ? ['pp', '++', 'très favorable'] : r >= 1.25 ? ['p', '+', 'favorable'] : r > .8 ? ['e', '=', 'équilibré'] : r > .5 ? ['m', '−', 'défavorable'] : ['mm', '−−', 'très défavorable'];

/* ---------- accueil ---------- */
const picker2 = () => `<div class="fpick"><div class="fpg">${ao2Slugs().map(c => `<button class="fp" data-aoe2-main="${c}" title="${esc(C2(c).nom)}">${cico2(c, 'fpf')}<span>${esc(C2(c).nom)}</span></button>`).join('')}</div></div>`;
function ao2Home() {
  const c = mesCivs2()[0], X = c && C2(c);
  return `${homeHead('aoe2')}
  <div class="hero"><div class="hl"><div class="card">
      <p class="lead">Choisis ta civ, prépare ton ouverture et retrouve l’essentiel d’Age of Empires II: Definitive Edition en quelques secondes.</p>
      <div class="home-actions"><a class="btn primary" href="#/aoe2/civs">${icon('civs')}Explorer les civs</a><a class="btn" href="#/aoe2/bo">Choisir un build order</a></div></div>
    <div class="quick hq">
      ${tile('#/aoe2/apprendre', 'guide', 'Apprendre', 'Les bases et l’histoire des civs')}
      ${tile('#/aoe2/encyclopedie', 'db', 'Encyclopédie', 'Unités, bâtiments, technos')}
      ${tile('#/aoe2/outils', 'target', 'Préparer une partie', 'Builds, contres et comparateurs')}
      ${tile('#/aoe2/sources', 'info', 'Sources et fiabilité', 'D’où viennent les infos, et ce qui manque')}
    </div></div>
    <div class="card minecard"><div class="mclabel">Ma civ</div>
      ${X ? `<a href="#/aoe2/civ/${c}" class="mchead">${cico2(c, 'lg')}<div><h2 class="display" style="font-size:22px">${esc(X.nom)}</h2><span class="muted">${esc(X.focus)}</span></div></a>
        <p class="muted" style="margin:0 0 12px;font-size:14px">${esc(X.phrase)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn sm" href="#/aoe2/bo/${c}">Ses build orders</a><a class="btn sm" href="#/aoe2/civ/${c}/histoire">Son histoire</a></div>
        <div class="mclinks"><details class="chg"><summary>Changer de civ principale</summary>${picker2()}</details></div>`
      : `<p style="margin:6px 0 10px;font-size:14px">Épingle ta civ pour la retrouver ici et dans le menu.</p><details class="home-pick"><summary class="btn">Choisir ma civ</summary>${picker2()}</details>`}
    </div></div>
  <div class="sec-title"><h2>En ce moment</h2><a href="#/aoe2/meta">Taux de victoire →</a></div>
  <div class="patchband"><div><span class="pill acc">Mise à jour ${esc(O2.base.maj.nom)}</span><b>Données du ${fmtDate(O2.base.maj.date)}</b></div><ul><li>Definitive Edition, avec ses 56 civs : les Danois, les Saxons, les Varègues, les Mapuche, les Muisca et les Tupi sont dedans.</li><li>Les Achéménides, Athéniens, Spartiates et autres civs du mode Chronicles ne sont pas couvertes.</li></ul></div>
  <div class="metagrid">
    <div class="card ladder"><h3>Elles gagnent le plus <small>1 contre 1, cartes aléatoires</small></h3>
      ${rangs2().slice(0, 6).map((s, i) => `<a class="l1" href="#/aoe2/civ/${s}">${cico2(s, 'sm')}<div><b>${i + 1}. ${esc(C2(s).nom)}</b> ${tag2(wr2(s))}<p>${esc(C2(s).focus)}</p></div></a>`).join('')}
      <p class="src">AoE2Ladder, parties classées depuis le ${fmtDate(O2.meta.depuis)}, relevé le ${fmtDate(O2.meta.date)}. <a class="txt" href="#/aoe2/meta">Les 56 civs →</a></p></div>
    <div class="card trend"><h3>Un plan par style <small>tirés de guides publiés</small></h3>
      ${O2.bo.cats.map(([k, n, t]) => { const l = O2.bo.bo.filter(b => b.cat === k); return `<a class="l1" href="#/aoe2/bo/${k}"><span class="mi bat">${icon({ rush: 'helmet', chateaux: 'castle', eco: 'up', arene: 'target', eau: 'compass' }[k])}</span><div><b>${n} <small class="muted">${l.length}</small></b><p>${t}</p></div></a>`; }).join('')}</div>
  </div>`;
}

/* ---------- le village : une image par civ (tools/aoe2/villages.mjs) et ses sept bâtiments cliquables ----------
   [onglet, position en %, nom du lieu, contenu, milieu du bâtiment en %, étiquette en %] */
const LIEUX2 = [['bo', 10.6, 'Moulin', 'Build orders', 55, 71], ['unites', 25.5, 'Caserne', 'Unités', 38, 49], ['histoire', 37.9, 'Monastère', 'Histoire', 70, 81], ['apercu', 50.8, 'Forum', 'Aperçu', 47, 61], ['matchups', 65.8, 'Château', 'Matchups', 40, 53.5], ['technos', 78.9, 'Université', 'Technologies', 71, 80], ['batiments', 90.8, 'Chantier', 'Bâtiments', 42, 53]];
const vue2 = (c, tab = '') => `<div class="vil3 vil2"><div class="vil3-in" style="background-image:url(img/aoe2/village-${c}.svg)">${LIEUX2.map(([k, x, n, t, y, e]) => `<a class="lieu2 ${k === tab ? 'on' : ''}" href="#/aoe2/civ/${c}${k === 'apercu' ? '' : '/' + k}" ${k === tab ? 'aria-current="page"' : ''} style="left:${x}%;--y:${y}%;--e:${e - y}%"><span><b>${n}</b><small>${t}</small></span></a>`).join('')}</div></div>`;
/* mini-carte en losange, centrée sur la capitale : la carte du monde fait 5 px par degré */
const mini2 = c => { const [n, lon, lat] = C2(c).cap, L = 200, k = L / (64 * 5); return `<figure class="mini2"><div style="background-size:${1800 * k}px ${900 * k}px;background-position:${(L / 2 - (lon + 180) * 5 * k).toFixed(1)}px ${(L / 4 - (90 - lat) * 5 * k).toFixed(1)}px"><i></i></div><figcaption>${esc(n)}</figcaption></figure>`; };

/* ---------- civilisations ---------- */
/* spécialités : servent à proposer des build orders adaptés, plus à filtrer les civs */
const O2_STYLES = [['arc', 'Archers', /^archers/i], ['inf', 'Infanterie', /infanterie/i], ['cav', 'Cavalerie', /cavalerie|chameaux/i], ['ele', 'Éléphants', /éléphants/i], ['siege', 'Siège', /siège/i], ['poudre', 'Poudre', /poudre/i], ['moine', 'Moines', /moines/i], ['def', 'Défense', /défense/i], ['eau', 'Mer', /mer$|mer et/i]];
const cCard2 = c => { const X = C2(c), n = ao2Bo(c).length; return `<a class="gcard" href="#/aoe2/civ/${c}"><div class="gc" style="background-image:url(${art2(c)})"><span class="dot ${cls2(wr2(c))}">${fr1(wr2(c))} %${n ? ` · ${n} plan${n > 1 ? 's' : ''}` : ''}</span>${cico2(c, 'gf1')}</div><div class="gb"><b>${esc(X.nom)}</b><p>${X.per[0]} à ${X.per[1]}</p></div></a>`; };
/* continents, d'après la capitale ; en dernier, la civ dont le village illustre la carte */
const O2_REGIONS = [['europe', 'Europe', (x, y) => x > -30 && y > 35.5 && x < 43 && !(x > 28.99 && y < 41.5), 'francs'], ['afrique', 'Afrique', (x, y) => x > -30 && x < 60 && (x < 25 || y < 20), 'maliens'], ['orient', 'Moyen-Orient', x => x > -30 && x < 60, 'sarrasins'], ['asie', 'Asie', x => x >= 60, 'japonais'], ['ameriques', 'Amériques', x => x < -30, 'mayas']];
const region2 = c => O2_REGIONS.find(r => r[2](C2(c).cap[1], C2(c).cap[2]))[0];
/* d'abord le continent, puis ses civs en dessous ; #/aoe2/civs/toutes : la liste des 56 */
function ao2Civs(st) {
  const R = O2_REGIONS.find(x => x[0] === st), tout = st === 'toutes', l = tout ? ao2Slugs() : R ? ao2Slugs().filter(c => region2(c) === st) : [], liste = tout || store.get('aoe2.vue', 'village') === 'liste';
  const carte = ([k, n, , ex]) => { const cs = ao2Slugs().filter(c => region2(c) === k); return `<a class="reg2 ${k === st ? 'on' : ''}" href="#/aoe2/civs/${k}" ${k === st ? 'aria-current="true"' : ''}><i style="background-image:url(img/aoe2/village-${ex}.svg)"></i><span><b>${n}</b><small>${cs.length} civs</small></span></a>`; };
  return `<h1 style="font-size:34px">Civilisations</h1>${l.length ? '' : `<p class="lead">56 civs, un arbre technologique presque commun. Ce qui change : les bonus, une ou deux <b>unités uniques</b>, deux technologies uniques, et ce qui <b>manque</b> à chacune.</p>
  <div class="sec-title"><h2>Choisis un continent</h2><a href="#/aoe2/civs/toutes">Voir les 56 d’un coup →</a></div>`}
  <nav class="regs2 ${l.length ? 'petit' : ''}" aria-label="Continents">${O2_REGIONS.map(carte).join('')}</nav>
  ${l.length ? `<div class="deroule2"><div class="sec-title"><h2>${tout ? 'Toutes les civs' : R[1]} <small class="muted">${l.length}</small></h2>${tout ? '' : `<div class="vue3" role="group" aria-label="Affichage"><button class="${liste ? '' : 'on'}" data-aoe2-vue="village">Villages</button><button class="${liste ? 'on' : ''}" data-aoe2-vue="liste">Liste</button></div>`}</div>
  ${liste ? `<div class="gallery aomg c1g">${l.map(cCard2).join('')}</div>` : comptoir2(l)}</div>` : ''}`;
}
/* un village à la fois, sous lui un panneau comme l'interface du jeu (blason, unités uniques, mini-carte), puis les blasons pour en changer */
function comptoir2(l) {
  const v = store.get('aoe2.village', null), c = l.includes(v) ? v : l.includes(mesCivs2()[0]) ? mesCivs2()[0] : l.includes('francs') ? 'francs' : l[0], X = C2(c), i = l.indexOf(c), n = ao2Bo(c).length;
  const va = (d, t) => `<button class="cpt-f ${d < 0 ? 'g' : 'd'}" data-aoe2-village="${l[(i + d + l.length) % l.length]}" aria-label="${t}">${d < 0 ? '‹' : '›'}</button>`;
  return `<div class="cpt3 cpt2" data-cpt2="${esc(l.join(' '))}">
    <div class="cpt-v">${vue2(c)}${l.length > 1 ? va(-1, 'Village précédent') + va(1, 'Village suivant') : ''}</div>
    <div class="hud2"><div class="hud-c">${cico2(c, 'lg')}<div><h2>${esc(X.nom)}</h2><span>${X.per[0]} à ${X.per[1]}</span>${tag2(wr2(c))} <small>de victoires</small></div></div>
      <div class="hud-t"><p>${esc(X.phrase)}</p><div class="cpt-a"><a class="btn primary" href="#/aoe2/civ/${c}">Entrer dans le village</a><a class="btn" href="#/aoe2/${n ? `bo/${c}` : `civ/${c}/histoire`}">${n ? `${n} build order${n > 1 ? 's' : ''}` : 'Son histoire'}</a></div></div>
      <div class="hud-u">${X.uniq.slice(0, 3).map(id => `<a href="#/aoe2/e/${id}">${ico2(id)}<span>${esc(O2.o[id].n)}</span></a>`).join('')}</div>
      ${mini2(c)}</div>
    <div class="cpt-s">${l.map(x => `<button class="${x === c ? 'on' : ''}" data-aoe2-village="${x}" ${x === c ? 'aria-current="true"' : ''}>${cico2(x)}<span>${esc(C2(x).nom)}</span></button>`).join('')}</div></div>`;
}
const C2_TABS = [['apercu', 'Aperçu'], ['histoire', 'Histoire'], ['bo', 'Build orders'], ['matchups', 'Matchups'], ['unites', 'Unités'], ['batiments', 'Bâtiments'], ['technos', 'Technologies']];
async function ao2Civ(c, tab = 'apercu') {
  const X = C2(c); if (!X) return ao2404();
  if (!C2_TABS.some(t => t[0] === tab)) tab = 'apercu';
  const mine = mesCivs2(), bos = ao2Bo(c);
  const head = `<div class="cover">${vue2(c, tab)}</div><div class="civhead">${cico2(c, 'lg')}<div><h1>${esc(X.nom)}</h1>
      <div class="meta">${enTag(X.en, X.nom)}<span class="pill acc">Spécialité : ${esc(X.focus[0].toLowerCase() + X.focus.slice(1))}</span>${tag2(wr2(c))}</div></div>
    <div class="acts">${mine[0] === c ? `<span class="pill">${icon('star')}Ma civ principale</span><button class="btn sm" data-aoe2-pin="${c}">Retirer</button>` : mine.includes(c) ? `<button class="btn sm" data-aoe2-main="${c}">${icon('star')}Mettre en principale</button><button class="btn sm" data-aoe2-pin="${c}">Retirer</button>` : `<button class="btn sm" data-aoe2-pin="${c}">${icon('star')}Ajouter à mes civs</button>`}</div></div>
    <nav class="tabs">${C2_TABS.map(([k, l]) => `<a href="#/aoe2/civ/${c}${k === 'apercu' ? '' : '/' + k}" class="${k === tab ? 'on' : ''}">${l}${k === 'bo' ? ` (${bos.length})` : ''}</a>`).join('')}</nav>`;
  if (tab === 'histoire') return head + await civHistoire2(c);
  if (tab === 'bo') return head + boCiv2(c);
  if (tab === 'matchups') return head + matchups2(c);
  const k = { unites: 'u', batiments: 'b', technos: 't' }[tab];
  if (k) {
    const all = ao2Ids(k), non = all.filter(id => !ao2A(c, id) && !O2.o[id].q);
    return head + `<p class="lead" style="margin-top:0">Ce que ${esc(X.nom)} peut ${{ u: 'former', b: 'construire', t: 'rechercher' }[k]}, à l’âge où ça se débloque.</p>${byAge2(all.filter(id => ao2A(c, id)), dbi2, c)}
      <div class="sec-title"><h2>${hic('down', 'bad')}Absent chez cette civ</h2><span class="muted" style="font-size:13px">${non.length}</span></div>${non.length ? `<div class="dbgrid off1">${non.map(id => dbi2(id, O2_AGES[O2.o[id].a])).join('')}</div>` : '<p class="muted">Rien ne manque.</p>'}<p class="muted fine">Les unités uniques et régionales des autres civs ne sont pas comptées.</p>`;
  }
  const touche = ids => ids.length ? `<span class="sics">${ids.slice(0, 6).map(id => `<a href="#/aoe2/e/${id}" title="${esc(O2.o[id].n)}">${ico2(id, 'sm')}</a>`).join('')}</span>` : '';
  /* lignes d'unités : jusqu'où va la civ, unité unique de fin de ligne comprise */
  const lig = O2.lignes.filter(l => { const x = O2.o[l[0]]; return x.k === 'u' && x.q !== 'u' && (!x.q || ao2A(c, l[0])); }).map(l => { const a = l.filter(id => ao2A(c, id)), fin = X.uniq.filter(u => l.includes(O2.o[u].ap)); return [fin.length ? [...a, ...fin] : l, [...a, ...fin]]; });
  const rang = ([l, a]) => `<tr><td>${chain2(l)}</td><td>${a.length ? `<b>${esc(O2.o[a.at(-1)].n)}</b>` : '<span class="muted">absente</span>'}</td><td><span class="ev ${a.length === l.length ? 'p' : a.length ? 'e' : 'm'}">${a.length === l.length ? 'Complète' : a.length ? `${a.length} sur ${l.length}` : 'Non'}</span></td></tr>`;
  const terre = lig.filter(([l]) => !O2.o[l[0]].f.includes('nav')), mer = lig.filter(([l]) => O2.o[l[0]].f.includes('nav'));
  const cles = ['bloodlines', 'husbandry', 'plate-barding-armor', 'thumb-ring', 'bracer', 'ring-archer-armor', 'parthian-tactics', 'squires', 'gambesons', 'plate-mail-armor', 'blast-furnace', 'siege-engineers', 'crop-rotation', 'two-man-saw', 'gold-shaft-mining', 'architecture', 'redemption', 'block-printing'].filter(id => id !== 'parthian-tactics' || ao2A(c, 'cavalry-archer'));
  const nt = cles.filter(id => !ao2A(c, id)), eu = id => O2.lignes.find(l => l[0] === id && O2.o[l[0]].q === 'u')?.[1];
  const uq = id => { const x = O2.o[id], e = eu(id), y = e && O2.o[e]; return `<a class="card uq2" href="#/aoe2/e/${id}"><div class="mchead">${ico2(id)}<div><b>${esc(x.n)}</b><span class="muted">${O2_AGES[age2(c, id)]}</span></div></div><p>${esc(x.d)}</p>${cost2(x.c, false)}${x.k === 'u' ? `<p class="muted fine">${x.hp} PV${x.at ? `, ${(x.at.m || 0) + (x.at.p || 0)} d’attaque` : ''}${x.r ? `, portée ${fr1(x.r)}` : ''}${y ? `. En élite : ${y.hp} PV${y.at ? `, ${(y.at.m || 0) + (y.at.p || 0)} d’attaque` : ''}` : ''}.</p>` : ''}</a>`; };
  const D = duels2(c);
  return head + `<div class="layout"><div>
    <p class="lead" style="margin-top:0"><b>${esc(X.phrase)}</b></p>
    <div class="sec-title"><h2>${hic('up', 'good')}Ses bonus</h2></div><div class="card"><ul class="list b1">${X.plus.map(([t, ids]) => `<li class="fb"><span>${bonusTxt(t)}</span>${touche(ids)}</li>`).join('')}</ul></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Points forts</h3><ul class="list">${X.forces.map(t => `<li class="fb"><span>${txt2(t)}</span></li>`).join('')}</ul></div>
    <div class="card"><h3>Points faibles</h3><ul class="list">${X.faibles.map(t => `<li class="fb bad"><span>${txt2(t)}</span></li>`).join('')}</ul></div></div>
    <div class="sec-title"><h2>${hic('star')}Ce qu’elle est seule à avoir</h2></div><div class="grid g2">${X.uniq.map(uq).join('')}</div>
    <div class="uql" style="margin-top:12px">${X.tech.map(id => dbi2(id, `${esc(O2.o[id].d)}<em class="mgk only">${O2_AGES[age2(c, id)]}</em>`)).join('')}</div>
    ${X.reg.length ? `<p class="muted fine" style="margin-top:10px">Partagé avec quelques civs voisines : ${X.reg.map(id => `<a class="elink" href="#/aoe2/e/${id}">${esc(O2.o[id].n)}</a>`).join(', ')}.</p>` : ''}
    <div class="sec-title"><h2>${hic('target')}Plan de jeu par âge</h2><a href="#/aoe2/bo/${c}">Ses build orders →</a></div>
    <div class="steps">${X.plan.map((t, i) => `<div class="step plan1"><div class="when"><b>${['Féodal', 'Châteaux', 'Impérial'][i]}</b></div><div class="stx"><span>${txt2(t)}</span></div><span class="sics">${ics2(t)}</span></div>`).join('')}</div>
    <p class="src">Conseils écrits pour ce site à partir des bonus et de l’arbre de la civ. Quand un guide est mentionné, il est cité dans les build orders.</p>
    <div class="sec-title"><h2>${hic('helmet')}Jusqu’où vont ses unités</h2></div><div class="tw"><table class="lig1t"><tr><th>Ligne</th><th>Dernier palier</th><th>État</th></tr>${terre.map(rang).join('')}</table></div><details class="chg" style="margin-top:10px"><summary>Et sur l’eau</summary><div class="tw"><table class="lig1t">${mer.map(rang).join('')}</table></div></details>
    <div class="sec-title"><h2>${hic('down', 'bad')}Technologies clés qui lui manquent</h2><a href="#/aoe2/civ/${c}/technos">Toutes →</a></div><div class="dbgrid off1">${nt.map(id => dbi2(id)).join('')}</div>
  </div><aside class="aside">
    <div class="card"><h3>Bonus d’équipe</h3><p style="margin:0">${esc(X.equipe)}.</p><p class="muted fine">Profite aussi à tes alliés.</p></div>
    <div class="card"><h3>En ce moment</h3><p style="margin:0">${tag2(wr2(c))} de victoires, <b>${rangs2().indexOf(c) + 1}<sup>e</sup></b> sur 56.</p>${D.length ? `<p class="muted fine" style="margin:8px 0 0">${D[0][1] > 51 ? `À l’aise contre ${esc(C2(D[0][0]).nom)}. ` : ''}${D.at(-1)[1] < 49 ? `En difficulté contre ${esc(C2(D.at(-1)[0]).nom)}.` : ''}</p>` : ''}<p style="margin:10px 0 0"><a class="btn sm" href="#/aoe2/civ/${c}/matchups">Ses matchups</a></p></div>
    <div class="card"><h3>Build orders</h3>${bos.length ? bos.map(b => `<a class="elink" href="#/aoe2/bo/${b.id}">${esc(b.nom)}</a>`).join('<br>') : '<p class="muted" style="margin:0">Aucun guide propre à cette civ. Les plans généraux restent valables.</p>'}</div>
    <div class="card"><h3>Dans l’Histoire</h3><p style="margin:0 0 10px">${esc(X.periode)}</p><a class="btn sm" href="#/aoe2/civ/${c}/histoire">Comprendre cette civ</a></div>
    <div class="card"><h3>Comparer</h3><p style="margin:0 0 10px">Bonus et arbre côte à côte avec une autre civ.</p><a class="btn sm" href="#/aoe2/comparer/civs/${c}">Comparer</a></div>
  </aside></div>`;
}

/* ---------- build orders ---------- */
const vieux2 = b => (new Date(O2.bo.maj) - new Date(b.maj || b.date)) / 864e5 > 365;
const pill2 = b => `${b.date ? '' : '<span class="pill warn">Guide non daté</span>'}${b.date && vieux2(b) ? '<span class="pill warn">À revérifier</span>' : ''}<span class="pill">${esc(b.niv)}</span>`;
function boBody2(b) {
  const S = O2.bo.sources[b.src]; let age = 0;
  return `${b.att ? `<div class="callout">${esc(b.att)}</div>` : ''}<div class="steps" style="margin-top:10px">${b.e.map((s, i) => { const bar = s.a !== age ? `<div class="agebar">${O2_AGES[age = s.a]}</div>` : ''; const ic = ics2(s.t);
      return `${bar}<div class="step ${s.cle ? 'cle' : ''}"><div class="when"><b>${i + 1}</b></div><div class="stx"><span>${s.q ? `<b>${esc(s.q)}</b> · ` : ''}${txt2(s.t)}</span>${ic ? `<span class="sics">${ic}</span>` : ''}</div></div>`; }).join('')}</div>
    ${b.rep ? `<div class="card" style="margin-top:14px"><h3>Tu es dans les temps si…</h3><ul class="list">${b.rep.map(t => `<li><span>${esc(t)}</span></li>`).join('')}</ul></div>` : ''}
    ${b.contre ? `<div class="callout" style="margin-top:12px"><b>Ce qui l’arrête</b> ${esc(b.contre)}</div>` : ''}
    ${b.civs.length ? `<h3 style="margin:16px 0 8px;font-size:15px">Avec quelles civs</h3><div class="exs">${b.civs.map(cLink2).join('')}</div>${b.propre ? '' : '<p class="muted fine">Le plan marche avec presque toutes les civs. Celles-ci sont le choix de ce site, d’après leurs bonus.</p>'}` : ''}
    <p class="bosrc">${icon('ext')}D’après ${esc(S.auteur)}, sur <a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(S.site)} ↗</a>, résumé et traduit. ${b.date ? `Publié le ${fmtDate(b.date)}${b.maj ? `, mis à jour le ${fmtDate(b.maj)}` : ''}.` : 'La page ne donne pas de date.'}</p>`;
}
const boAcc2 = (l, open = true) => `<div class="bolist">${l.map((b, i) => `<details class="boacc" ${i || !open ? '' : 'open'} id="bo-${b.id}"><summary><div class="bs-l">${pill2(b)}</div><h3>${esc(b.nom)}</h3><p>${esc(b.but)}</p><span class="chev">${icon('down')}</span></summary><div class="boin">${boBody2(b)}</div></details>`).join('')}</div>`;
function boCiv2(c) {
  const l = ao2Bo(c), X = C2(c), gen = O2.bo.bo.filter(b => !l.includes(b) && !b.propre && (b.style || []).some(k => O2_STYLES.find(s => s[0] === k)[2].test(X.focus)) && (b.req || []).every(id => ao2A(c, id)));
  return `${l.length ? `<p class="lead" style="margin-top:0">Les plans publiés pour cette civ, ou que ses bonus favorisent.</p>${boAcc2(l)}` : `<div class="card"><h2 style="font-size:18px">Pas de build propre à cette civ</h2><p style="margin:0">Je n’ai pas relevé de guide publié pour ${esc(X.nom)} en particulier. ${gen.length ? 'Les plans généraux ci-dessous collent à son style.' : 'Pars d’un plan général et du plan par âge de sa fiche.'}</p></div>`}
    ${gen.length ? `<div class="sec-title"><h2>Plans généraux qui vont à son style</h2><span class="muted" style="font-size:13px">rapprochement fait par ce site</span></div>${boAcc2(gen, false)}` : ''}
    <p style="margin-top:16px"><a class="btn" href="#/aoe2/bo">Tous les build orders →</a></p>`;
}
function matchups2(c) {
  const D = duels2(c), g = O2.meta.jeux[c], bar = ([o, v]) => `<a class="l1" href="#/aoe2/comparer/civs/${c}/${o}">${cico2(o, 'sm')}<div><b>${esc(C2(o).nom)}</b> ${tag2(v)}<p>${esc(C2(o).focus)}</p></div></a>`;
  const bon = D.filter(d => d[1] > 50), dur = D.filter(d => d[1] < 50).reverse();
  return `<p class="lead" style="margin-top:0">${esc(C2(c).nom)} : ${tag2(wr2(c))} de victoires au total, en 1 contre 1 classé.</p>
    ${D.length ? `<div class="metagrid"><div class="card ladder"><h3>Joue-la contre</h3>${bon.length ? bon.map(bar).join('') : '<p class="muted">Rien de net dans le relevé.</p>'}</div><div class="card ladder"><h3>Évite-la contre</h3>${dur.length ? dur.map(bar).join('') : '<p class="muted">Rien de net dans le relevé.</p>'}</div></div>` : '<div class="card"><p style="margin:0">Je n’ai pas de duel chiffré pour cette civ : la source limite la lecture automatique, et j’ai préféré laisser vide plutôt que d’inventer.</p></div>'}
    <div class="callout" style="margin-top:14px"><b>Relevé partiel.</b> ${g ? `La page de cette civ sur AoE2Ladder compte ${g.toLocaleString('fr-FR')} parties et affiche ses cinq meilleurs et ses cinq pires duels.` : 'Ces duels viennent des pages des civs adverses.'} Ici, seuls les écarts les plus nets sont repris, pas les 55 adversaires. Relevé le ${fmtDate(O2.meta.date)}.</div>
    <p style="margin-top:14px"><a class="btn" href="#/aoe2/comparer/civs/${c}">Comparer avec une autre civ</a></p>`;
}
function ao2Meta() {
  const l = rangs2(), lo = 46, hi = 56;
  return head2('hub', 'Préparer une partie', 'Taux de victoire', `1 contre 1 classé, cartes aléatoires, depuis le ${fmtDate(O2.meta.depuis)}`) + `
    <p class="lead" style="margin-top:18px">Au-dessus de 51 %, la civ gagne un peu plus que sa part. En dessous de 49 %, elle demande plus de travail. <b>Entre les deux, joue ce qui te plaît.</b></p>
    <div class="card wr2">${l.map((c, i) => `<a href="#/aoe2/civ/${c}"><small>${i + 1}</small>${cico2(c, 'sm')}<b>${esc(C2(c).nom)}</b><span><i class="b-${cls2(wr2(c))}" style="width:${((wr2(c) - lo) / (hi - lo) * 100).toFixed(1)}%"></i></span>${tag2(wr2(c))}</a>`).join('')}</div>
    <p class="src">Source : <a href="${O2.meta.url}" target="_blank" rel="noopener">AoE2Ladder ↗</a>, relevé le ${fmtDate(O2.meta.date)}, tous niveaux confondus. Les barres partent de ${lo} % pour rendre les écarts visibles. Une civ difficile, comme les Gurjaras, gagne plus souvent entre de bonnes mains que ne le dit cette moyenne.</p>`;
}
function ao2BO(x) {
  const B = O2.bo.bo.find(b => b.id === x), K = O2.bo.cats.find(k => k[0] === x);
  if (B) return head2(B.civs[0] || 'hub', 'Build order · ' + O2.bo.cats.find(k => k[0] === B.cat)[1], esc(B.nom), esc(B.but)) + `<div class="bs-l" style="margin:16px 0 12px">${pill2(B)}</div>${boBody2(B)}
    <div class="sec-title"><h2>Dans la même famille</h2></div><div class="hits">${O2.bo.bo.filter(b => b.cat === B.cat && b !== B).map(b => `<a class="hit" href="#/aoe2/bo/${b.id}"><span class="mi bat">${icon('bo')}</span><span class="ht"><b>${esc(b.nom)}</b><small>${esc(b.but)}</small></span></a>`).join('')}</div>`;
  if (x && C2(x)) return head2(x, 'Build orders', esc(C2(x).nom), esc(C2(x).focus), cico2(x, 'lg')) + `<div style="height:16px"></div>` + boCiv2(x) + `<p style="margin-top:18px"><a class="btn" href="#/aoe2/civ/${x}">Fiche complète →</a></p>`;
  if (x && !K) return ao2404();
  const cats = K ? [K] : O2.bo.cats;
  return `<h1 style="font-size:34px">Build orders</h1><p class="lead">${O2.bo.bo.length} plans tirés de guides publiés, avec le lien et des repères de temps quand le guide en donne. Les nombres de villageois sont ceux du guide.</p>
    <div class="filters"><a class="chip ${K ? '' : 'on'}" href="#/aoe2/bo">Tous</a>${O2.bo.cats.map(([k, n]) => `<a class="chip ${k === x ? 'on' : ''}" href="#/aoe2/bo/${k}">${n}</a>`).join('')}</div>
    ${cats.map(([k, n, t]) => `<div class="sec-title"><h2>${n}</h2><span class="muted" style="font-size:13px">${t}</span></div><div class="grid g2 bo1">${O2.bo.bo.filter(b => b.cat === k).map(b => `<a class="card" href="#/aoe2/bo/${b.id}"><div class="bs-l">${pill2(b)}</div><h3>${esc(b.nom)}</h3><p>${esc(b.but)}</p><div class="exs">${b.civs.length ? b.civs.slice(0, 8).map(c => `<span title="${esc(C2(c).nom)}">${cico2(c, 'sm')}</span>`).join('') : '<span class="muted" style="font-size:13px">Général</span>'}</div></a>`).join('')}</div>`).join('')}
    <div class="sec-title"><h2>Par civ</h2></div><div class="exs">${ao2Slugs().filter(c => ao2Bo(c).length).map(c => `<a class="glink" href="#/aoe2/bo/${c}">${cico2(c, 'sm')}${esc(C2(c).nom)} <small class="muted">${ao2Bo(c).length || 'aucun'}</small></a>`).join('')}</div>`;
}

/* ---------- contres ---------- */
function ao2Contres(age = '3', mode, tout) {
  const nb = mode === 'nombre', reg = tout === 'toutes', a = [2, 3, 4].includes(+age) ? +age : 3, u = (x, m = nb, t = reg) => `#/aoe2/contres/${x}/${m ? 'nombre' : 'depense'}${t ? '/toutes' : ''}`, last = id => !O2.lignes.some(l => l.includes(id) && l.slice(l.indexOf(id) + 1).some(n => O2.o[n].a <= a));
  const U = ao2Ids('u').filter(id => guerre2(id) && (reg ? O2.o[id].q !== 'u' : !O2.o[id].q) && O2.o[id].a <= a && last(id)).sort((x, y) => O2.o[x].i - O2.o[y].i);
  return `<h1 style="font-size:34px">Tableau des contres</h1><p class="lead">Lis la ligne : que vaut cette unité contre celle de la colonne, <b>${nb ? 'à nombre égal' : 'à dépense égale'}</b> ?</p>
  <div class="filters">${[2, 3, 4].map(n => `<a class="chip ${n === a ? 'on' : ''}" href="${u(n)}">${O2_AGES[n]}</a>`).join('')}<span class="sep1"></span><a class="chip ${nb ? '' : 'on'}" href="${u(a, false)}">À dépense égale</a><a class="chip ${nb ? 'on' : ''}" href="${u(a, true)}">À nombre égal</a><span class="sep1"></span><a class="chip ${reg ? 'on' : ''}" href="${u(a, nb, !reg)}">Avec les unités régionales</a></div>
  <div class="ctmx"><table><tr><th class="cn">Attaquant</th>${U.map(id => `<th><a href="#/aoe2/e/${id}">${ico2(id, 'sm')}<small>${esc(O2.o[id].n)}</small></a></th>`).join('')}</tr>
    ${U.map(x => `<tr><th class="rn"><a href="#/aoe2/e/${x}">${ico2(x, 'sm')}<span>${esc(O2.o[x].n)}</span></a></th>${U.map(y => { if (x === y) return '<td class="na">·</td>'; const d = duel2(x, y, nb), v = V2(d.r); return `<td class="v-${v[0]}" title="${esc(O2.o[x].n)} contre ${esc(O2.o[y].n)} : ${v[2]}${d.fuit > 0 ? ', et peut reculer en tirant' : d.fuit < 0 ? ', mais la cible peut reculer en tirant' : ''}">${v[1]}${d.fuit > 0 ? '<sup>›</sup>' : ''}</td>`; }).join('')}</tr>`).join('')}</table></div>
  <div class="ctleg"><span class="v-pp">++</span>très favorable<span class="v-p">+</span>favorable<span class="v-e">=</span>équilibré<span class="v-m">−</span>défavorable<span class="v-mm">−−</span>très défavorable<span>›</span>tire en reculant, donc souvent mieux que la note</div>
  <div class="callout" style="margin-top:14px">C’est un <b>calcul</b> maison à partir des chiffres du jeu, pas un résultat de parties : attaque, armures, bonus, vie, coût et tirs pendant l’approche. Il ne compte ni les améliorations de forge, ni les bonus de civ, ni la précision, ni les dégâts de zone. « À dépense égale » compte l’or comme le reste : une unité sans or, comme le Lancier ou le Hussard, est en vrai plus facile à remplacer. Les navires, le siège, les moines et les unités à tirs multiples n’y figurent pas.</div>
  <div class="sec-title"><h2>Hors tableau, mais décisifs</h2></div><div class="meca">
    ${[['monk', 'Moine', 'Le contre des unités chères et lentes : chevaliers, éléphants. La cavalerie légère et les aigles le tuent.'], ['mangonel', 'Mangonneau et onagre', 'Dégâts de zone : ils effacent les paquets d’archers. Ils meurent dès que la cavalerie arrive.'], ['scorpion', 'Scorpion', 'Ses carreaux traversent : très bon contre une masse d’infanterie.'], ['battering-ram', 'Bélier', 'Insensible aux flèches, rase les bâtiments. L’infanterie et la cavalerie le détruisent.']].map(([i, n, t]) => `<a class="mc" href="#/aoe2/e/${i}">${ico2(i)}<div><b>${n}</b><p>${t}</p></div></a>`).join('')}</div>`;
}

/* ---------- encyclopédie ---------- */
const O2_DB = [['unites', 'u'], ['batiments', 'b'], ['technos', 't']];
function ao2Rows(k, q = '') {
  const nq = searchNorm(q), l = ao2Ids(k).filter(id => { const x = O2.o[id]; return !nq || searchNorm(`${x.n} ${x.en} ${kind2(x)}`).includes(nq); });
  return l.length ? byAge2(l, id => { const n = ao2Slugs().filter(c => ao2A(c, id)).length; return dbi2(id, `${esc(k === 't' ? O2.o[id].d : kind2(O2.o[id]))}<em class="mgk only">${n === 56 ? 'Toutes les civs' : n === 1 ? esc(C2(ao2Slugs().find(c => ao2A(c, id))).nom) : n + ' civs sur 56'}</em>`); }) : '<p class="muted">Rien ne correspond.</p>';
}
function ao2DB(type) {
  const [t, k] = O2_DB.find(x => x[0] === type) || O2_DB[0];
  return head2('hub', 'Base de données', 'Tout le contenu du jeu', `données de la mise à jour ${O2.base.maj.nom}`) + `<nav class="tabs" style="margin-top:12px">${O2_DB.map(([s, x]) => `<a href="#/aoe2/db/${s}" class="${s === t ? 'on' : ''}">${O2_T[x][1]} (${ao2Ids(x).length})</a>`).join('')}</nav>
    <div class="dbbar"><input type="search" placeholder="Filtrer : nom français, nom anglais, type…" data-aoe2q="${k}" aria-label="Filtrer"></div><div data-aoe2list>${ao2Rows(k)}</div>`;
}
const dps2 = x => x.at ? +(((x.at.m || 0) + (x.at.p || 0)) / x.rt).toFixed(1) : 0;
const stat2 = x => `<div class="stat"><div><b>${x.hp}</b>Points de vie</div>${x.at ? `<div><b>${(x.at.m || 0) + (x.at.p || 0)}</b>Attaque ${x.at.p ? 'perforante' : 'au contact'}</div><div><b>${fr1(x.rt)} s</b>Entre deux coups</div>` : ''}${x.r ? `<div><b>${x.rm ? x.rm + ' à ' : ''}${fr1(x.r)}</b>Portée</div>` : ''}<div><b>${x.ar.m}</b>Armure, contact</div><div><b>${x.ar.p}</b>Armure, perforant</div>${x.sp ? `<div><b>${fr1(x.sp)}</b>Vitesse</div>` : ''}<div><b>${fr1(x.los)}</b>Vue</div></div>`;
function ao2E(id) {
  const x = Object.hasOwn(O2.o, id || '') ? O2.o[id] : null; if (!x) return ao2404();
  const ont = ao2Slugs().filter(c => ao2A(c, id)), sans = ao2Slugs().filter(c => !ao2A(c, id)), ligne = O2.lignes.find(l => l.includes(id)), tot = ont.filter(c => age2(c, id) < x.a);
  const bonus = ao2Slugs().flatMap(c => C2(c).plus.filter(p => p[1].includes(id)).map(p => [c, p[0]]));
  let body = '';
  if (x.k === 't') body = `<div class="sec-title"><h2>Coût</h2></div>${cost2(x.c)}`;
  else {
    const plus = Object.entries(x.at || {}).filter(([c]) => O2_CL[c]).sort((a, b) => b[1] - a[1]);
    body = `<div class="sec-title"><h2>Statistiques de base</h2><span class="muted" style="font-size:13px">sans amélioration ni bonus de civ</span></div>${cost2(x.c)}${stat2(x)}
      ${plus.length ? `<div class="wp"><b>Bonus</b>${plus.map(([c, n]) => ` · <em>+${n} contre ${O2_CL[c]}</em>`).join('')}</div>` : ''}
      ${x.ig ? '<p class="muted fine">Son attaque ignore l’armure de la cible.</p>' : ''}${x.mul ? '<p class="muted fine">Tire plusieurs projectiles ou a un effet que ces chiffres ne montrent pas : pas de duel calculé.</p>' : ''}${Object.entries(x.ar).filter(([c, n]) => n > 0 && O2_CL[c]).map(([c, n]) => `<p class="muted fine">Son armure annule ${n} points des bonus contre ${O2_CL[c]}.</p>`).join('')}${x.z ? '<p class="muted fine">Touche aussi ce qui se trouve autour de la cible.</p>' : ''}`;
  }
  if (ligne) body += `<div class="sec-title"><h2>${hic('up')}Sa ligne d’amélioration</h2></div><div class="steps">${ligne.map((l, i) => { const y = O2.o[l]; return `<a class="step up1 ${l === id ? 'cle' : ''}" href="#/aoe2/e/${l}">${ico2(l)}<div class="stx"><span><b>${esc(y.n)}</b> <span class="muted">${O2_AGES[y.a]}</span></span></div>${i || y.uc ? `<span>${cost2(y.uc)}</span>` : '<span class="muted" style="font-size:13px">sans amélioration</span>'}</a>`; }).join('')}</div>`;
  if (guerre2(id)) {
    const a = x.a, last = y => O2.o[y].a <= Math.max(a, 2) + 0 && !O2.lignes.some(l => l.includes(y) && l.slice(l.indexOf(y) + 1).some(n => O2.o[n].a <= Math.max(a, 2)));
    const d = ao2Ids('u').filter(y => y !== id && guerre2(y) && O2.o[y].q !== 'u' && last(y) && !ligne?.includes(y)).map(y => [y, duel2(id, y)]).sort((p, q) => q[1].r - p[1].r);
    const li = ([y, D]) => { const v = V2(D.r); return dbi2(y, `<em class="mgk v-${v[0]} vt1">${v[1]}</em> ${D.coups} coup${D.coups > 1 ? 's' : ''} pour l’abattre${D.fuit > 0 ? ', tire en reculant' : D.fuit < 0 ? ', la cible peut reculer' : ''}`); };
    const bons = d.filter(p => p[1].r >= 1.25).slice(0, 5), durs = d.filter(p => p[1].r <= .8).slice(-5).reverse();
    body += `<div class="sec-title"><h2>${hic('vs')}À dépense égale, à la même époque</h2><a href="#/aoe2/contres/${Math.max(2, a)}/depense${x.q ? '/toutes' : ''}">Tout le tableau →</a></div><div class="grid g2"><div class="card"><h3>Il prend l’avantage sur</h3>${bons.length ? `<div class="uql">${bons.map(li).join('')}</div>` : '<p class="muted" style="margin:0">Personne nettement.</p>'}</div><div class="card"><h3>Il a du mal contre</h3>${durs.length ? `<div class="uql">${durs.map(li).join('')}</div>` : '<p class="muted" style="margin:0">Personne nettement.</p>'}</div></div>
      <p class="src">Calcul maison, sans amélioration ni bonus de civ. Les moines, le siège et les navires n’y figurent pas.</p><p><a class="btn" href="#/aoe2/comparer/${id}">Comparer avec une autre unité →</a></p>`;
  }
  if (x.k === 'b') { const l = Object.keys(O2.o).filter(y => O2.o[y].by === id).sort((p, q) => O2.o[p].k < O2.o[q].k ? 1 : O2.o[p].k > O2.o[q].k ? -1 : O2.o[p].i - O2.o[q].i); if (l.length) body += `<div class="sec-title"><h2>Ce qu’on y fait</h2></div>${byAge2(l)}`; }
  const lieu = x.by && O2.o[x.by];
  return head2(ont.length < 6 && ont[0] || 'hub', `Encyclopédie · ${O2_T[x.k][0]}`, esc(x.n), `${kind2(x)} · ${id.endsWith('-age') ? 'se lance à l’' : 'dès l’'}${O2_AGES[x.a].replace('Âge', 'âge')}`, ico2(id, 'lg')) +
    `<div class="layout" style="margin-top:18px"><div><div class="aomline">${enTag(x.en, x.n)}${lieu ? `<span class="muted">${x.k === 't' ? 'Se recherche dans' : 'Se forme dans'} : <a class="elink" href="#/aoe2/e/${x.by}">${esc(lieu.n)}</a></span>` : ''}</div><p class="lead" style="margin-top:8px">${esc(x.d)}</p>${body}</div>
    <aside class="aside">${bonus.length ? `<div class="card"><h3>Meilleur chez</h3>${bonus.slice(0, 8).map(([c, t]) => `<div class="bc1">${cLink2(c)}<p>${esc(t)}.</p></div>`).join('')}</div>` : ''}
      ${sans.length ? [['Disponible chez', ont], ['Absent chez', sans]].map(([t, l]) => { const ex = `<div class="exs">${l.map(cLink2).join('')}</div>`; return `<div class="card">${l.length > 14 ? `<details class="chg"><summary><b>${t} ${l.length} civs</b></summary>${ex}</details>` : `<h3>${t} ${l.length > 1 ? l.length + ' civs' : 'une seule civ'}</h3>${ex}`}</div>`; }).join('') : '<div class="card"><h3>Disponible partout</h3><p style="margin:0">Les 56 civs l’ont.</p></div>'}
      ${tot.length ? `<div class="card"><h3>Un âge en avance</h3><div class="exs">${tot.map(cLink2).join('')}</div></div>` : ''}</aside></div>`;
}

/* ---------- comparateurs ---------- */
function ao2Comparer(a, b, c) {
  const tabs = k => `<nav class="tabs"><a href="#/aoe2/comparer" class="${k === 'u' ? 'on' : ''}">Deux unités</a><a href="#/aoe2/comparer/civs" class="${k === 'c' ? 'on' : ''}">Deux civs</a></nav>`;
  if (a === 'civs') return cmpCivs2(b, c, tabs('c'));
  const U = ao2Ids('u'); if (!U.includes(a)) a = 'pikeman'; if (!U.includes(b)) b = a === 'knight' ? 'pikeman' : 'knight';
  const opt = s => [1, 2, 3, 4].map(g => `<optgroup label="${O2_AGES[g]}">${U.filter(id => O2.o[id].a === g).sort((x, y) => O2.o[x].n.localeCompare(O2.o[y].n, 'fr')).map(id => `<option value="${id}" ${id === s ? 'selected' : ''}>${esc(O2.o[id].n)}</option>`).join('')}</optgroup>`).join('');
  const X = O2.o[a], Y = O2.o[b];
  const row = (l, f, dir = 1) => { const x = f(X), y = f(Y); return `<tr><td>${l}</td>${[[x, y], [y, x]].map(([m, o]) => `<td class="${m !== o && m != null && o != null && (m > o) === (dir > 0) ? 'win' : ''}">${m == null ? '-' : fr1(m)}</td>`).join('')}</tr>`; };
  const D = X.at && Y.at && !X.mul && !Y.mul && a !== b && [duel2(a, b), duel2(b, a)], v = D && V2(D[0].r);
  const terre = guerre2(a) && guerre2(b);
  return `<h1 style="font-size:34px">Comparateur</h1>${tabs('u')}
  <div class="picker"><label>Unité 1<select data-aoe2cmp="a">${opt(a)}</select></label>${boutonInverser(`#/aoe2/comparer/${b}/${a}`, 'les deux unités')}<label>Unité 2<select data-aoe2cmp="b">${opt(b)}</select></label></div>
  <div class="tw" style="margin-top:16px"><table class="cmpt"><tr><th></th>${[a, b].map(id => `<th><a class="mcell" href="#/aoe2/e/${id}">${ico2(id)}<span><b>${esc(O2.o[id].n)}</b><small>${O2_AGES[O2.o[id].a]}</small></span></a></th>`).join('')}</tr>
    <tr><td>Coût</td><td>${cost2(X.c, false)}</td><td>${cost2(Y.c, false)}</td></tr>${row('Formation (s)', u => u.c[4], -1)}${row('Points de vie', u => u.hp)}${row('Dégâts par seconde', dps2)}${row('Portée', u => u.r || 0)}${row('Armure, contact', u => u.ar.m)}${row('Armure, perforant', u => u.ar.p)}${row('Vitesse', u => u.sp || 0)}${row('Vue', u => u.los)}
    ${D ? `<tr><td>Dégâts par coup sur l’autre</td>${[[X, Y], [Y, X]].map(([m, o]) => `<td>${dmg2(m, o)}</td>`).join('')}</tr><tr><td>Coups pour l’abattre</td>${D.map((d, i) => `<td class="${d.coups < D[1 - i].coups ? 'win' : ''}">${d.coups}</td>`).join('')}</tr><tr><td>Temps pour l’abattre (s)</td>${D.map((d, i) => `<td class="${d.t < D[1 - i].t ? 'win' : ''}">${fr1(+d.t.toFixed(1))}</td>`).join('')}</tr>` : ''}</table></div>
  ${D && terre ? `<div class="callout" style="margin-top:14px"><b>À dépense égale</b>, c’est <b>${v[2]}</b> pour ${esc(X.n)}${D[0].fuit > 0 ? ', qui peut en plus reculer en tirant' : D[0].fuit < 0 ? ', et l’autre peut reculer en tirant' : ''}.</div>` : ''}
  <p class="muted fine">Valeurs de base, sans amélioration ni bonus de civ.${terre ? ' Le verdict est un calcul, pas une simulation : terrain, placement et dégâts de zone n’y sont pas.' : ''}</p>`;
}
function cmpCivs2(a, b, tabs) {
  if (!C2(a)) a = mesCivs2()[0] || 'francs'; if (!C2(b)) b = a === 'britanniques' ? 'francs' : 'britanniques';
  const duel = duels2(a).find(d => d[0] === b);
  const X = C2(a), Y = C2(b), opt = s => ao2Slugs().map(c => `<option value="${c}" ${c === s ? 'selected' : ''}>${esc(C2(c).nom)}</option>`).join('');
  const seul = (c, d) => Object.keys(O2.o).filter(id => O2.o[id].q !== 'u' && ao2A(c, id) && !ao2A(d, id) && !id.endsWith('-recherche'));
  const col = (c, d) => { const Z = C2(c), l = seul(c, d); return `<div class="card">${cLink2(c)}<p style="margin:10px 0"><b>${esc(Z.phrase)}</b></p><p>${tag2(wr2(c))} <span class="muted">de victoires, toutes civs confondues</span></p><h3>Bonus</h3><ul class="list">${Z.plus.map(p => `<li class="fb"><span>${bonusTxt(p[0])}</span></li>`).join('')}</ul><h3 style="margin-top:14px">Seule à l’avoir</h3><div class="uql">${[...Z.uniq, ...Z.tech].map(id => dbi2(id)).join('')}</div><h3 style="margin-top:14px">Bonus d’équipe</h3><p style="margin:0">${esc(Z.equipe)}.</p>
    ${['u', 'b', 't'].map(k => { const m = l.filter(id => O2.o[id].k === k); return m.length ? `<h3 style="margin-top:14px">${O2_T[k][1]} que l’autre n’a pas <small class="muted">${m.length}</small></h3><div class="uql">${m.map(id => dbi2(id, O2_AGES[O2.o[id].a])).join('')}</div>` : ''; }).join('')}</div>`; };
  return `<h1 style="font-size:34px">Comparateur</h1>${tabs}
  <div class="picker"><label>Civ 1<select data-aoe2cmpc="a">${opt(a)}</select></label>${boutonInverser(`#/aoe2/comparer/civs/${b}/${a}`)}<label>Civ 2<select data-aoe2cmpc="b">${opt(b)}</select></label></div>
  ${duel ? `<div class="callout" style="margin-top:14px"><b>Duel relevé :</b> ${esc(X.nom)} gagne ${fr1(duel[1])} % des parties contre ${esc(Y.nom)}. Source AoE2Ladder, ${fmtDate(O2.meta.date)}.</div>` : ''}
  <div class="grid g2" style="margin-top:16px">${col(a, b)}${a === b ? '<div class="card"><p class="muted" style="margin:0">Choisis une deuxième civ.</p></div>' : col(b, a)}</div>
  <p class="muted fine">Le relevé des duels est partiel : quand rien ne s’affiche, c’est que la donnée n’a pas été reprise, pas que le duel est équilibré.</p>`;
}

/* ---------- histoire ---------- */
const histMd2 = c => O2.hist[c] ||= fetch(`data/aoe2/histoire/${c}.md`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(`histoire ${c} : ${r.status}`); return r.text(); }).catch(e => { delete O2.hist[c]; throw e; });
const guide2 = c => O2.guide[c] ||= getJSON(`data/aoe2/histoire/cles/${c}.json`).catch(() => { delete O2.guide[c]; return null; }); // le récit s'affiche quand même
const refMd2 = t => t.replace(REFO, (_, n, id) => O2.o[id] ? `[${n}](#/aoe2/e/${id})` : n);
async function civHistoire2(c) {
  const X = C2(c), [t, g] = await Promise.all([histMd2(c), guide2(c)]);
  const [, sources = ''] = t.match(/^sources: (.*)$/m) || [];
  const rep = `<dl><dt>Période</dt><dd>${esc(X.periode)}</dd><dt>Centre</dt><dd>${esc(X.cap[0])}</dd></dl><p class="src">À lire sur Wikipédia : ${esc(sources).replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g, '<a class="txt" href="$2" target="_blank" rel="noopener">$1</a>')}.</p>`;
  return mdHist(refMd2(t.replace(/^sources: .*\n+/m, '')), g ? sectionsHist(g, a => [`#/aoe2/civ/${a.civ}/histoire`, C2(a.civ).nom]) : {}, rep);
}
function ao2Histoire(c) {
  if (c) return C2(c) ? ao2Civ(c, 'histoire') : ao2404();
  const lo = 150, hi = 1900, pos = y => ((y - lo) / (hi - lo) * 100).toFixed(2) + '%';
  const l = ao2Slugs().sort((a, b) => C2(a).per[0] - C2(b).per[0]);
  return head2('hub', 'Apprendre', 'Histoire des civs', 'De la chute de Rome à la guerre d’Arauco. Le jeu les fait se battre, l’Histoire pas toujours.') + `
  <div class="sec-title"><h2>Choisis une civ</h2></div><div class="gallery aomg c1g">${l.map(x => `<a class="gcard" href="#/aoe2/civ/${x}/histoire"><div class="gc" style="background-image:url(${art2(x)})">${cico2(x, 'gf1')}</div><div class="gb"><b>${esc(C2(x).nom)}</b><p>${esc(C2(x).periode)}</p></div></a>`).join('')}</div>
  <div class="sec-title"><h2>Qui a vécu en même temps ?</h2></div><div class="card frise1"><div class="fr1h">${[500, 1000, 1500].map(y => `<span style="left:${pos(y)}">${y}</span>`).join('')}</div>
    ${l.map(x => { const [a, b] = C2(x).per; return `<a class="fr1" href="#/aoe2/civ/${x}/histoire"><b>${cico2(x, 'sm')}${esc(C2(x).nom)}</b><span class="frb">${[500, 1000, 1500].map(y => `<u style="left:${pos(y)}"></u>`).join('')}<i style="left:${pos(a)};width:${((b - a) / (hi - lo) * 100).toFixed(2)}%"></i></span><small>${a} à ${b}</small></a>`; }).join('')}</div>
  <p class="src">Dates arrondies, celles de la période que le jeu représente. Beaucoup sont discutées : chaque page le précise.</p>`;
}

/* ---------- apprendre, outils, sources ---------- */
const mc2 = (id, t, d) => `<a class="mc" href="#/aoe2/e/${id}">${ico2(id)}<div><b>${t}</b><p>${d}</p></div></a>`;
function ao2Bases() {
  const passage = (id, bat) => { const x = O2.o[id]; return `<tr><td><a class="mcell" href="#/aoe2/e/${id}">${ico2(id, 'sm')}<b>${esc(x.n)}</b></a></td><td>${cost2(x.c)}</td><td>${bat}</td></tr>`; };
  return head2('hub', 'Apprendre', 'Les bases', 'Ce qu’il faut comprendre avant sa première partie, surtout si tu viens d’AoE IV.') + `
  <div class="sec-title"><h2>${hic('vs')}Ce qui change par rapport à AoE IV</h2></div><div class="card"><ul class="list">
    <li><span><b>Pas de landmark.</b> Tu passes d’âge au Forum, comme une technologie, et tu dois avoir construit deux bâtiments de l’âge en cours.</span></li>
    <li><span><b>Les civs se ressemblent plus.</b> Elles partagent le même arbre. Une ou deux unités uniques, des bonus, et surtout des trous : connaître ce qui manque à l’adversaire est la moitié du travail.</span></li>
    <li><span><b>Les moutons et les sangliers comptent énormément.</b> On attire un sanglier jusqu’au Forum avec un villageois, puis on le mange. C’est le geste à apprendre en premier.</span></li>
    <li><span><b>Les fermes coûtent du bois et s’épuisent.</b> Le réensemencement automatique se règle au moulin.</span></li>
    <li><span><b>Le tir s’esquive.</b> Sans Balistique, les flèches visent là où la cible était. Bouger sauve des unités.</span></li>
    <li><span><b>Les reliques se prennent au moine,</b> et rapportent de l’or au monastère.</span></li></ul></div>
  <div class="sec-title"><h2>${hic('target')}Qui bat qui</h2><a href="#/aoe2/contres">Tableau des contres →</a></div><div class="meca">
    ${mc2('spearman', 'Lancier, contre les montés', 'Ni or, ni hésitation : la réponse à tout ce qui est à cheval, à chameau ou à éléphant.')}${mc2('skirmisher', 'Tirailleur, contre les archers', 'Pas d’or non plus, bonne armure contre les flèches. Se fait écraser par la cavalerie.')}${mc2('archer', 'Archer, contre l’infanterie', 'Fort en groupe et avec un mur. Craint tirailleurs, mangonneaux et chevaliers.')}
    ${mc2('scout-cavalry', 'Éclaireur, contre les moines et les isolés', 'Rapide et sans or. Tue les villageois au bois, fuit les lanciers.')}${mc2('knight', 'Chevalier, contre presque tout', 'La base de l’âge des châteaux. Craint piquiers, chameaux, moines.')}${mc2('camel-rider', 'Chamelier, contre la cavalerie', 'Bat le chevalier pour moins cher. Mauvais contre le reste.')}
    ${mc2('militia', 'Milice et épéistes, contre l’infanterie et les bâtiments', 'Solides contre lanciers, aigles et tirailleurs. Lents, donc fragiles face aux archers.')}${mc2('monk', 'Moine, contre le cher et le lent', 'Convertit chevaliers et éléphants. À protéger de la cavalerie légère.')}${mc2('mangonel', 'Mangonneau, contre les paquets', 'Un bon tir tue dix archers. Attention, il touche aussi les tiens.')}</div>
  <div class="sec-title"><h2>${hic('up')}Passer d’un âge à l’autre</h2></div><div class="tw"><table><tr><th>Vers</th><th>Coût</th><th>Il te faut</th></tr>
    ${passage('feudal-age', 'Deux bâtiments parmi moulin, camp de bûcherons, camp de mineurs, port, caserne')}${passage('castle-age', 'Deux bâtiments parmi camp de tir, écurie, forge, marché')}${passage('imperial-age', 'Un château, ou deux bâtiments parmi monastère, université, atelier de siège')}</table></div>
  <div class="sec-title"><h2>${hic('bulb')}Les technologies à ne pas rater</h2></div><div class="meca">${mc2('loom', 'Métier à tisser', 'Des villageois qui survivent au sanglier et aux éclaireurs. Juste avant le féodal.')}${mc2('double-bit-axe', 'Hache à double tranchant', 'La première à lancer au féodal : plus de bois.')}${mc2('horse-collar', 'Harnais de cheval', 'Des fermes qui durent plus longtemps.')}${mc2('wheelbarrow', 'Brouette', 'Villageois plus rapides et mieux chargés.')}${mc2('bloodlines', 'Lignes de sang', '20 points de vie pour tout ce qui est monté.')}${mc2('fletching', 'Empennage', '1 d’attaque et de portée pour les archers.')}${mc2('ballistics', 'Balistique', 'Tes tirs suivent les cibles qui bougent. Vital pour les archers.')}${mc2('thumb-ring', 'Bague de pouce', 'Archers précis, tir plus rapide.')}${mc2('chemistry', 'Chimie', 'Ouvre la poudre à canon et donne 1 d’attaque aux tireurs.')}</div>
  <div class="sec-title"><h2>${hic('check')}Tes premières parties</h2></div><div class="card"><ul class="list"><li><span>Le Forum ne s’arrête jamais de produire des villageois avant l’impérial. C’est la règle qui fait le plus progresser.</span></li><li><span>Les six premiers aux moutons, les quatre suivants au bois, puis le sanglier : presque tous les plans commencent ainsi.</span></li><li><span>Prends une civ simple : <a class="elink" href="#/aoe2/civ/francs">Francs</a> pour la cavalerie, <a class="elink" href="#/aoe2/civ/britanniques">Britanniques</a> pour les archers.</span></li><li><span>Répète un seul plan, par exemple <a class="elink" href="#/aoe2/bo/eclaireurs-22">22 pop éclaireurs</a>, jusqu’à tenir ses temps.</span></li></ul></div>
  <p class="src">Règles et coûts : textes et données du jeu. Conseils rédigés pour ce site.</p>`;
}
const ao2Apprendre = () => head2('hub', 'Apprendre', 'Apprendre à jouer', 'Les règles propres à Age of Empires II, puis les civs et leur histoire.') + `<div class="quick" style="margin-top:18px">${tile('#/aoe2/bases', 'guide', 'Les bases', 'Âges, contres, dépôts, technologies clés')}${tile('#/aoe2/histoire', 'scroll', 'Histoire des civs', 'De Rome aux Mapuche, avec carte et dates')}${tile('#/aoe2/bo', 'bo', 'Build orders', 'Des plans étape par étape')}${tile('#/aoe2/civs', 'civs', 'Choisir sa civ', 'Les 56, par style de jeu')}</div>`;
const ao2Outils = () => head2('hub', 'Stratégie', 'Préparer une partie', 'Choisis ton plan, vérifie tes contres.') + `<div class="quick" style="margin-top:18px">${tile('#/aoe2/bo', 'bo', 'Build orders', `${O2.bo.bo.length} plans sourcés`)}${tile('#/aoe2/contres', 'vs', 'Tableau des contres', 'Qui bat qui, à dépense égale')}${tile('#/aoe2/comparer', 'scale', 'Comparer deux unités', 'Statistiques et duel')}${tile('#/aoe2/comparer/civs', 'civs', 'Comparer deux civs', 'Bonus et arbre côte à côte')}${tile('#/aoe2/meta', 'up', 'Taux de victoire', 'Les 56 civs en ce moment')}</div>`;
const ao2Encyclo = () => head2('hub', 'Encyclopédie', 'Encyclopédie', 'Tout le contenu du jeu, tiré de ses fichiers de données.') + `<form class="psearch" data-qsearch style="margin-top:18px"><input name="q" type="search" placeholder="Une unité, une techno, une civ, en français ou en anglais…" aria-label="Rechercher dans l'encyclopédie"><button class="btn primary" type="submit">Chercher</button></form><div class="quick" style="margin-top:18px">${tile('#/aoe2/db/unites', 'helmet', 'Unités', `${ao2Ids('u').length}, avec contres et améliorations`)}${tile('#/aoe2/db/batiments', 'castle', 'Bâtiments', `${ao2Ids('b').length}, et ce qu’on y fait`)}${tile('#/aoe2/db/technos', 'bulb', 'Technologies', `${ao2Ids('t').length}, effet et coût`)}${tile('#/aoe2/civs', 'civs', 'Civilisations', 'Les 56, par style')}${tile('#/aoe2/histoire', 'scroll', 'Histoire', 'Ce que raconte chaque civ')}</div>`;
const ao2Plus = () => `<h1 style="font-size:30px">Plus</h1>${AO2_NAV.filter(([t]) => t && t !== 'Apprendre').map(([t, hub, items]) => `<div class="sec-title"><h2>${t}</h2>${hub ? `<a href="#/${hub}">Tout voir →</a>` : ''}</div><div class="hits">${items.map(([, h, ic, l]) => `<a class="hit" href="#/${h}"><span class="mi bat">${icon(ic)}</span><span class="ht"><b>${l}</b></span></a>`).join('')}</div>`).join('')}<div class="sec-title"><h2>Hub</h2></div><div class="hits"><a class="hit" href="#/jeux"><span class="mi bat">${icon('more')}</span><span class="ht"><b>Changer de jeu</b></span></a></div>`;
function ao2Sources() {
  const sans = ao2Slugs().filter(c => !ao2Bo(c).length), li = (ev, t, d) => `<tr><td><span class="ev ${ev[0]}">${ev[1]}</span></td><td><b>${t}</b></td><td>${d}</td></tr>`;
  const S = ['p', 'Sourcé'], M = ['e', 'À nuancer'], N = ['m', 'Manquant'];
  return `<h1 style="font-size:34px">Sources et fiabilité</h1><p class="lead">Ce qui est solide, ce qui l’est moins, et ce qui manque.</p>
  <div class="tw"><table><tr><th>État</th><th>Contenu</th><th>D’où ça vient</th></tr>
    ${li(S, 'Coûts, statistiques, arbres des 56 civs', `Fichiers du jeu, mise à jour ${O2.base.maj.nom} (${fmtDate(O2.base.maj.date)}), repris du projet libre <a href="https://github.com/SiegeEngineers/aoe2techtree" target="_blank" rel="noopener">aoe2techtree ↗</a>.`)}
    ${li(S, 'Noms français', 'Noms officiels du jeu, avec le nom anglais à côté. Quelques abréviations de l’arbre ont été rétablies en entier.')}
    ${li(S, 'Descriptions et bonus de civ', 'Textes officiels, raccourcis et parfois corrigés sur la version anglaise. Quand les deux se contredisent (camps des Saxons, fortifications des Siciliens, Experts de siège, Sipahi des Turcs), j’ai gardé l’anglais.')}
    ${li(S, 'Taux de victoire', `<a href="${O2.meta.url}" target="_blank" rel="noopener">AoE2Ladder ↗</a>, 1 contre 1 classé depuis le ${fmtDate(O2.meta.depuis)}, relevé à la main le ${fmtDate(O2.meta.date)}. Ils ne se mettent pas à jour tout seuls.`)}
    ${li(M, 'Matchups', `${Object.keys(O2.meta.jeux).length} pages de civ relevées sur 56, avec seulement les duels les plus nets. Les autres civs n’ont que ce qui remonte de ces pages.`)}
    ${li(M, 'Tableau des contres et duels', 'Calcul maison à partir des chiffres de base, sans amélioration ni bonus de civ, sans dégâts de zone. Bon pour comprendre une tendance, pas pour prédire une bataille.')}
    ${li(M, 'Points forts, points faibles et plan par âge', 'Rédigés pour ce site à partir des bonus et de l’arbre. Un joueur expert peut ne pas être d’accord.')}
    ${li(M, 'Build orders', `${O2.bo.bo.length} plans tirés de guides publiés, résumés et traduits. La plupart de leurs pages ne donnent pas de date : le jeu a pu bouger depuis, l’ordre des villageois reste valable dans l’esprit.`)}
    ${li(M, 'Histoire', 'Récits écrits pour ce site. Les principales dates ont été recoupées avec Wikipédia, pas chaque détail. Les points discutés par les historiens sont signalés quand ça compte.')}
    ${li(S, 'Cartes et illustrations', 'Dessinées pour ce site, tracés Natural Earth. Icônes, emblèmes et illustrations de l’écran de choix et des bandeaux : © Microsoft.')}
    ${li(M, 'Villages des civs', 'Dessins faits pour ce site, avec une architecture inspirée de chaque région et époque. Ce ne sont ni des images du jeu, ni des reconstitutions de vraies villes. La mini-carte montre la capitale.')}
    ${li(N, 'Mode Chronicles', 'Ses civs de l’Antiquité et ses batailles ne sont pas couvertes.')}
    ${sans.length ? li(N, 'Civs sans build propre', `${sans.map(c => esc(C2(c).nom)).join(', ')}. Leur page propose des plans généraux adaptés à leur style.`) : ''}
  </table></div>`;
}
const ao2404 = () => `<h1>Page introuvable</h1><p>Cette page n’existe pas dans le Codex AoE II.</p><a class="btn" href="#/aoe2">Retour à l’accueil</a>`;

/* ---------- recherche ---------- */
function ao2Index() {
  return O2.idx ||= ao2Load().then(() => {
    const e = [];
    for (const c of ao2Slugs()) { const X = C2(c); e.push({ k: 'civ', n: X.nom, a: X.en, s: X.focus, u: '#/aoe2/civ/' + c, html: cico2(c, 'sm') });
      e.push({ k: 'page', n: `Histoire : ${X.nom}`, a: 'histoire ' + X.en, s: X.periode, u: `#/aoe2/civ/${c}/histoire`, html: `<span class="mi">${icon('scroll')}</span>` }); }
    for (const id in O2.o) { const x = O2.o[id]; if (id.endsWith('-recherche')) continue; e.push({ k: { u: 'unite', b: 'batiment', t: 'techno' }[x.k], n: x.n, a: x.en, s: x.d, u: '#/aoe2/e/' + id, html: ico2(id, 'sm') }); }
    O2.bo.bo.forEach(b => e.push({ k: 'bo', n: b.nom, a: b.civs.map(c => C2(c).nom).join(' '), s: b.but, u: '#/aoe2/bo/' + b.id, html: `<span class="mi">${icon('bo')}</span>` }));
    AO2_NAV.flatMap(n => n[2]).forEach(([, h, ic, l]) => e.push({ k: 'page', n: l, a: '', s: '', u: '#/' + h, html: `<span class="mi">${icon(ic)}</span>` }));
    return e.map(x => ({ ...x, _n: searchNorm(x.n), _a: searchNorm(x.a), _s: searchNorm(x.s), _tokens: searchNorm(x.n + ' ' + x.a).split(' ') }));
  }).catch(e => { O2.idx = null; throw e; });
}

/* ---------- routeur ---------- */
async function ao2Route([r = '', a, b, c]) {
  await ao2Load();
  $('[data-mine]').innerHTML = ao2Mine();
  const V = { '': ao2Home, civs: ao2Civs, civ: ao2Civ, bo: ao2BO, contres: ao2Contres, comparer: ao2Comparer, bases: ao2Bases, meta: ao2Meta, histoire: ao2Histoire, db: ao2DB, e: ao2E, apprendre: ao2Apprendre, outils: ao2Outils, encyclopedie: ao2Encyclo, plus: ao2Plus, sources: ao2Sources, recherche: viewRecherche };
  return Object.hasOwn(V, r) ? V[r](a, b, c) : ao2404();
}
const ao2Titre = ([r, a]) => { const n = r === 'civ' || r === 'histoire' ? C2(a)?.nom : r === 'bo' ? C2(a)?.nom || O2.bo?.bo.find(b => b.id === a)?.nom : r === 'e' ? O2.o[a]?.n : ''; return (n ? n + ' · ' : '') + 'Codex AoE II'; };

document.addEventListener('click', e => {
  const t = e.target.closest('[data-aoe2-village],[data-aoe2-vue]'); if (!t) return;
  if (t.dataset.aoe2Vue) { store.set('aoe2.vue', t.dataset.aoe2Vue); return route(); }
  /* on change de village sans recharger la page : le défilement et le focus restent en place */
  store.set('aoe2.village', t.dataset.aoe2Village);
  const f = t.classList.contains('cpt-f') ? (t.classList.contains('g') ? '.cpt-f.g' : '.cpt-f.d') : '.cpt-s .on', box = t.closest('.cpt2'), sc = $('.cpt-s', box).scrollLeft;
  box.outerHTML = comptoir2(box.dataset.cpt2.split(' '));
  const s = $('.cpt-s'), on = $('.on', s); s.scrollLeft = sc; if (on.offsetLeft < sc || on.offsetLeft + on.offsetWidth > sc + s.clientWidth) s.scrollLeft = on.offsetLeft - s.clientWidth / 2;
  centrerVille(); $(f)?.focus({ preventScroll: true });
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-aoe2-pin],[data-aoe2-main]'); if (!t) return;
  const f = mesCivs2(), c = t.dataset.aoe2Pin || t.dataset.aoe2Main;
  store.set('aoe2.civs', t.dataset.aoe2Main ? [c, ...f.filter(x => x !== c)].slice(0, 3) : f.includes(c) ? f.filter(x => x !== c) : [...f, c].slice(-3));
  route();
});
document.addEventListener('input', e => { if (e.target.matches('[data-aoe2q]')) $('[data-aoe2list]').innerHTML = ao2Rows(e.target.dataset.aoe2q, e.target.value); });
document.addEventListener('change', e => {
  if (e.target.matches('[data-aoe2cmp]')) remplacer(`#/aoe2/comparer/${$('[data-aoe2cmp="a"]').value}/${$('[data-aoe2cmp="b"]').value}`);
  if (e.target.matches('[data-aoe2cmpc]')) remplacer(`#/aoe2/comparer/civs/${$('[data-aoe2cmpc="a"]').value}/${$('[data-aoe2cmpc="b"]').value}`);
});
