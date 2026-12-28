/* Codex AoE I — Age of Empires dans sa version Return of Rome, dans le même cadre que le Codex AoE IV.
   Routes : #/aoe1, #/aoe1/civs, #/aoe1/civ/<civ>/<onglet>, #/aoe1/bo, #/aoe1/bo/<civ>, #/aoe1/bo/<build>, #/aoe1/contres/<âge>,
   #/aoe1/comparer/<a>/<b>, #/aoe1/comparer/civs/<a>/<b>, #/aoe1/bases, #/aoe1/versions, #/aoe1/histoire/<civ>, #/aoe1/db/<type>, #/aoe1/e/<objet>,
   #/aoe1/sources, #/aoe1/recherche/<texte>.
   Données : data/aoe1/ (base.json et db.json sont générés par tools/build_aoe1.py ; bo.json et histoire/ sont écrits à la main).
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale (enTag, fr1, AOM_RES… viennent de js/aom.js). */
'use strict';
const AO1_NAV = [
  [null, null, [['home', 'aoe1', 'home', 'Accueil'], ['civs', 'aoe1/civs', 'civs', 'Civilisations']]],
  ['Préparer une partie', 'aoe1/outils', [['bo', 'aoe1/bo', 'bo', 'Build orders'], ['contres', 'aoe1/contres', 'vs', 'Tableau des contres'], ['cmpu', 'aoe1/comparer', 'scale', 'Comparer deux unités'], ['cmpc', 'aoe1/comparer/civs', 'civs', 'Comparer deux civs']]],
  ['Apprendre', 'aoe1/apprendre', [['bases', 'aoe1/bases', 'guide', 'Les bases'], ['versions', 'aoe1/versions', 'info', 'Quelle version jouer'], ['histoire', 'aoe1/histoire', 'scroll', 'Histoire des civs']]],
  ['Encyclopédie', 'aoe1/encyclopedie', [['db', 'aoe1/db', 'db', 'Base de données']]],
  ['À propos', null, [['sources', 'aoe1/sources', 'info', 'Sources et fiabilité']]],
];
const AO1_TABS = [['home', 'aoe1', 'home', 'Accueil'], ['civs', 'aoe1/civs', 'civs', 'Civs'], ['outils', 'aoe1/outils', 'bo', 'Préparer'], ['apprendre', 'aoe1/apprendre', 'guide', 'Apprendre'], ['plus', 'aoe1/plus', 'more', 'Plus']];
const AO1_PILLAR = { home: 'home', civs: 'civs', bo: 'outils', contres: 'outils', cmpu: 'outils', cmpc: 'outils', 'aoe1/outils': 'outils', bases: 'apprendre', versions: 'apprendre', histoire: 'apprendre', 'aoe1/apprendre': 'apprendre' };
const ao1NavKey = (r, a) => r === '' ? 'home' : r === 'comparer' ? (a === 'civs' ? 'cmpc' : 'cmpu') : { civ: 'civs', e: 'db', outils: 'aoe1/outils', apprendre: 'aoe1/apprendre', encyclopedie: 'aoe1/encyclopedie' }[r] || r;
const AO1_LIENS = [{ nom: 'Return of Rome (site officiel)', url: 'https://www.ageofempires.com/news/getting-started-with-return-of-rome/' }, { nom: 'Arbre techno interactif', url: 'https://aoe2techtree.net/ror/' }, { nom: 'Guides Gaming House', url: 'https://www.gaminghouse.community/en/guides-tutorials-1003/aoe2-ror-best-civilizations-166' }];
function ao1Parent([r = '', a, b] = []) {
  if (r === 'civ') return '#/aoe1/civs';
  if (r === 'bo') return a ? '#/aoe1/bo' : '#/aoe1/outils';
  if (r === 'e') return a && O1.o[a] ? '#/aoe1/db/' + O1_T[O1.o[a].k][2] : '#/aoe1/db';
  if (r === 'db') return '#/aoe1/encyclopedie';
  if (r === 'comparer' || r === 'contres') return '#/aoe1/outils';
  if (r === 'histoire' && a) return '#/aoe1/histoire';
  if (r === 'bases' || r === 'versions' || r === 'histoire') return '#/aoe1/apprendre';
  return '#/aoe1';
}

/* ---------- données ---------- */
const O1 = { ok: null, idx: null, civs: {}, o: {}, lignes: [], bo: null, hist: {}, guide: {} };
const O1_AGES = { 1: 'Âge de pierre', 2: 'Âge de l’outil', 3: 'Âge du bronze', 4: 'Âge du fer' };
const O1_T = { u: ['Unité', 'Unités', 'unites'], b: ['Bâtiment', 'Bâtiments', 'batiments'], t: ['Technologie', 'Technologies', 'technos'] };
const O1_RES = [['Nourriture', 'food'], ['Bois', 'wood'], ['Or', 'goldr'], ['Pierre', 'stone']];
const O1_FAM = { inf: 'Infanterie', tir: 'Tir', cav: 'Monté', ele: 'Éléphant', siege: 'Siège', pretre: 'Prêtre', vil: 'Villageois', nav: 'Navire', com: 'Commerce' };
const O1_CL = { inf: 'l’infanterie de caserne', cav: 'les unités montées', arc: 'les archers', bat: 'les bâtiments', mur: 'les murs et les tours' };
function ao1Load() {
  return O1.ok ||= Promise.all(['base', 'db', 'bo'].map(f => getJSON(`data/aoe1/${f}.json`))).then(([base, db, bo]) => {
    Object.assign(O1, { base, civs: base.civs, o: db.o, lignes: db.lignes, bo });
    for (const c in O1.civs) O1.civs[c].non = new Set(O1.civs[c].non);
  }).catch(e => { O1.ok = null; throw e; });
}
const C1 = c => Object.hasOwn(O1.civs, c) ? O1.civs[c] : null;
const ao1Slugs = () => Object.keys(O1.civs);
const ao1A = (c, id) => !O1.civs[c].non.has(id);
const ao1Ids = k => Object.keys(O1.o).filter(id => O1.o[id].k === k).sort((a, b) => O1.o[a].a - O1.o[b].a || O1.o[a].i - O1.o[b].i);
const ao1Bo = c => O1.bo.bo.filter(b => b.civs.includes(c));
const mesCivs1 = () => store.get('aoe1.civs', []).filter(c => !O1.base || C1(c));

/* ---------- petits composants ---------- */
function ico1(id, cls = '') {
  const x = O1.o[id], s = cls === 'lg' ? 72 : cls === 'sm' ? 30 : 44;
  return `<span class="ico ${cls}" style="background-image:url(img/aoe1/${O1_T[x.k][2]}.webp);background-size:${16 * s}px auto;background-position:-${x.i % 16 * s}px -${Math.floor(x.i / 16) * s}px"></span>`;
}
const cico = (c, cls = '') => `<img class="flag gd c1 ${cls}" src="img/aoe1/civ-${c}.webp" alt="" loading="lazy">`;
const art1 = c => c === 'hub' ? 'img/aoe1/entete.webp' : `img/aoe1/art-${c}.webp`;
const cost1 = (c, t = true) => !c || !c.some(Boolean) ? '' : `<div class="costs">${O1_RES.map(([n, v], i) => c[i] ? `<span title="${n}"><i style="background:var(--${v})"></i>${fr1(c[i])}</span>` : '').join('')}${t && c[4] ? `<span class="muted">${icon('clock', 'h-ic')}${fr1(c[4])} s</span>` : ''}</div>`;
const kind1 = x => x.k !== 'u' ? O1_T[x.k][0] : x.f.map(f => O1_FAM[f]).slice(0, 2).join(', ') || 'Unité';
const dbi1 = (id, sub) => { const x = O1.o[id]; return `<a class="dbi" href="#/aoe1/e/${id}">${ico1(id)}<div><b>${esc(x.n)}</b><span>${sub ?? esc(x.k === 't' ? x.d : kind1(x))}</span></div></a>`; };
const byAge1 = (ids, f = dbi1) => [1, 2, 3, 4].map(a => { const l = ids.filter(id => O1.o[id].a === a); return l.length ? `<div class="sec-title" style="margin-top:18px"><h2 style="font-size:16px">${O1_AGES[a]}</h2><span class="muted" style="font-size:13px">${l.length}</span></div><div class="dbgrid">${l.map(id => f(id)).join('')}</div>` : ''; }).join('');
const head1 = (c, k, t, s, ic = '') => `<div class="dbhead" style="background-image:url(${art1(c)})"><div>${ic}<div><div class="k">${k}</div><h1>${t}</h1><span>${s}</span></div></div></div>`;
const cLink1 = c => `<a class="glink" href="#/aoe1/civ/${c}">${cico(c, 'sm')}${esc(C1(c).nom)}</a>`;
/* textes : [nom|identifiant] devient un lien vers la fiche */
const txt1 = t => esc(t).replace(REFO, (_, n, id) => O1.o[id] ? `<a class="elink" href="#/aoe1/e/${id}">${n}</a>` : n);
const ics1 = t => [...new Set([...t.matchAll(REFO)].map(m => m[2]))].filter(id => O1.o[id]).slice(0, 4).map(id => ico1(id, 'sm')).join('');
const chain1 = l => `<span class="lig1">${l.map(id => `<a href="#/aoe1/e/${id}" title="${esc(O1.o[id].n)}">${ico1(id, 'sm')}</a>`).join('<i>›</i>')}</span>`;
function ao1Mine() {
  const f = mesCivs1().filter(C1);
  return f.length ? `<h4>${f.length > 1 ? 'Mes civs' : 'Ma civ'}</h4>${f.map((c, i) => `<a class="mine" href="#/aoe1/civ/${c}">${cico(c, 'sm')}<b>${esc(C1(c).nom)}</b>${i ? '' : '<small>principale</small>'}</a>`).join('')}` : '';
}

/* ---------- combat ---------- */
/* règle du jeu : pour chaque type d'attaque que la cible peut recevoir, attaque moins armure (jamais sous 0), et 1 dégât au minimum */
const dmg1 = (u, v) => Math.max(1, Object.entries(u.at || {}).reduce((s, [c, n]) => s + (c in v.ar ? Math.max(0, n - v.ar[c]) : 0), 0));
const res1 = x => x.c[0] + x.c[1] + x.c[2] + x.c[3];
const guerre1 = id => { const x = O1.o[id]; return x.k === 'u' && x.at && !x.f.includes('nav') && !x.f.includes('vil') && !x.f.includes('siege'); };
/* rapport de force à dépense égale, ou à nombre égal (loi de Lanchester), avec les tirs gratuits pendant l'approche ; > 1 : a gagne */
function duel1(a, b, nombre) {
  const X = O1.o[a], Y = O1.o[b], nx = nombre ? 1 : 1 / res1(X), ny = nombre ? 1 : 1 / res1(Y);
  const dx = dmg1(X, Y) / X.rt, dy = dmg1(Y, X) / Y.rt;
  let fx = 1, fy = 1; const ecart = (X.r || 0) - (Y.r || 0);
  if (ecart > 0) fy = Math.max(.05, 1 - nx * dx * (ecart / Y.sp) / (ny * Y.hp)); else if (ecart < 0) fx = Math.max(.05, 1 - ny * dy * (-ecart / X.sp) / (nx * X.hp));
  const r = Math.sqrt((nx * fx) ** 2 * dx * X.hp / ((ny * fy) ** 2 * dy * Y.hp));
  /* tireur plus rapide qu'une cible de corps à corps : il peut reculer en tirant */
  return { r, fuit: ecart > 0 && !Y.r && X.sp > Y.sp ? 1 : ecart < 0 && !X.r && Y.sp > X.sp ? -1 : 0, coups: Math.ceil(Y.hp / dmg1(X, Y)), t: Math.ceil(Y.hp / dmg1(X, Y)) * X.rt };
}
const V1 = r => r >= 2 ? ['pp', '++', 'très favorable'] : r >= 1.25 ? ['p', '+', 'favorable'] : r > .8 ? ['e', '=', 'équilibré'] : r > .5 ? ['m', '−', 'défavorable'] : ['mm', '−−', 'très défavorable'];

/* ---------- accueil ---------- */
const picker1 = () => `<div class="fpick"><div class="fpg">${ao1Slugs().map(c => `<button class="fp" data-aoe1-main="${c}" title="${esc(C1(c).nom)}">${cico(c, 'fpf')}<span>${esc(C1(c).nom)}</span></button>`).join('')}</div></div>`;
const AO1_TOP = [['hittites', 'archers à +1 d’attaque, catapultes solides'], ['assyriens', 'cadence de tir des archers'], ['choson', 'rush de fantassins à hache, puis légionnaires'], ['yamato', 'cavalerie moins chère, eau'], ['carthaginois', 'hoplites et éléphants renforcés']];
function ao1Home() {
  const c = mesCivs1()[0], X = c && C1(c);
  return `${homeHead('aoe1')}
  <div class="hero"><div class="hl"><div class="card">
      <p class="lead">Choisis ta civ, prépare ton ouverture et retrouve les informations du tout premier Age of Empires en quelques secondes.</p>
      <div class="home-actions"><a class="btn primary" href="#/aoe1/civs">${icon('civs')}Explorer les civs</a><a class="btn" href="#/aoe1/bo">Choisir un build order</a></div></div>
    <div class="quick hq">
      ${tile('#/aoe1/apprendre', 'guide', 'Apprendre', 'Les bases, les versions, l’histoire')}
      ${tile('#/aoe1/encyclopedie', 'db', 'Encyclopédie', 'Unités, bâtiments, technos')}
      ${tile('#/aoe1/outils', 'target', 'Préparer une partie', 'Builds, contres et comparateurs')}
      ${tile('#/aoe1/sources', 'info', 'Sources et fiabilité', 'D’où viennent les infos, et ce qui manque')}
    </div></div>
    <div class="card minecard"><div class="mclabel">Ma civ</div>
      ${X ? `<a href="#/aoe1/civ/${c}" class="mchead">${cico(c, 'lg')}<div><h2 class="display" style="font-size:22px">${esc(X.nom)}</h2><span class="muted">${esc(X.focus)}</span></div></a>
        <p class="muted" style="margin:0 0 12px;font-size:14px">${esc(X.phrase)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn sm" href="#/aoe1/bo/${c}">Ses build orders</a><a class="btn sm" href="#/aoe1/civ/${c}/histoire">Son histoire</a></div>
        <div class="mclinks"><details class="chg"><summary>Changer de civ principale</summary>${picker1()}</details></div>`
      : `<p style="margin:6px 0 10px;font-size:14px">Épingle ta civ pour la retrouver ici et dans le menu.</p><details class="home-pick"><summary class="btn">Choisir ma civ</summary>${picker1()}</details>`}
    </div></div>
  <div class="sec-title"><h2>En ce moment</h2><a href="#/aoe1/versions">Quelle version jouer ? →</a></div>
  <div class="patchband"><div><span class="pill acc">Return of Rome ${esc(O1.base.maj.nom)}</span><b>Données du ${fmtDate(O1.base.maj.date)}</b></div><ul><li>Tout le site suit Return of Rome, le premier Age of Empires jouable dans AoE II: Definitive Edition : 17 civs, dont les Lac Viet.</li><li>Les mises à jour sorties depuis, jusqu’au 22 septembre 2026, corrigent des bugs mais ne changent pas l’équilibrage.</li></ul></div>
  <div class="metagrid">
    <div class="card ladder"><h3>Les civs qu’un guide conseille <small>avis d’auteur, pas une statistique</small></h3>
      ${AO1_TOP.map(([s, t], i) => `<a class="l1" href="#/aoe1/civ/${s}">${cico(s, 'sm')}<div><b>${i + 1}. ${esc(C1(s).nom)}</b><p>${t}</p></div></a>`).join('')}
      <p class="src">Classement de eartahhj, <a href="https://www.gaminghouse.community/en/guides-tutorials-1003/aoe2-ror-best-civilizations-166" target="_blank" rel="noopener">Gaming House ↗</a>, mai 2023, relu en janvier 2025. L’auteur note lui-même que les frondeurs renforcés ont depuis pénalisé Hittites et Assyriens. Aucun site ne publie de taux de victoire fiable pour ce jeu, donc il n’y en a pas ici.</p></div>
    <div class="card trend"><h3>Un plan par moment de la partie <small>tirés de guides publiés</small></h3>
      ${O1.bo.cats.map(([k, n, t]) => { const l = O1.bo.bo.filter(b => b.cat === k); return `<a class="l1" href="#/aoe1/bo/${k}"><span class="mi bat">${icon({ eco: 'up', outil: 'helmet', bronze: 'castle', fer: 'starf', eau: 'compass' }[k])}</span><div><b>${n} <small class="muted">${l.length}</small></b><p>${t}</p></div></a>`; }).join('')}</div>
  </div>`;
}

/* ---------- civilisations ---------- */
const O1_STYLES = [['tir', 'Archers', /archer/i], ['inf', 'Infanterie', /infanterie|hoplite|phalange|épée/i], ['cav', 'Montés', /char|cavalerie|chameau|monté/i], ['ele', 'Éléphants', /éléphant/i], ['siege', 'Siège', /siège|catapulte/i], ['eau', 'Marine', /mari|mer/i], ['eco', 'Économie', /économie|commerce|bois|défense|production/i]];
const cCard1 = c => { const X = C1(c), n = ao1Bo(c).length; return `<a class="gcard" href="#/aoe1/civ/${c}"><div class="gc" style="background-image:url(${art1(c)})">${n ? `<span class="dot">${n} plan${n > 1 ? 's' : ''}</span>` : ''}${cico(c, 'gf1')}</div><div class="gb"><b>${esc(X.nom)}</b><p>${esc(X.focus)}</p></div></a>`; };
function ao1Civs(st) {
  const S = O1_STYLES.find(x => x[0] === st), l = ao1Slugs().filter(c => !S || S[2].test(C1(c).focus));
  return `<h1 style="font-size:34px">Civilisations</h1><p class="lead">Toutes les civs partagent les mêmes unités : pas d’unité unique ici. Ce qui change, ce sont les bonus, et surtout ce qui <b>manque</b> à chacune.</p>
  <div class="filters"><a class="chip ${S ? '' : 'on'}" href="#/aoe1/civs">Toutes (${ao1Slugs().length})</a>${O1_STYLES.map(([k, n]) => `<a class="chip ${k === st ? 'on' : ''}" href="#/aoe1/civs/${k}">${n}</a>`).join('')}</div>
  <div class="gallery aomg c1g">${l.map(cCard1).join('')}</div>`;
}
const C1_TABS = [['apercu', 'Aperçu'], ['histoire', 'Histoire'], ['bo', 'Build orders'], ['unites', 'Unités'], ['batiments', 'Bâtiments'], ['technos', 'Technologies']];
async function ao1Civ(c, tab = 'apercu') {
  const X = C1(c); if (!X) return ao1404();
  if (!C1_TABS.some(t => t[0] === tab)) tab = 'apercu';
  const mine = mesCivs1(), bos = ao1Bo(c);
  const head = `<div class="cover"><i style="background-image:url(${art1(c)})"></i></div><div class="civhead">${cico(c, 'lg')}<div><h1>${esc(X.nom)}</h1>
      <div class="meta">${enTag(X.en, X.nom)}<span class="pill acc">${esc(X.focus)}</span><span class="pill">${esc(X.periode)}</span></div></div>
    <div class="acts">${mine[0] === c ? `<span class="pill">${icon('star')}Ma civ principale</span><button class="btn sm" data-aoe1-pin="${c}">Retirer</button>` : mine.includes(c) ? `<button class="btn sm" data-aoe1-main="${c}">${icon('star')}Mettre en principale</button><button class="btn sm" data-aoe1-pin="${c}">Retirer</button>` : `<button class="btn sm" data-aoe1-pin="${c}">${icon('star')}Ajouter à mes civs</button>`}</div></div>
    <nav class="tabs">${C1_TABS.map(([k, l]) => `<a href="#/aoe1/civ/${c}${k === 'apercu' ? '' : '/' + k}" class="${k === tab ? 'on' : ''}">${l}${k === 'bo' ? ` (${bos.length})` : ''}</a>`).join('')}</nav>`;
  if (tab === 'histoire') return head + await civHistoire1(c);
  if (tab === 'bo') return head + boCiv1(c);
  const k = { unites: 'u', batiments: 'b', technos: 't' }[tab];
  if (k) {
    const all = ao1Ids(k), non = all.filter(id => !ao1A(c, id));
    return head + `<p class="lead" style="margin-top:0">Ce que ${esc(X.nom)} peut ${{ u: 'former', b: 'construire', t: 'rechercher' }[k]}, à l’âge où ça se débloque.</p>${byAge1(all.filter(id => ao1A(c, id)))}
      <div class="sec-title"><h2>${hic('down', 'bad')}Absent chez cette civ</h2><span class="muted" style="font-size:13px">${non.length}</span></div>${non.length ? `<div class="dbgrid off1">${non.map(id => dbi1(id, O1_AGES[O1.o[id].a])).join('')}</div>` : '<p class="muted">Rien ne manque.</p>'}`;
  }
  const touche = ids => ids.length ? `<span class="sics">${ids.slice(0, 6).map(id => `<a href="#/aoe1/e/${id}" title="${esc(O1.o[id].n)}">${ico1(id, 'sm')}</a>`).join('')}</span>` : '';
  /* lignes d'unités : jusqu'où va la civ */
  const lig = O1.lignes.filter(l => O1.o[l[0]].k === 'u').map(l => { const a = l.filter(id => ao1A(c, id)); return [l, a]; });
  const seules = ao1Ids('u').filter(id => !O1.lignes.some(l => l.includes(id)) && id !== 'villager').map(id => [[id], ao1A(c, id) ? [id] : []]);
  const rang = ([l, a]) => `<tr><td>${chain1(l)}</td><td>${a.length ? `<b>${esc(O1.o[a.at(-1)].n)}</b>` : '<span class="muted">absente</span>'}</td><td><span class="ev ${a.length === l.length ? 'p' : a.length ? 'e' : 'm'}">${a.length === l.length ? 'Complète' : a.length ? `${a.length} sur ${l.length}` : 'Non'}</span></td></tr>`;
  const ordre = [...lig, ...seules].sort((x, y) => O1.o[x[0][0]].i - O1.o[y[0][0]].i);
  const nt = ao1Ids('t').filter(id => !ao1A(c, id) && !id.endsWith('-recherche'));
  return head + `<div class="layout"><div>
    <p class="lead" style="margin-top:0"><b>${esc(X.phrase)}</b></p>
    <div class="sec-title"><h2>${hic('up', 'good')}Ses bonus</h2></div><div class="card"><ul class="list b1">${X.plus.map(([t, ids]) => `<li class="fb"><span>${bonusTxt(t)}</span>${touche(ids)}</li>`).join('')}</ul></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Points forts</h3><ul class="list">${X.forces.map(t => `<li class="fb"><span>${txt1(t)}</span></li>`).join('')}</ul></div>
    <div class="card"><h3>Points faibles</h3><ul class="list">${X.faibles.map(t => `<li class="fb bad"><span>${txt1(t)}</span></li>`).join('')}</ul></div></div>
    <div class="sec-title"><h2>${hic('target')}Plan de jeu par âge</h2><a href="#/aoe1/bo/${c}">Ses build orders →</a></div>
    <div class="steps">${X.plan.map((t, i) => `<div class="step plan1"><div class="when"><b>${['Outil', 'Bronze', 'Fer'][i]}</b></div><div class="stx"><span>${txt1(t)}</span></div><span class="sics">${ics1(t)}</span></div>`).join('')}</div>
    <p class="src">Conseils écrits pour ce site à partir des bonus et de l’arbre de la civ. Quand un guide est mentionné, il est cité dans les build orders.</p>
    <div class="sec-title"><h2>${hic('helmet')}Jusqu’où vont ses unités</h2></div><div class="tw"><table class="lig1t"><tr><th>Ligne</th><th>Dernier palier</th><th>État</th></tr>${ordre.map(rang).join('')}</table></div>
    <div class="sec-title"><h2>${hic('down', 'bad')}Technologies qui lui manquent</h2><span class="muted" style="font-size:13px">${nt.length} sur ${ao1Ids('t').filter(id => !id.endsWith('-recherche')).length}</span></div><div class="dbgrid off1">${nt.map(id => dbi1(id)).join('')}</div>
  </div><aside class="aside">
    <div class="card"><h3>Bonus d’équipe</h3><p style="margin:0">${esc(X.equipe)}.</p><p class="muted fine">Profite aussi à tes alliés.</p></div>
    <div class="card"><h3>Build orders</h3>${bos.length ? bos.map(b => `<a class="elink" href="#/aoe1/bo/${b.id}">${esc(b.nom)}</a>`).join('<br>') : '<p class="muted" style="margin:0">Aucun guide publié trouvé pour cette civ. Les départs économiques restent valables.</p>'}</div>
    <div class="card"><h3>Dans l’Histoire</h3><p style="margin:0 0 10px">${esc(X.periode)}</p><a class="btn sm" href="#/aoe1/civ/${c}/histoire">Comprendre cette civ</a></div>
    <div class="card"><h3>Comparer</h3><p style="margin:0 0 10px">Bonus et arbre côte à côte avec une autre civ.</p><a class="btn sm" href="#/aoe1/comparer/civs/${c}">Comparer</a></div>
  </aside></div>`;
}

/* ---------- build orders ---------- */
const vieux1 = b => !b.maj || b.jeu !== 'ror' || (new Date(O1.bo.maj) - new Date(b.maj)) / 864e5 > 365;
const pill1 = b => `${b.date ? '' : '<span class="pill warn">Guide non daté</span>'}${b.date && vieux1(b) ? '<span class="pill warn">À revérifier</span>' : ''}<span class="pill">${esc(b.jeu === 'og' ? 'Jeu d’origine' : O1.bo.jeux[b.jeu])}</span>${b.pas ? '<span class="pill acc">Pas à pas</span>' : ''}`;
function boBody1(b) {
  const S = O1.bo.sources[b.src]; let age = 0;
  return `${b.att ? `<div class="callout">${esc(b.att)}</div>` : ''}<div class="steps" style="margin-top:10px">${b.e.map((s, i) => { const bar = s.a !== age ? `<div class="agebar">${O1_AGES[age = s.a]}</div>` : ''; const ic = ics1(s.t);
      return `${bar}<div class="step ${s.cle ? 'cle' : ''}"><div class="when"><b>${i + 1}</b></div><div class="stx"><span>${s.q ? `<b>${esc(s.q)}</b> · ` : ''}${txt1(s.t)}</span>${ic ? `<span class="sics">${ic}</span>` : ''}</div></div>`; }).join('')}</div>
    ${b.contre ? `<div class="callout" style="margin-top:12px"><b>Ce qui l’arrête</b> ${esc(b.contre)}</div>` : ''}
    ${b.civs.length ? `<h3 style="margin:16px 0 8px;font-size:15px">Avec quelles civs</h3><div class="exs">${b.civs.map(cLink1).join('')}</div>` : ''}
    <p class="bosrc">${icon('ext')}D’après ${esc(S.auteur)}, sur <a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(S.site)} ↗</a>, résumé et traduit. ${b.date ? `Publié le ${fmtDate(b.date)}${b.maj ? `, mis à jour le ${fmtDate(b.maj)}` : ''}.` : 'La page ne donne pas de date.'}</p>`;
}
const boAcc1 = (l, open = true) => `<div class="bolist">${l.map((b, i) => `<details class="boacc" ${i || !open ? '' : 'open'} id="bo-${b.id}"><summary><div class="bs-l">${pill1(b)}</div><h3>${esc(b.nom)}</h3><p>${esc(b.but)}</p><span class="chev">${icon('down')}</span></summary><div class="boin">${boBody1(b)}</div></details>`).join('')}</div>`;
function boCiv1(c) {
  const l = ao1Bo(c), eco = O1.bo.bo.filter(b => b.cat === 'eco');
  return `${l.length ? `<p class="lead" style="margin-top:0">Les plans que les guides associent à cette civ, ou que ses bonus favorisent.</p>${boAcc1(l)}` : `<div class="card"><h2 style="font-size:18px">Pas de build sourcé pour cette civ</h2><p style="margin:0">Je n’ai trouvé aucun guide publié qui parle de ${esc(C1(c).nom)} en particulier. Plutôt que d’en inventer un, je te laisse les départs communs ci-dessous et le plan par âge de sa fiche.</p></div>`}
    <div class="sec-title"><h2>Départs économiques, pour toutes les civs</h2></div>${boAcc1(eco, false)}`;
}
function ao1BO(x) {
  const B = O1.bo.bo.find(b => b.id === x), K = O1.bo.cats.find(k => k[0] === x);
  if (B) return head1(B.civs[0] || 'hub', 'Build order · ' + O1.bo.cats.find(k => k[0] === B.cat)[1], esc(B.nom), esc(B.but)) + `<div class="bs-l" style="margin:16px 0 12px">${pill1(B)}</div>${boBody1(B)}
    <div class="sec-title"><h2>Dans la même famille</h2></div><div class="hits">${O1.bo.bo.filter(b => b.cat === B.cat && b !== B).map(b => `<a class="hit" href="#/aoe1/bo/${b.id}"><span class="mi bat">${icon('bo')}</span><span class="ht"><b>${esc(b.nom)}</b><small>${esc(b.but)}</small></span></a>`).join('')}</div>`;
  if (x && C1(x)) return head1(x, 'Build orders', esc(C1(x).nom), esc(C1(x).focus), cico(x, 'lg')) + `<div style="height:16px"></div>` + boCiv1(x) + `<p style="margin-top:18px"><a class="btn" href="#/aoe1/civ/${x}">Fiche complète →</a></p>`;
  if (x && !K) return ao1404();
  const cats = K ? [K] : O1.bo.cats;
  return `<h1 style="font-size:34px">Build orders</h1><p class="lead">${O1.bo.bo.length} plans tirés de guides publiés, avec l’auteur, le lien et la date. « Pas à pas » : le guide donne l’ordre des villageois. Les autres décrivent la stratégie sans la minuter.</p>
    <div class="filters"><a class="chip ${K ? '' : 'on'}" href="#/aoe1/bo">Tous</a>${O1.bo.cats.map(([k, n]) => `<a class="chip ${k === x ? 'on' : ''}" href="#/aoe1/bo/${k}">${n}</a>`).join('')}</div>
    ${cats.map(([k, n, t]) => `<div class="sec-title"><h2>${n}</h2><span class="muted" style="font-size:13px">${t}</span></div><div class="grid g2 bo1">${O1.bo.bo.filter(b => b.cat === k).map(b => `<a class="card" href="#/aoe1/bo/${b.id}"><div class="bs-l">${pill1(b)}</div><h3>${esc(b.nom)}</h3><p>${esc(b.but)}</p><div class="exs">${b.civs.length ? b.civs.map(c => `<span title="${esc(C1(c).nom)}">${cico(c, 'sm')}</span>`).join('') : '<span class="muted" style="font-size:13px">Toutes les civs</span>'}</div></a>`).join('')}</div>`).join('')}
    <div class="sec-title"><h2>Par civ</h2></div><div class="exs">${ao1Slugs().map(c => `<a class="glink ${ao1Bo(c).length ? '' : 'off1'}" href="#/aoe1/bo/${c}">${cico(c, 'sm')}${esc(C1(c).nom)} <small class="muted">${ao1Bo(c).length || 'aucun'}</small></a>`).join('')}</div>`;
}

/* ---------- contres ---------- */
function ao1Contres(age = '3', mode) {
  const nb = mode === 'nombre', a = [2, 3, 4].includes(+age) ? +age : 3, last = id => !O1.lignes.some(l => l.includes(id) && l.slice(l.indexOf(id) + 1).some(n => O1.o[n].a <= a));
  const U = ao1Ids('u').filter(id => guerre1(id) && O1.o[id].a <= a && last(id)).sort((x, y) => O1.o[x].i - O1.o[y].i);
  return `<h1 style="font-size:34px">Tableau des contres</h1><p class="lead">Lis la ligne : que vaut cette unité contre celle de la colonne, <b>${nb ? 'à nombre égal' : 'à dépense égale'}</b> ?</p>
  <div class="filters">${[2, 3, 4].map(n => `<a class="chip ${n === a ? 'on' : ''}" href="#/aoe1/contres/${n}${nb ? '/nombre' : ''}">${O1_AGES[n]}</a>`).join('')}<span class="sep1"></span><a class="chip ${nb ? '' : 'on'}" href="#/aoe1/contres/${a}">À dépense égale</a><a class="chip ${nb ? 'on' : ''}" href="#/aoe1/contres/${a}/nombre">À nombre égal</a></div>
  <div class="ctmx"><table><tr><th class="cn">Attaquant</th>${U.map(id => `<th><a href="#/aoe1/e/${id}">${ico1(id, 'sm')}<small>${esc(O1.o[id].n)}</small></a></th>`).join('')}</tr>
    ${U.map(x => `<tr><th class="rn"><a href="#/aoe1/e/${x}">${ico1(x, 'sm')}<span>${esc(O1.o[x].n)}</span></a></th>${U.map(y => { if (x === y) return '<td class="na">·</td>'; const d = duel1(x, y, nb), v = V1(d.r); return `<td class="v-${v[0]}" title="${esc(O1.o[x].n)} contre ${esc(O1.o[y].n)} : ${v[2]}${d.fuit > 0 ? ', et peut reculer en tirant' : d.fuit < 0 ? ', mais la cible peut reculer en tirant' : ''}">${v[1]}${d.fuit > 0 ? '<sup>›</sup>' : ''}</td>`; }).join('')}</tr>`).join('')}</table></div>
  <div class="ctleg"><span class="v-pp">++</span>très favorable<span class="v-p">+</span>favorable<span class="v-e">=</span>équilibré<span class="v-m">−</span>défavorable<span class="v-mm">−−</span>très défavorable<span>›</span>tire en reculant, donc souvent mieux que la note</div>
  <div class="callout" style="margin-top:14px">C’est un <b>calcul</b> maison à partir des chiffres du jeu, pas un résultat de parties : attaque, armures, bonus, vie, coût et tirs pendant l’approche. Il ne compte ni les améliorations, ni les bonus de civ, ni les dégâts de zone des éléphants et des chars à faux. « À dépense égale » compte l’or comme le reste : une unité sans or, comme le Char, est en vrai plus facile à remplacer. « À nombre égal » dit mieux ce qui se passe quand tout le monde a atteint sa limite de population.</div>
  <div class="sec-title"><h2>Hors tableau, mais décisifs</h2></div><div class="meca">
    ${[['priest', 'Prêtre', 'Le contre des unités chères et lentes : éléphants, centurions, hoplites. Les chars lui résistent, la vitesse et le tir le tuent.'], ['stone-thrower', 'Lanceur de pierre et catapultes', 'Dégâts de zone : ils effacent les paquets d’archers et d’hoplites. Ils meurent dès que la cavalerie arrive.'], ['ballista', 'Baliste et hélépole', 'Le siège contre les unités. Très fortes contre centurions et éléphants, avec peu de vie.'], ['watch-tower', 'Tours', 'Elles gênent les premiers rushs. Les frondeurs ont un bonus contre elles.']].map(([i, n, t]) => `<a class="mc" href="#/aoe1/e/${i}">${ico1(i)}<div><b>${n}</b><p>${t}</p></div></a>`).join('')}</div>`;
}

/* ---------- encyclopédie ---------- */
const O1_DB = [['unites', 'u'], ['batiments', 'b'], ['technos', 't']];
function ao1Rows(k, q = '') {
  const nq = searchNorm(q), l = ao1Ids(k).filter(id => { const x = O1.o[id]; return !nq || searchNorm(`${x.n} ${x.en} ${kind1(x)}`).includes(nq); });
  return l.length ? byAge1(l, id => { const n = ao1Slugs().filter(c => ao1A(c, id)).length; return dbi1(id, `${esc(k === 't' ? O1.o[id].d : kind1(O1.o[id]))}<em class="mgk only">${n === 17 ? 'Toutes les civs' : n + ' civs sur 17'}</em>`); }) : '<p class="muted">Rien ne correspond.</p>';
}
function ao1DB(type) {
  const [t, k] = O1_DB.find(x => x[0] === type) || O1_DB[0];
  return head1('hub', 'Base de données', 'Tout le contenu du jeu', `données de Return of Rome ${O1.base.maj.nom}`) + `<nav class="tabs" style="margin-top:12px">${O1_DB.map(([s, x]) => `<a href="#/aoe1/db/${s}" class="${s === t ? 'on' : ''}">${O1_T[x][1]} (${ao1Ids(x).length})</a>`).join('')}</nav>
    <div class="dbbar"><input type="search" placeholder="Filtrer : nom français, nom anglais, type…" data-aoe1q="${k}" aria-label="Filtrer"></div><div data-aoe1list>${ao1Rows(k)}</div>`;
}
const dps1 = x => x.at ? +(((x.at.m || 0) + (x.at.p || 0)) / x.rt).toFixed(1) : 0;
const stat1 = x => `<div class="stat"><div><b>${x.hp}</b>Points de vie</div>${x.at ? `<div><b>${(x.at.m || 0) + (x.at.p || 0)}</b>Attaque ${x.at.p ? 'perforante' : 'au contact'}</div><div><b>${fr1(x.rt)} s</b>Entre deux coups</div>` : ''}${x.r ? `<div><b>${x.rm ? x.rm + ' à ' : ''}${fr1(x.r)}</b>Portée</div>` : ''}<div><b>${x.ar.m}</b>Armure, contact</div><div><b>${x.ar.p}</b>Armure, perforant</div>${x.sp ? `<div><b>${fr1(x.sp)}</b>Vitesse</div>` : ''}<div><b>${fr1(x.los)}</b>Vue</div></div>`;
function ao1E(id) {
  const x = Object.hasOwn(O1.o, id || '') ? O1.o[id] : null; if (!x) return ao1404();
  const ont = ao1Slugs().filter(c => ao1A(c, id)), sans = ao1Slugs().filter(c => !ao1A(c, id)), ligne = O1.lignes.find(l => l.includes(id)), rang = ligne ? ligne.indexOf(id) : 0;
  const bonus = ao1Slugs().flatMap(c => C1(c).plus.filter(p => p[1].includes(id)).map(p => [c, p[0]]));
  let body = '';
  if (x.k === 't') body = `<div class="sec-title"><h2>Coût</h2></div>${cost1(x.c)}`;
  else {
    const plus = Object.entries(x.at || {}).filter(([c]) => O1_CL[c]).sort((a, b) => b[1] - a[1]);
    body = `<div class="sec-title"><h2>Statistiques de base</h2><span class="muted" style="font-size:13px">sans amélioration ni bonus de civ</span></div>${cost1(x.c)}${stat1(x)}
      ${plus.length ? `<div class="wp"><b>Bonus</b>${plus.map(([c, n]) => ` · <em>+${n} contre ${O1_CL[c]}</em>`).join('')}</div>` : ''}
      ${x.ar.cav ? `<p class="muted fine">Son armure annule ${x.ar.cav} points des bonus contre les unités montées.</p>` : ''}${x.ar.arc < 0 ? '<p class="muted fine">Prend 2 dégâts de plus des attaques contre les archers.</p>' : ''}${x.z ? '<p class="muted fine">Touche aussi ce qui se trouve autour de la cible.</p>' : ''}`;
  }
  if (ligne) body += `<div class="sec-title"><h2>${hic('up')}Sa ligne d’amélioration</h2></div><div class="steps">${ligne.map((l, i) => { const y = O1.o[l]; return `<a class="step up1 ${l === id ? 'cle' : ''}" href="#/aoe1/e/${l}">${ico1(l)}<div class="stx"><span><b>${esc(y.n)}</b> <span class="muted">${O1_AGES[y.a]}</span></span></div>${i || y.uc ? `<span>${cost1(y.uc)}</span>` : '<span class="muted" style="font-size:13px">sans amélioration</span>'}</a>`; }).join('')}</div>`;
  if (guerre1(id)) {
    const a = x.a, last = y => O1.o[y].a <= Math.max(a, 2) + 0 && !O1.lignes.some(l => l.includes(y) && l.slice(l.indexOf(y) + 1).some(n => O1.o[n].a <= Math.max(a, 2)));
    const d = ao1Ids('u').filter(y => y !== id && guerre1(y) && last(y) && !ligne?.includes(y)).map(y => [y, duel1(id, y)]).sort((p, q) => q[1].r - p[1].r);
    const li = ([y, D]) => { const v = V1(D.r); return dbi1(y, `<em class="mgk v-${v[0]} vt1">${v[1]}</em> ${D.coups} coup${D.coups > 1 ? 's' : ''} pour l’abattre${D.fuit > 0 ? ', tire en reculant' : D.fuit < 0 ? ', la cible peut reculer' : ''}`); };
    const bons = d.filter(p => p[1].r >= 1.25).slice(0, 5), durs = d.filter(p => p[1].r <= .8).slice(-5).reverse();
    body += `<div class="sec-title"><h2>${hic('vs')}À dépense égale, à la même époque</h2><a href="#/aoe1/contres/${Math.max(2, a)}">Tout le tableau →</a></div><div class="grid g2"><div class="card"><h3>Il prend l’avantage sur</h3>${bons.length ? `<div class="uql">${bons.map(li).join('')}</div>` : '<p class="muted" style="margin:0">Personne nettement.</p>'}</div><div class="card"><h3>Il a du mal contre</h3>${durs.length ? `<div class="uql">${durs.map(li).join('')}</div>` : '<p class="muted" style="margin:0">Personne nettement.</p>'}</div></div>
      <p class="src">Calcul maison, sans amélioration ni bonus de civ. Les prêtres et le siège n’y figurent pas.</p><p><a class="btn" href="#/aoe1/comparer/${id}">Comparer avec une autre unité →</a></p>`;
  }
  if (x.k === 'b') { const l = Object.keys(O1.o).filter(y => O1.o[y].by === id).sort((p, q) => O1.o[p].k < O1.o[q].k ? 1 : O1.o[p].k > O1.o[q].k ? -1 : O1.o[p].i - O1.o[q].i); if (l.length) body += `<div class="sec-title"><h2>Ce qu’on y fait</h2></div>${byAge1(l)}`; }
  const lieu = x.by && O1.o[x.by];
  return head1(ont.length < 17 && ont[0] || 'hub', `Encyclopédie · ${O1_T[x.k][0]}`, esc(x.n), `${kind1(x)} · ${id.endsWith('-age') ? 'se lance à l’' : 'dès l’'}${O1_AGES[x.a].replace('Âge', 'âge')}`, ico1(id, 'lg')) +
    `<div class="layout" style="margin-top:18px"><div><div class="aomline">${enTag(x.en, x.n)}${lieu ? `<span class="muted">${x.k === 't' ? 'Se recherche dans' : 'Se forme dans'} : <a class="elink" href="#/aoe1/e/${x.by}">${esc(lieu.n)}</a></span>` : ''}</div><p class="lead" style="margin-top:8px">${esc(x.d)}</p>${body}</div>
    <aside class="aside">${bonus.length ? `<div class="card"><h3>Meilleur chez</h3>${bonus.map(([c, t]) => `<div class="bc1">${cLink1(c)}<p>${esc(t)}.</p></div>`).join('')}</div>` : ''}
      <div class="card"><h3>${sans.length ? `Absent chez ${sans.length} civ${sans.length > 1 ? 's' : ''}` : 'Disponible partout'}</h3>${sans.length ? `<div class="exs">${sans.map(cLink1).join('')}</div>` : '<p style="margin:0">Les 17 civs l’ont.</p>'}</div>
      ${sans.length ? `<div class="card"><h3>Disponible chez ${ont.length}</h3><div class="exs">${ont.map(cLink1).join('')}</div></div>` : ''}</aside></div>`;
}

/* ---------- comparateurs ---------- */
function ao1Comparer(a, b, c) {
  const tabs = k => `<nav class="tabs"><a href="#/aoe1/comparer" class="${k === 'u' ? 'on' : ''}">Deux unités</a><a href="#/aoe1/comparer/civs" class="${k === 'c' ? 'on' : ''}">Deux civs</a></nav>`;
  if (a === 'civs') return cmpCivs1(b, c, tabs('c'));
  const U = ao1Ids('u'); if (!U.includes(a)) a = 'hoplite'; if (!U.includes(b)) b = a === 'cavalry' ? 'hoplite' : 'cavalry';
  const opt = s => [1, 2, 3, 4].map(g => `<optgroup label="${O1_AGES[g]}">${U.filter(id => O1.o[id].a === g).sort((x, y) => O1.o[x].n.localeCompare(O1.o[y].n, 'fr')).map(id => `<option value="${id}" ${id === s ? 'selected' : ''}>${esc(O1.o[id].n)}</option>`).join('')}</optgroup>`).join('');
  const X = O1.o[a], Y = O1.o[b];
  const row = (l, f, dir = 1) => { const x = f(X), y = f(Y); return `<tr><td>${l}</td>${[[x, y], [y, x]].map(([m, o]) => `<td class="${m !== o && m != null && o != null && (m > o) === (dir > 0) ? 'win' : ''}">${m == null ? '-' : fr1(m)}</td>`).join('')}</tr>`; };
  const D = X.at && Y.at && a !== b && [duel1(a, b), duel1(b, a)], v = D && V1(D[0].r);
  const terre = guerre1(a) && guerre1(b);
  return `<h1 style="font-size:34px">Comparateur</h1>${tabs('u')}
  <div class="picker"><label>Unité 1<select data-aoe1cmp="a">${opt(a)}</select></label>${boutonInverser(`#/aoe1/comparer/${b}/${a}`, 'les deux unités')}<label>Unité 2<select data-aoe1cmp="b">${opt(b)}</select></label></div>
  <div class="tw" style="margin-top:16px"><table class="cmpt"><tr><th></th>${[a, b].map(id => `<th><a class="mcell" href="#/aoe1/e/${id}">${ico1(id)}<span><b>${esc(O1.o[id].n)}</b><small>${O1_AGES[O1.o[id].a]}</small></span></a></th>`).join('')}</tr>
    <tr><td>Coût</td><td>${cost1(X.c, false)}</td><td>${cost1(Y.c, false)}</td></tr>${row('Formation (s)', u => u.c[4], -1)}${row('Points de vie', u => u.hp)}${row('Dégâts par seconde', dps1)}${row('Portée', u => u.r || 0)}${row('Armure, contact', u => u.ar.m)}${row('Armure, perforant', u => u.ar.p)}${row('Vitesse', u => u.sp || 0)}${row('Vue', u => u.los)}
    ${D ? `<tr><td>Dégâts par coup sur l’autre</td>${[[X, Y], [Y, X]].map(([m, o]) => `<td>${dmg1(m, o)}</td>`).join('')}</tr><tr><td>Coups pour l’abattre</td>${D.map((d, i) => `<td class="${d.coups < D[1 - i].coups ? 'win' : ''}">${d.coups}</td>`).join('')}</tr><tr><td>Temps pour l’abattre (s)</td>${D.map((d, i) => `<td class="${d.t < D[1 - i].t ? 'win' : ''}">${fr1(+d.t.toFixed(1))}</td>`).join('')}</tr>` : ''}</table></div>
  ${D && terre ? `<div class="callout" style="margin-top:14px"><b>À dépense égale</b>, c’est <b>${v[2]}</b> pour ${esc(X.n)}${D[0].fuit > 0 ? ', qui peut en plus reculer en tirant' : D[0].fuit < 0 ? ', et l’autre peut reculer en tirant' : ''}.</div>` : ''}
  <p class="muted fine">Valeurs de base, sans amélioration ni bonus de civ.${terre ? ' Le verdict est un calcul, pas une simulation : terrain, placement et dégâts de zone n’y sont pas.' : ''}</p>`;
}
function cmpCivs1(a, b, tabs) {
  if (!C1(a)) a = mesCivs1()[0] || 'romains'; if (!C1(b)) b = a === 'grecs' ? 'romains' : 'grecs';
  const X = C1(a), Y = C1(b), opt = s => ao1Slugs().map(c => `<option value="${c}" ${c === s ? 'selected' : ''}>${esc(C1(c).nom)}</option>`).join('');
  const seul = (c, d) => Object.keys(O1.o).filter(id => ao1A(c, id) && !ao1A(d, id) && !id.endsWith('-recherche'));
  const col = (c, d) => { const Z = C1(c), l = seul(c, d); return `<div class="card">${cLink1(c)}<p style="margin:10px 0"><b>${esc(Z.phrase)}</b></p><h3>Bonus</h3><ul class="list">${Z.plus.map(p => `<li class="fb"><span>${bonusTxt(p[0])}</span></li>`).join('')}</ul><h3 style="margin-top:14px">Bonus d’équipe</h3><p style="margin:0">${esc(Z.equipe)}.</p>
    ${['u', 'b', 't'].map(k => { const m = l.filter(id => O1.o[id].k === k); return m.length ? `<h3 style="margin-top:14px">${O1_T[k][1]} que l’autre n’a pas <small class="muted">${m.length}</small></h3><div class="uql">${m.map(id => dbi1(id, O1_AGES[O1.o[id].a])).join('')}</div>` : ''; }).join('')}</div>`; };
  return `<h1 style="font-size:34px">Comparateur</h1>${tabs}
  <div class="picker"><label>Civ 1<select data-aoe1cmpc="a">${opt(a)}</select></label>${boutonInverser(`#/aoe1/comparer/civs/${b}/${a}`)}<label>Civ 2<select data-aoe1cmpc="b">${opt(b)}</select></label></div>
  <div class="grid g2" style="margin-top:16px">${col(a, b)}${a === b ? '<div class="card"><p class="muted" style="margin:0">Choisis une deuxième civ.</p></div>' : col(b, a)}</div>
  <p class="muted fine">Aucun taux de victoire entre civs n’est publié pour ce jeu : à toi de lire les écarts.</p>`;
}

/* ---------- histoire ---------- */
const histMd1 = c => O1.hist[c] ||= fetch(`data/aoe1/histoire/${c}.md`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(`histoire ${c} : ${r.status}`); return r.text(); }).catch(e => { delete O1.hist[c]; throw e; });
const guide1 = c => O1.guide[c] ||= getJSON(`data/aoe1/histoire/cles/${c}.json`).catch(() => { delete O1.guide[c]; return null; }); // le récit s'affiche quand même
const refMd1 = t => t.replace(REFO, (_, n, id) => O1.o[id] ? `[${n}](#/aoe1/e/${id})` : n);
const an1 = y => y < 0 ? `${-y} av. J.-C.` : String(y);
async function civHistoire1(c) {
  const X = C1(c), [t, g] = await Promise.all([histMd1(c), guide1(c)]);
  const [, sources = ''] = t.match(/^sources: (.*)$/m) || [];
  const rep = `<dl><dt>Période</dt><dd>${esc(X.periode)}</dd><dt>Centre</dt><dd>${esc(X.cap[0])}</dd></dl><p class="src">À lire sur Wikipédia : ${esc(sources).replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g, '<a class="txt" href="$2" target="_blank" rel="noopener">$1</a>')}.</p>`;
  return mdHist(refMd1(t.replace(/^sources: .*\n+/m, '')), g ? sectionsHist(g, a => [`#/aoe1/civ/${a.civ}/histoire`, C1(a.civ).nom]) : {}, rep);
}
function ao1Histoire(c) {
  if (c) return C1(c) ? ao1Civ(c, 'histoire') : ao1404();
  const lo = -3500, hi = 750, pos = y => ((y - lo) / (hi - lo) * 100).toFixed(2) + '%';
  const l = ao1Slugs().sort((a, b) => C1(a).per[0] - C1(b).per[0]);
  return head1('hub', 'Apprendre', 'Histoire des civs', 'Près de quatre mille ans séparent Sumer du Yamato. Le jeu les fait se battre, l’Histoire non.') + `
  <div class="sec-title"><h2>Choisis une civ</h2></div><div class="gallery aomg c1g">${l.map(x => `<a class="gcard" href="#/aoe1/civ/${x}/histoire"><div class="gc" style="background-image:url(${art1(x)})">${cico(x, 'gf1')}</div><div class="gb"><b>${esc(C1(x).nom)}</b><p>${esc(C1(x).periode)}</p></div></a>`).join('')}</div>
  <div class="sec-title"><h2>Qui a vécu en même temps ?</h2></div><div class="card frise1"><div class="fr1h">${[-3000, -2000, -1000, 0].map(y => `<span style="left:${pos(y)}">${y ? `${-y}<em> av. J.-C.</em>` : 'an 1'}</span>`).join('')}</div>
    ${l.map(x => { const [a, b] = C1(x).per; return `<a class="fr1" href="#/aoe1/civ/${x}/histoire"><b>${cico(x, 'sm')}${esc(C1(x).nom)}</b><span class="frb">${[-3000, -2000, -1000, 0].map(y => `<u style="left:${pos(y)}"></u>`).join('')}<i style="left:${pos(a)};width:${((b - a) / (hi - lo) * 100).toFixed(2)}%"></i></span><small>${b < 0 ? -a : an1(a)} à ${an1(b)}</small></a>`; }).join('')}</div>
  <p class="src">Dates arrondies, celles de la période que le jeu représente. Beaucoup sont discutées : chaque page le précise.</p>`;
}

/* ---------- apprendre, outils, sources ---------- */
const mc1 = (id, t, d) => `<a class="mc" href="#/aoe1/e/${id}">${ico1(id)}<div><b>${t}</b><p>${d}</p></div></a>`;
function ao1Bases() {
  const passage = (id, bat) => { const x = O1.o[id]; return `<tr><td><a class="mcell" href="#/aoe1/e/${id}">${ico1(id, 'sm')}<b>${esc(x.n)}</b></a></td><td>${cost1(x.c)}</td><td>${bat}</td></tr>`; };
  return head1('hub', 'Apprendre', 'Les bases', 'Ce qu’il faut comprendre avant sa première partie, surtout si tu viens d’AoE IV.') + `
  <div class="sec-title"><h2>${hic('vs')}Ce qui change par rapport à AoE IV</h2></div><div class="card"><ul class="list">
    <li><span><b>Aucune unité unique, aucun landmark.</b> Toutes les civs piochent dans les mêmes 46 unités. La différence vient des bonus et des trous dans l’arbre.</span></li>
    <li><span><b>Quatre âges différents :</b> pierre, outil, bronze, fer. Pour avancer, il faut avoir bâti deux bâtiments de l’âge en cours.</span></li>
    <li><span><b>Pas d’éclaireur au départ.</b> Tes villageois explorent, ce qui coûte de la récolte.</span></li>
    <li><span><b>Le prêtre est une arme,</b> pas un porteur de reliques : il convertit les unités ennemies à distance.</span></li>
    <li><span><b>Le plafond de population pèse lourd.</b> Une maison ne donne que 4 places : prévois-en sans arrêt.</span></li></ul></div>
  <div class="sec-title"><h2>${hic('target')}Qui bat qui</h2><a href="#/aoe1/contres">Tableau des contres →</a></div><div class="meca">
    ${mc1('axeman', 'Hache, contre les montés', 'Bonus de 4 contre les unités montées dès l’âge de l’outil. Craint les archers.')}${mc1('slinger', 'Frondeur, contre les archers', 'Bonus de 3 contre les archers, les murs et les tours. Presque inutile au contact.')}${mc1('bowman', 'Archer, contre l’infanterie', 'Tue à distance et par-dessus les murs. Craint les frondeurs.')}
    ${mc1('cavalry', 'Cavalerie, contre l’infanterie', 'Bonus contre l’infanterie de caserne, rattrape les archers. Craint les chameliers et les hoplites.')}${mc1('camel-rider', 'Chamelier, contre les montés', 'Bonus de 8. Les chars et les éléphants de mêlée en absorbent la moitié.')}${mc1('hoplite', 'Hoplite, contre le corps à corps', 'Très solide mais lent. Craint les prêtres et tout ce qui tire en reculant.')}
    ${mc1('priest', 'Prêtre, contre le cher et le lent', 'Un éléphant converti, c’est un éléphant pour toi. Les chars lui résistent.')}${mc1('catapult', 'Catapulte, contre les paquets', 'Dégâts de zone et bâtiments rasés. À protéger de la cavalerie.')}</div>
  <div class="sec-title"><h2>${hic('up')}Passer d’un âge à l’autre</h2></div><div class="tw"><table><tr><th>Vers</th><th>Coût</th><th>Deux bâtiments parmi</th></tr>
    ${passage('tool-age', 'Puits de stockage, grenier, port, caserne')}${passage('bronze-age', 'Camp de tir, écurie, marché')}${passage('iron-age', 'Temple, siège du gouvernement, atelier de siège, académie')}</table></div>
  <p class="muted fine">L’ordre compte aussi : la caserne ouvre le camp de tir et l’écurie, le grenier ouvre le marché, le marché ouvre le temple et le siège du gouvernement.</p>
  <div class="sec-title"><h2>${hic('home')}Où déposer quoi</h2></div><div class="meca">${mc1('town-center', 'Forum', 'Accepte tout, comme d’habitude.')}${mc1('storage-pit', 'Puits de stockage', 'Bois, or, pierre, viande de chasse et poisson pêché à pied. Attaque et armures se développent ici.')}${mc1('granary', 'Grenier', 'Baies et fermes. Murs et tours se développent ici.')}${mc1('dock', 'Port', 'Le poisson des bateaux.')}</div>
  <div class="sec-title"><h2>${hic('bulb')}Les technologies à ne pas rater</h2></div><div class="meca">${mc1('wheel', 'Roue', 'Villageois 60 % plus rapides, et obligatoire pour les chars. Souvent la première du bronze.')}${mc1('woodworking', 'Menuiserie', 'Plus de bois et 1 de portée pour tout ce qui tire.')}${mc1('toolworking', 'Outillage', '2 d’attaque au corps à corps, pour 100 de nourriture.')}${mc1('nobility', 'Noblesse', '15 % de vie en plus pour les unités montées.')}${mc1('logistics', 'Logistique', 'L’infanterie de caserne ne prend plus qu’une demi-place.')}${mc1('ballistics', 'Balistique', 'Sans elle, les tirs ratent ce qui bouge.')}${mc1('alchemy', 'Alchimie', 'Dégâts en plus pour tout ce qui tire.')}${mc1('engineering', 'Ingénierie', '2 de portée pour le siège, sur terre et sur mer.')}</div>
  <div class="callout" style="margin-top:14px">Certaines améliorations finales en demandent une autre, d’après les guides de joueurs : le Fanatisme pour le Légionnaire, l’Aristocratie pour le Centurion, l’Artisanat évolué pour l’Hélépole, les Tactiques de siège pour la Catapulte lourde, l’Ingénierie pour le Mastodonte. Je ne l’ai pas vérifié dans les données du jeu.</div>
  <div class="sec-title"><h2>${hic('check')}Tes trois premières parties</h2></div><div class="card"><ul class="list"><li><span>Ne laisse jamais le Forum vide avant 20 villageois.</span></li><li><span>Pose le grenier contre les baies et le puits de stockage entre du bois et du gibier.</span></li><li><span>Suis le <a class="elink" href="#/aoe1/bo/bronze-carte-fermee">départ de base</a> sur carte fermée, puis un seul plan de l’âge du bronze.</span></li><li><span>Quand ça marche, ajoute une pression à l’âge de l’outil.</span></li></ul></div>
  <p class="src">Règles : textes du jeu et <a href="https://www.ageofempires.com/news/getting-started-with-return-of-rome/" target="_blank" rel="noopener">guide officiel de Return of Rome ↗</a>. Technologies : <a href="https://www.gaminghouse.community/en/guides-tutorials-1003/aoe2-ror-most-important-techs-upgrade-research-148" target="_blank" rel="noopener">Gaming House ↗</a>.</p>`;
}
const ao1Versions = () => head1('hub', 'Apprendre', 'Quelle version jouer ?', 'Le premier Age of Empires existe sous trois formes. Ce site en suit une.') + `
  <div class="tw" style="margin-top:18px"><table><tr><th>Version</th><th>Ce que c’est</th><th>Pour qui</th></tr>
    <tr><td><b>Return of Rome</b><br><span class="pill acc">Suivie ici</span></td><td>Extension d’AoE II: Definitive Edition sortie en mai 2023. Le jeu complet, avec les Lac Viet, les bonus d’équipe et le confort d’AoE II.</td><td>Le meilleur choix en solo, et la seule version que le studio met encore à jour.</td></tr>
    <tr><td><b>Definitive Edition</b></td><td>Remaster de 2018, 16 civs. Même base, équilibrage un peu différent, pas de Lac Viet.</td><td>Si tu l’as déjà. Les plans de ce site marchent, les chiffres peuvent différer.</td></tr>
    <tr><td><b>Jeu d’origine</b></td><td>1997, puis Rise of Rome en 1998.</td><td>Nostalgie. D’après les joueurs, il garde une vraie scène en Chine et au Vietnam.</td></tr></table></div>
  <div class="callout" style="margin-top:14px"><b>À savoir avant de te lancer en ligne</b> D’après les discussions du forum officiel, trouver une partie classée sur Return of Rome est difficile. Compte plutôt sur le solo, les amis ou les lobbys.</div>
  <div class="sec-title"><h2>Pourquoi celle-là</h2></div><div class="card"><ul class="list"><li><span>C’est la seule encore suivie : la dernière mise à jour repérée date du 22 septembre 2026.</span></li><li><span>Ses fichiers sont lisibles : coûts, statistiques et noms français viennent du jeu, pas d’un copier-coller de forum.</span></li><li><span>Elle contient toutes les civs des deux autres, plus une.</span></li></ul></div>`;
const ao1Apprendre = () => head1('hub', 'Apprendre', 'Apprendre à jouer', 'Les règles propres au premier Age of Empires, puis les civs et leur histoire.') + `<div class="quick" style="margin-top:18px">${tile('#/aoe1/bases', 'guide', 'Les bases', 'Âges, contres, dépôts, technologies clés')}${tile('#/aoe1/versions', 'info', 'Quelle version jouer', 'Return of Rome, Definitive Edition ou l’original')}${tile('#/aoe1/histoire', 'scroll', 'Histoire des civs', 'De Sumer au Yamato, avec carte et dates')}${tile('#/aoe1/bo', 'bo', 'Build orders', 'Des plans étape par étape')}${tile('#/aoe1/civs', 'civs', 'Choisir sa civ', 'Les 17, par style de jeu')}</div>`;
const ao1Outils = () => head1('hub', 'Stratégie', 'Préparer une partie', 'Choisis ton plan, vérifie tes contres.') + `<div class="quick" style="margin-top:18px">${tile('#/aoe1/bo', 'bo', 'Build orders', `${O1.bo.bo.length} plans sourcés`)}${tile('#/aoe1/contres', 'vs', 'Tableau des contres', 'Qui bat qui, à dépense égale')}${tile('#/aoe1/comparer', 'scale', 'Comparer deux unités', 'Statistiques et duel')}${tile('#/aoe1/comparer/civs', 'civs', 'Comparer deux civs', 'Bonus et arbre côte à côte')}</div>`;
const ao1Encyclo = () => head1('hub', 'Encyclopédie', 'Encyclopédie', 'Tout le contenu du jeu, tiré de ses fichiers de données.') + `<form class="psearch" data-qsearch style="margin-top:18px"><input name="q" type="search" placeholder="Une unité, une techno, une civ, en français ou en anglais…" aria-label="Rechercher dans l'encyclopédie"><button class="btn primary" type="submit">Chercher</button></form><div class="quick" style="margin-top:18px">${tile('#/aoe1/db/unites', 'helmet', 'Unités', `${ao1Ids('u').length}, avec contres et améliorations`)}${tile('#/aoe1/db/batiments', 'castle', 'Bâtiments', `${ao1Ids('b').length}, et ce qu’on y fait`)}${tile('#/aoe1/db/technos', 'bulb', 'Technologies', `${ao1Ids('t').length}, effet et coût`)}${tile('#/aoe1/civs', 'civs', 'Civilisations', 'Les 17, par style')}${tile('#/aoe1/histoire', 'scroll', 'Histoire', 'Ce que raconte chaque civ')}</div>`;
const ao1Plus = () => `<h1 style="font-size:30px">Plus</h1>${AO1_NAV.filter(([t]) => t && t !== 'Apprendre').map(([t, hub, items]) => `<div class="sec-title"><h2>${t}</h2>${hub ? `<a href="#/${hub}">Tout voir →</a>` : ''}</div><div class="hits">${items.map(([, h, ic, l]) => `<a class="hit" href="#/${h}"><span class="mi bat">${icon(ic)}</span><span class="ht"><b>${l}</b></span></a>`).join('')}</div>`).join('')}<div class="sec-title"><h2>Hub</h2></div><div class="hits"><a class="hit" href="#/jeux"><span class="mi bat">${icon('more')}</span><span class="ht"><b>Changer de jeu</b></span></a></div>`;
function ao1Sources() {
  const sans = ao1Slugs().filter(c => !ao1Bo(c).length), li = (ev, t, d) => `<tr><td><span class="ev ${ev[0]}">${ev[1]}</span></td><td><b>${t}</b></td><td>${d}</td></tr>`;
  const S = ['p', 'Sourcé'], M = ['e', 'À nuancer'], N = ['m', 'Manquant'], n = f => O1.bo.bo.filter(f).length;
  return `<h1 style="font-size:34px">Sources et fiabilité</h1><p class="lead">Ce qui est solide, ce qui l’est moins, et ce qui manque.</p>
  <div class="tw"><table><tr><th>État</th><th>Contenu</th><th>D’où ça vient</th></tr>
    ${li(S, 'Coûts, statistiques, arbres des 17 civs', `Fichiers de Return of Rome ${O1.base.maj.nom} (${fmtDate(O1.base.maj.date)}), repris du projet libre <a href="https://github.com/SiegeEngineers/aoe2techtree" target="_blank" rel="noopener">aoe2techtree ↗</a>. J’ai relu les notes officielles suivantes jusqu’au 22 septembre 2026 : aucune ne change l’équilibrage de Return of Rome.`)}
    ${li(S, 'Noms français', 'Noms officiels du jeu. Quelques-uns sont surprenants (le Juggernaut devient « Mastodonte »), donc le nom anglais reste affiché.')}
    ${li(S, 'Descriptions et bonus de civ', 'Textes officiels, raccourcis. J’ai corrigé des passages français mal traduits. Pour les prêtres babyloniens (30 %) et les navires perses (18, 25 et 33 %), les textes français et anglais du jeu se contredisent : j’ai gardé l’anglais.')}
    ${li(M, 'Tableau des contres et duels', 'Calcul maison à dépense égale, sans amélioration ni bonus de civ, sans dégâts de zone. Bon pour comprendre une tendance, pas pour prédire une bataille.')}
    ${li(M, 'Points forts, points faibles et plan par âge', 'Rédigés pour ce site à partir des bonus et de l’arbre. Un joueur expert peut ne pas être d’accord.')}
    ${li(M, 'Build orders', `${n(() => true)} plans : ${n(b => b.jeu === 'ror')} écrits pour Return of Rome, ${n(b => b.jeu === 'de')} pour la Definitive Edition, ${n(b => b.jeu === 'og')} pour le jeu d’origine. Tous ont plus d’un an, ou pas de date.`)}
    ${li(M, 'Histoire', 'Récits écrits pour ce site. Les principales dates ont été recoupées avec Wikipédia, pas chaque détail. Les dates anciennes sont souvent discutées, c’est signalé quand ça compte.')}
    ${li(S, 'Cartes et illustrations', 'Dessinées pour ce site, tracés Natural Earth. Icônes, emblèmes et illustrations de l’écran de choix et des bandeaux : © Microsoft.')}
    ${li(N, 'Taux de victoire et classement des civs', 'Aucune statistique publique fiable trouvée. Le classement de l’accueil est l’avis d’un seul auteur, daté.')}
    ${li(N, 'Matchups civ contre civ', 'Rien d’assez solide, donc pas de page. Le comparateur montre les écarts bruts.')}
    ${sans.length ? li(N, 'Civs sans build publié', `${sans.map(c => esc(C1(c).nom)).join(', ')}.`) : ''}
  </table></div>`;
}
const ao1404 = () => `<h1>Page introuvable</h1><p>Cette page n’existe pas dans le Codex AoE I.</p><a class="btn" href="#/aoe1">Retour à l’accueil</a>`;

/* ---------- recherche ---------- */
function ao1Index() {
  return O1.idx ||= ao1Load().then(() => {
    const e = [];
    for (const c of ao1Slugs()) { const X = C1(c); e.push({ k: 'civ', n: X.nom, a: X.en, s: X.focus, u: '#/aoe1/civ/' + c, html: cico(c, 'sm') });
      e.push({ k: 'page', n: `Histoire : ${X.nom}`, a: 'histoire ' + X.en, s: X.periode, u: `#/aoe1/civ/${c}/histoire`, html: `<span class="mi">${icon('scroll')}</span>` }); }
    for (const id in O1.o) { const x = O1.o[id]; if (id.endsWith('-recherche')) continue; e.push({ k: { u: 'unite', b: 'batiment', t: 'techno' }[x.k], n: x.n, a: x.en, s: x.d, u: '#/aoe1/e/' + id, html: ico1(id, 'sm') }); }
    O1.bo.bo.forEach(b => e.push({ k: 'bo', n: b.nom, a: b.civs.map(c => C1(c).nom).join(' '), s: b.but, u: '#/aoe1/bo/' + b.id, html: `<span class="mi">${icon('bo')}</span>` }));
    AO1_NAV.flatMap(n => n[2]).forEach(([, h, ic, l]) => e.push({ k: 'page', n: l, a: '', s: '', u: '#/' + h, html: `<span class="mi">${icon(ic)}</span>` }));
    return e.map(x => ({ ...x, _n: searchNorm(x.n), _a: searchNorm(x.a), _s: searchNorm(x.s), _tokens: searchNorm(x.n + ' ' + x.a).split(' ') }));
  }).catch(e => { O1.idx = null; throw e; });
}

/* ---------- routeur ---------- */
async function ao1Route([r = '', a, b, c]) {
  await ao1Load();
  $('[data-mine]').innerHTML = ao1Mine();
  const V = { '': ao1Home, civs: ao1Civs, civ: ao1Civ, bo: ao1BO, contres: ao1Contres, comparer: ao1Comparer, bases: ao1Bases, versions: ao1Versions, histoire: ao1Histoire, db: ao1DB, e: ao1E, apprendre: ao1Apprendre, outils: ao1Outils, encyclopedie: ao1Encyclo, plus: ao1Plus, sources: ao1Sources, recherche: viewRecherche };
  return Object.hasOwn(V, r) ? V[r](a, b, c) : ao1404();
}
const ao1Titre = ([r, a]) => { const n = r === 'civ' || r === 'histoire' ? C1(a)?.nom : r === 'bo' ? C1(a)?.nom || O1.bo?.bo.find(b => b.id === a)?.nom : r === 'e' ? O1.o[a]?.n : ''; return (n ? n + ' · ' : '') + 'Codex AoE I'; };

document.addEventListener('click', e => {
  const t = e.target.closest('[data-aoe1-pin],[data-aoe1-main]'); if (!t) return;
  const f = mesCivs1(), c = t.dataset.aoe1Pin || t.dataset.aoe1Main;
  store.set('aoe1.civs', t.dataset.aoe1Main ? [c, ...f.filter(x => x !== c)].slice(0, 3) : f.includes(c) ? f.filter(x => x !== c) : [...f, c].slice(-3));
  route();
});
document.addEventListener('input', e => { if (e.target.matches('[data-aoe1q]')) $('[data-aoe1list]').innerHTML = ao1Rows(e.target.dataset.aoe1q, e.target.value); });
document.addEventListener('change', e => {
  if (e.target.matches('[data-aoe1cmp]')) remplacer(`#/aoe1/comparer/${$('[data-aoe1cmp="a"]').value}/${$('[data-aoe1cmp="b"]').value}`);
  if (e.target.matches('[data-aoe1cmpc]')) remplacer(`#/aoe1/comparer/civs/${$('[data-aoe1cmpc="a"]').value}/${$('[data-aoe1cmpc="b"]').value}`);
});
