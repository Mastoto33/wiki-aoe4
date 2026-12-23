/* Codex Mythology — Age of Mythology: Retold, dans le même cadre que le Codex AoE IV.
   Routes : #/aom, #/aom/dieux, #/aom/dieu/<dieu>/<onglet>, #/aom/mineurs, #/aom/mineur/<dieu>, #/aom/pouvoirs, #/aom/bo/<dieu>/<build>,
   #/aom/db/<panthéon>/<type>, #/aom/e/<objet>, #/aom/comparer/<a>/<b>, #/aom/bases, #/aom/pantheons, #/aom/histoire/<panthéon>, #/aom/sources, #/aom/recherche/<texte>.
   Données : data/aom/ (base.json et db.json sont générés par tools/build_aom.py ; meta.json, bo.json et histoire/*.md sont écrits à la main).
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
const AOM_NAV = [
  [null, null, [['home', 'aom', 'home', 'Accueil'], ['dieux', 'aom/dieux', 'civs', 'Dieux majeurs']]],
  ['Préparer une partie', 'aom/outils', [['bo', 'aom/bo', 'bo', 'Build orders'], ['cmp', 'aom/comparer', 'scale', 'Comparateur d’unités']]],
  ['Apprendre', 'aom/apprendre', [['bases', 'aom/bases', 'guide', 'Les bases'], ['panth', 'aom/pantheons', 'book', 'Les 7 panthéons'], ['histoire', 'aom/histoire', 'scroll', 'Histoire et mythes']]],
  ['Encyclopédie', 'aom/encyclopedie', [['db', 'aom/db', 'db', 'Base de données'], ['mineurs', 'aom/mineurs', 'starf', 'Dieux mineurs'], ['pouvoirs', 'aom/pouvoirs', 'bulb', 'Pouvoirs divins']]],
  ['À propos', null, [['sources', 'aom/sources', 'info', 'Sources et fiabilité']]],
];
const AOM_TABS = [['home', 'aom', 'home', 'Accueil'], ['dieux', 'aom/dieux', 'civs', 'Dieux'], ['outils', 'aom/outils', 'bo', 'Préparer'], ['apprendre', 'aom/apprendre', 'guide', 'Apprendre'], ['plus', 'aom/plus', 'more', 'Plus']];
const AOM_PILLAR = { home: 'home', dieux: 'dieux', bo: 'outils', cmp: 'outils', 'aom/outils': 'outils', bases: 'apprendre', panth: 'apprendre', histoire: 'apprendre', 'aom/apprendre': 'apprendre' };
const aomNavKey = r => r === '' ? 'home' : { dieu: 'dieux', comparer: 'cmp', pantheons: 'panth', e: 'db', mineur: 'mineurs', outils: 'aom/outils', apprendre: 'aom/apprendre', encyclopedie: 'aom/encyclopedie' }[r] || r;
const AOM_LIENS = [{ nom: 'Notes de patch officielles', url: 'https://www.ageofempires.com/news/age-of-mythology-retold-update-19-18883/' }, { nom: 'aomstats (winrates)', url: 'https://aomstats.io/' }, { nom: 'AoM Tech Tree', url: 'https://aomtechtree.com/' }];
function aomParent([r = '', a, b] = []) {
  if (r === 'dieu') return '#/aom/dieux';
  if (r === 'mineur') return '#/aom/mineurs';
  if (r === 'bo') return b ? '#/aom/bo/' + a : a ? '#/aom/bo' : '#/aom/outils';
  if (r === 'db') return a ? '#/aom/db' : '#/aom/encyclopedie';
  if (r === 'comparer') return '#/aom/outils';
  if (r === 'histoire' && a) return '#/aom/histoire';
  if (r === 'bases' || r === 'pantheons' || r === 'histoire') return '#/aom/apprendre';
  if (r === 'e' || r === 'mineurs' || r === 'pouvoirs') return '#/aom/encyclopedie';
  return '#/aom';
}

/* ---------- données ---------- */
const A = { ok: null, idx: null, base: null, o: {}, own: {}, age: {}, by: {}, mi: {}, hist: {}, guide: {} };
const AOM_AGES = { 1: 'Âge archaïque', 2: 'Âge classique', 3: 'Âge héroïque', 4: 'Âge mythique' };
const AOM_T = { u: ['Unité', 'Unités', 'unites'], b: ['Bâtiment', 'Bâtiments', 'batiments'], t: ['Technologie', 'Technologies', 'technos'], p: ['Pouvoir divin', 'Pouvoirs divins', 'pouvoirs'] };
const AOM_RES = [['Nourriture', 'food'], ['Bois', 'wood'], ['Or', 'goldr'], ['Faveur', 'favor']];
const AOM_CL = { inf: "l'infanterie", arc: 'les soldats à distance', cav: 'la cavalerie', siege: 'le siège', myth: 'les unités mythiques', hero: 'les héros', vil: 'les villageois', ship: 'les navires', hum: 'les soldats humains', titan: 'les Titans', arcship: 'les navires à flèches', ccship: 'les navires de corps à corps', bat: 'les bâtiments', tour: 'les tours', gibier: 'le gibier' };
const AOM_KIND = { inf: 'Infanterie', arc: 'Soldat à distance', cav: 'Cavalerie', siege: 'Siège', myth: 'Unité mythique', hero: 'Héros', vil: 'Villageois', ship: 'Navire', titan: 'Titan', scout: 'Éclaireur' };
const fr1 = n => String(n).replace('.', ',');
const pct1 = n => n.toFixed(1).replace('.', ',') + ' %';
const ageTri = (a, b) => A.age[a] - A.age[b] || A.o[a].i - A.o[b].i;

function aomLoad() {
  return A.ok ||= Promise.all(['base', 'db', 'meta', 'bo'].map(f => getJSON(`data/aom/${f}.json`))).then(([base, db, meta, bo]) => {
    Object.assign(A, { base, meta, bo, o: db.o, tree: db.tree });
    A.panth = Object.fromEntries(base.pantheons.map(p => [p.id, p]));
    const put = (g, id, age, by) => {
      (A.own[id] ||= new Set()).add(g);
      A.age[id] = Math.min(A.age[id] || 9, age);
      if (by && by !== id) (A.by[id] ||= new Set()).add(by);
    };
    for (const g in base.dieux) {
      const G = base.dieux[g];
      db.tree[g].forEach(l => { const b = l.find(x => A.o[x[1]].k === 'b')?.[1]; l.forEach(([age, id]) => put(g, id, age, A.o[id].k === 'b' ? null : b)); });
      G.choix.forEach(([m, ids]) => ids.forEach(id => { put(g, id, base.mineurs[m].age); (A.mi[id] ||= new Set()).add(m); }));
      G.start.forEach(id => put(g, id, A.age[id] || 1));
    }
  }).catch(e => { A.ok = null; throw e; });
}
const G_ = g => A.base.dieux[g];
const aList = (g, k) => Object.keys(A.o).filter(id => A.o[id].k === k && A.own[id]?.has(g)).sort(ageTri);
const aStat = g => A.meta.stats.find(x => x.d === g);
const aRank = g => [...A.meta.stats].sort((a, b) => b.wr - a.wr).findIndex(x => x.d === g) + 1;
const aBO = g => A.bo.bo.filter(b => b.d === g);
const mesDieux = () => store.get('aom.dieux', []);

/* ---------- petits composants ---------- */
const SPR = { u: 'unites', b: 'batiments', t: 'technos', p: 'pouvoirs' };
function aico(id, cls = '') {
  const x = A.o[id], s = cls === 'lg' ? 72 : cls === 'sm' ? 30 : 44;
  return `<span class="ico ${cls}" style="background-image:url(img/aom/${SPR[x.k]}.webp);background-size:${16 * s}px auto;background-position:-${x.i % 16 * s}px -${Math.floor(x.i / 16) * s}px"></span>`;
}
function mico(m, cls = '') {
  const s = cls === 'lg' ? 96 : cls === 'sm' ? 34 : 60, i = A.base.mineurs[m].i;
  return `<span class="ico mg ${cls}" style="background-image:url(img/aom/mineurs.webp);background-size:${10 * s}px auto;background-position:-${i % 10 * s}px -${Math.floor(i / 10) * s}px"></span>`;
}
const gico = (g, cls = '') => `<img class="flag gd ${cls}" src="img/aom/dieu-${g}.webp" alt="" loading="lazy">`;
const art = g => `img/aom/art-${g}.webp`;
/* illustration calée sur le visage du dieu (« visage » : hauteur en % dans l'image) */
const artBg = g => `<i class="artbg" style="background-image:url(${art(g)});transform:translateY(-${G_(g).visage}%)"></i>`;
const enTag = (en, n) => en === n ? '' : `<span class="en" lang="en" title="Nom officiel anglais">${esc(en)}</span>`;
const aCost = (c, t = true) => !c ? '' : `<div class="costs">${AOM_RES.map(([n, v], i) => c[i] ? `<span title="${n}"><i style="background:var(--${v})"></i>${fr1(c[i])}</span>` : '').join('')}${t && c[4] ? `<span class="muted">${icon('clock', 'h-ic')}${fr1(c[4])} s</span>` : ''}</div>`;
const favCost = x => x.fav ? `<div class="costs"><span title="Faveur, à partir du 2e lancement"><i style="background:var(--favor)"></i>${fr1(x.fav[0])}${x.fav[1] ? ` <small class="muted">+${fr1(x.fav[1])} par usage</small>` : ''}</span><span class="muted">${icon('clock', 'h-ic')}${fr1(x.fav[2])} s</span></div>` : x.copie ? '<p class="muted fine">Même prix que le pouvoir copié</p>' : '';
const aKind = x => x.k !== 'u' ? AOM_T[x.k][0] : (x.cl || []).map(c => AOM_KIND[c]).filter(Boolean).slice(0, 2).join(', ') || 'Unité';
const dbi = (id, sub) => { const x = A.o[id]; return `<a class="dbi" href="#/aom/e/${id}">${aico(id)}<div><b>${esc(x.n)}</b><span>${sub ?? esc(x.k === 't' || x.k === 'p' ? x.d : aKind(x))}</span></div></a>`; };
const byAge = (ids, f = dbi) => [1, 2, 3, 4].map(a => { const l = ids.filter(id => A.age[id] === a); return l.length ? `<div class="sec-title" style="margin-top:18px"><h2 style="font-size:16px">${AOM_AGES[a]}</h2><span class="muted" style="font-size:13px">${l.length}</span></div><div class="dbgrid">${l.map(id => f(id)).join('')}</div>` : ''; }).join('');
const aHead = (g, k, t, s, ic = '') => `<div class="dbhead">${artBg(g)}<div>${ic}<div><div class="k">${k}</div><h1>${t}</h1><span>${s}</span></div></div></div>`;
const gLink = g => `<a class="glink" href="#/aom/dieu/${g}">${gico(g, 'sm')}${esc(G_(g).nom)}</a>`;
const mLink = m => `<a class="glink" href="#/aom/mineur/${m}">${mico(m, 'sm')}${esc(A.base.mineurs[m].n)}</a>`;
const oldBo = b => (new Date(A.meta.patch.date) - new Date(b.maj || b.date)) / 864e5 > 365;
/* textes des builds : [Nom|identifiant] devient un lien vers la fiche */
const REFO = /\[([^|\]]+)\|([^\]]+)\]/g;
const boTxt = t => esc(t).replace(REFO, (_, n, id) => A.o[id] ? `<a class="elink" href="#/aom/e/${id}">${n}</a>` : n);
const boIcs = t => [...new Set([...t.matchAll(REFO)].map(m => m[2]))].filter(id => A.o[id]).slice(0, 4).map(id => aico(id, 'sm')).join('');
/* chiffres mis en avant dans un bonus */
const bonusTxt = t => t.split(/([+−]?\d+(?:,\d+)?(?: %)?)/).map((x, i) => i % 2 ? `<em class="num">${esc(x)}</em>` : esc(x)).join('');
function aomMine() {
  const f = mesDieux().filter(g => A.base && G_(g));
  return f.length ? `<h4>${f.length > 1 ? 'Mes dieux' : 'Mon dieu'}</h4>${f.map((g, i) => `<a class="mine" href="#/aom/dieu/${g}">${gico(g, 'sm')}<b>${esc(G_(g).nom)}</b>${i ? '' : '<small>principal</small>'}</a>`).join('')}` : '';
}

/* ---------- histoire et mythes ---------- */
/* data/aom/histoire/<panthéon>.md : en-tête « clé: valeur », récit du panthéon, puis un bloc « === <dieu> » par dieu
   (un: la phrase d'accroche ; src: les textes anciens ; wiki: l'article relu ; jeu: le lien avec le jeu). */
function aomHist(pan) {
  return A.hist[pan] ||= fetch(`data/aom/histoire/${pan}.md`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(`histoire ${pan} : ${r.status}`); return r.text(); }).then(t => {
    const bloc = (s, keys) => { const o = { txt: [] }; s.split('\n').forEach(l => { const m = l.match(/^(\w+): (.*)$/); if (m && keys.includes(m[1])) o[m[1]] = m[2]; else o.txt.push(l); }); o.txt = o.txt.join('\n').trim(); return o; };
    const [tete, ...dieux] = t.replace(/\r/g, '').split(/^=== /m), H = bloc(tete, ['titre', 'sources']);
    H.d = Object.fromEntries(dieux.map(s => { const i = s.indexOf('\n'); return [s.slice(0, i).trim(), bloc(s.slice(i + 1), ['un', 'src', 'wiki', 'jeu'])]; }));
    return H;
  }).catch(e => { delete A.hist[pan]; throw e; });
}
/* guide de lecture du panthéon (essentiel, carte, dates, clés, personnages, traces) : même format que le IV, rendu par js/histoire.js.
   Dans « ailleurs », pan remplace civ. */
function aomGuide(pan) {
  return A.guide[pan] ||= getJSON(`data/aom/histoire/cles/${pan}.json`).catch(() => { delete A.guide[pan]; return null; }); // le récit s'affiche quand même
}
const refMd = t => t.replace(REFO, (_, n, id) => A.o[id] ? `[${n}](#/aom/e/${id})` : n);
const wikiUrl = w => w.startsWith('fr:') ? 'https://fr.wikipedia.org/wiki/' + w.slice(3) : 'https://en.wikipedia.org/wiki/' + w;
const mythe = X => `${md(refMd(X.txt))}<div class="callout"><b>Dans le jeu</b> ${inline(refMd(X.jeu))}</div>
  <p class="src">Textes d'origine : ${inline(X.src)}. Résumé à partir de <a href="${esc(wikiUrl(X.wiki))}" target="_blank" rel="noopener">l'article Wikipédia${X.wiki.startsWith('fr:') ? '' : ' en anglais'} ↗</a>.</p>`;
const mytheAcc = (H, id, titre, ic, lien, open) => `<details class="boacc myth" ${open ? 'open' : ''}><summary>${ic}<div><h3>${titre}</h3><p>${esc(H.d[id].un)}</p></div><span class="chev">${icon('down')}</span></summary><div class="boin">${mythe(H.d[id])}<a class="btn sm" href="${lien}">Sa fiche dans le jeu →</a></div></details>`;
const mineurAcc = (H, m) => mytheAcc(H, m, `${esc(A.base.mineurs[m].n)} <small>${esc(A.base.mineurs[m].titre)}</small>`, mico(m), '#/aom/mineur/' + m);
async function aomHistoire(pan) {
  if (pan && !A.panth[pan]) return aom404();
  if (!pan) return aHead('zeus', 'Apprendre', 'Histoire et mythes', 'D\'où viennent les dieux du jeu, et ce que racontent les textes anciens.') +
    `<div class="gallery" style="margin-top:18px">${A.base.pantheons.map(p => `<a class="gcard" href="#/aom/histoire/${p.id}"><div class="gc aomb" style="background-image:url(${art(p.dieux[0])})"></div><div class="gb"><b>${p.nom}</b><p>${p.dieux.map(g => esc(G_(g).nom)).join(', ')} et leurs dieux mineurs</p></div></a>`).join('')}</div>`;
  const P = A.panth[pan], [H, g] = await Promise.all([aomHist(pan), aomGuide(pan)]), min = [...new Set(P.dieux.flatMap(g => G_(g).choix.map(c => c[0])))];
  const rep = `<p class="muted" style="margin:0 0 8px;font-size:14px">${P.dieux.length} dieux majeurs, ${min.length} dieux mineurs</p><p class="src">Textes d'origine : ${inline(H.sources)}.</p>`;
  const ages = [2, 3, 4].map(a => `<div class="sec-title"><h2>${AOM_AGES[a]}</h2><span class="muted" style="font-size:13px">dieux mineurs</span></div><div class="bolist">${min.filter(m => A.base.mineurs[m].age === a).map(m => mineurAcc(H, m)).join('')}</div>`).join('');
  return aHead(P.dieux[0], 'Histoire et mythes', esc(P.nom), esc(H.titre.split(' : ')[1].replace(/^./, c => c.toUpperCase()))) +
    `<div class="filters">${A.base.pantheons.map(p => `<a class="chip ${p.id === pan ? 'on' : ''}" href="#/aom/histoire/${p.id}">${p.nom}</a>`).join('')}</div>
    <p style="margin:14px 0 16px"><button class="btn sm" data-goto="dieux-ages">Aller aux dieux, âge par âge</button></p>${mdHist((g ? '## D’où viennent ces récits\n' : '') + refMd(H.txt), g ? sectionsHist(g, a => [`#/aom/histoire/${a.pan}`, A.panth[a.pan].nom]) : {}, rep)}
    <div class="sec-title" id="dieux-ages"><h2>${AOM_AGES[1]}</h2><span class="muted" style="font-size:13px">dieux majeurs</span></div><div class="bolist">${P.dieux.map(g => mytheAcc(H, g, `${esc(G_(g).nom)} <small>${esc(G_(g).titre)}</small>`, gico(g), '#/aom/dieu/' + g)).join('')}</div>${ages}`;
}
async function dieuHistoire(g) {
  const G = G_(g), P = A.panth[G.pan], H = await aomHist(G.pan);
  return `<p class="lead" style="margin-top:0">${esc(H.d[g].un)}</p><div class="card">${mythe(H.d[g])}</div>
    ${[2, 3, 4].map(a => `<div class="sec-title"><h2>Ses dieux mineurs, ${AOM_AGES[a].toLowerCase()}</h2></div><div class="bolist">${G.choix.filter(c => A.base.mineurs[c[0]].age === a).map(c => mineurAcc(H, c[0])).join('')}</div>`).join('')}
    <p style="margin-top:18px"><a class="btn" href="#/aom/histoire/${P.id}">Toute l'histoire du panthéon →</a></p>`;
}

/* ---------- accueil ---------- */
function aomMeta() {
  const M = A.meta, mine = mesDieux()[0], st = [...M.stats].sort((a, b) => b.wr - a.wr), maxP = Math.max(...st.map(x => x.pr));
  const row = (x, i) => { const d = x.wr - 50, w = Math.min(50, Math.abs(d) * 8); return `<a class="wr ${x.d === mine ? 'me' : ''}" href="#/aom/dieu/${x.d}"><span class="rk">${i + 1}</span>${gico(x.d, 'sm')}<b>${esc(G_(x.d).nom)}</b>
    <span class="wbar"><i class="${d >= 0 ? 'p' : 'n'}" style="left:${d >= 0 ? 50 : 50 - w}%;width:${w}%"></i></span><span class="wv ${d >= 1 ? 'up' : d <= -1 ? 'dn' : ''}">${pct1(x.wr)}</span>
    <span class="pbar" title="Taux de sélection"><i style="width:${x.pr / maxP * 100}%"></i><em>${pct1(x.pr)}</em></span></a>`; };
  return `<div class="sec-title"><h2>En ce moment</h2><a href="${esc(M.patch.url)}" target="_blank" rel="noopener">Notes du patch ↗</a></div>
  <div class="patchband"><div><span class="pill acc">Patch ${esc(M.patch.nom)}</span><b>Sorti le ${fmtDate(M.patch.date)}</b></div><ul>${M.patch.general.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>
  <div class="metagrid">
    <div class="card ladder"><h3>Taux de victoire des dieux majeurs <small>parties classées du ${fmtDate(M.du)} au ${fmtDate(M.au)}</small></h3>
      <div class="wrhead"><span></span><span>Victoires (50 % au centre)</span><span>Joué</span></div>${st.map(row).join('')}
      <p class="src">Source : <a href="${esc(M.source.url)}" target="_blank" rel="noopener">${esc(M.source.nom)}</a>, relevé du ${fmtDate(M.maj)} sur ${M.parties.toLocaleString('fr-FR')} parties, miroirs exclus. Ce n'est pas du direct : le site ne publie que des lots hebdomadaires. La période commence avant le patch en cours.</p></div>
    <div class="card trend"><h3>Comment chaque panthéon gagne sa faveur <small>la ressource qui paie unités mythiques et pouvoirs</small></h3>
      ${A.base.pantheons.map(p => `<a class="tr mid pan" href="#/aom/pantheons"><div class="trf">${gico(p.dieux[0], 'sm')}</div><div><b>${p.nom}</b><p>${esc(p.faveur)}</p></div></a>`).join('')}</div>
  </div>`;
}
function godPicker() {
  return `<div class="fpick">${A.base.pantheons.map(p => `<small>${p.nom}</small><div class="fpg">${p.dieux.map(g => `<button class="fp" data-aom-main="${g}" title="${esc(G_(g).nom)}">${gico(g, 'fpf')}<span>${esc(G_(g).nom)}</span></button>`).join('')}</div>`).join('')}</div>`;
}
function aomHome() {
  const g = mesDieux()[0], G = g && G_(g), s = g && aStat(g);
  return `<div class="homecover" aria-hidden="true">${artBg(g || 'zeus')}</div>
  <div class="hero"><div class="hl"><div class="card"><h1>Codex Mythology</h1>
      <p class="lead">Choisis ton dieu, prépare ton ouverture et retrouve les informations d'Age of Mythology: Retold en quelques secondes.</p>
      <div class="home-actions"><a class="btn primary" href="#/aom/dieux">${icon('civs')}Explorer les dieux</a><a class="btn" href="#/aom/bo">Choisir un build order</a></div></div>
    <div class="quick hq">
      ${tile('#/aom/apprendre', 'guide', 'Apprendre', 'Contres, faveur et panthéons')}
      ${tile('#/aom/encyclopedie', 'db', 'Encyclopédie', 'Unités, bâtiments, technos, pouvoirs')}
      ${tile('#/aom/outils', 'target', 'Préparer une partie', 'Builds et comparateur d’unités')}
      ${tile('#/aom/sources', 'info', 'Sources et fiabilité', 'D’où viennent les infos, et ce qui manque')}
    </div></div>
    <div class="card minecard"><div class="mclabel">Mon dieu</div>
      ${G ? `<a href="#/aom/dieu/${g}" class="mchead">${gico(g, 'lg')}<div><h2 class="display" style="font-size:22px">${esc(G.nom)}</h2><span class="muted">${A.panth[G.pan].nom}</span></div></a>
        <p class="muted" style="margin:0 0 12px;font-size:14px">${esc(G.focus)}. ${pct1(s.wr)} de victoires, ${aRank(g)}<sup>e</sup> sur ${A.meta.stats.length}.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn sm" href="#/aom/dieu/${g}/mineurs">Ses dieux mineurs</a><a class="btn sm" href="#/aom/bo/${g}">Ses build orders</a></div>
        <div class="mclinks"><details class="chg"><summary>Changer de dieu principal</summary>${godPicker()}</details></div>`
      : `<p style="margin:6px 0 10px;font-size:14px">Épingle ton dieu majeur pour le retrouver ici et dans le menu.</p><details class="home-pick"><summary class="btn">Choisir mon dieu</summary>${godPicker()}</details>`}
    </div></div>${aomMeta()}`;
}

/* ---------- dieux ---------- */
const gCard = g => { const G = G_(g), n = aBO(g).length; return `<a class="gcard" href="#/aom/dieu/${g}"><div class="gc" style="background-image:url(${art(g)})">${n ? `<span class="dot">${n} build${n > 1 ? 's' : ''}</span>` : ''}</div><div class="gb"><b>${esc(G.nom)}</b><p>${esc(G.focus)}</p></div></a>`; };
function aomDieux(pan) {
  const P = A.panth[pan] ? [A.panth[pan]] : A.base.pantheons;
  return `<h1 style="font-size:34px">Dieux majeurs</h1><p class="lead">Tu choisis un dieu majeur avant la partie. À chaque âge, il te propose deux dieux mineurs : tu en prends un, avec son pouvoir, son unité mythique et ses technologies.</p>
  <div class="filters"><a class="chip ${A.panth[pan] ? '' : 'on'}" href="#/aom/dieux">Tous les panthéons</a>${A.base.pantheons.map(p => `<a class="chip ${p.id === pan ? 'on' : ''}" href="#/aom/dieux/${p.id}">${p.nom}</a>`).join('')}</div>
  ${P.map(p => `<div class="sec-title"><h2>${p.nom}</h2><span class="muted" style="font-size:13px">${p.dieux.length} dieux</span></div><div class="gallery aomg">${p.dieux.map(gCard).join('')}</div>`).join('')}`;
}
const G_TABS = [['apercu', 'Aperçu'], ['histoire', 'Histoire'], ['mineurs', 'Dieux mineurs'], ['unites', 'Unités'], ['batiments', 'Bâtiments'], ['technos', 'Technologies'], ['bo', 'Build orders']];
function minorCard([m, ids]) {
  const X = A.base.mineurs[m];
  return `<div class="card mgc"><a class="mgh" href="#/aom/mineur/${m}">${mico(m)}<div><h3>${esc(X.n)}</h3><span class="muted">${esc(X.titre)}</span><span class="pill">${esc(X.focus)}</span></div></a>${aCost(X.c)}<div class="uql">${ids.map(id => dbi(id, `<em class="mgk">${AOM_T[A.o[id].k][0]}</em> ${esc(A.o[id].d)}`)).join('')}</div></div>`;
}
async function aomDieu(g, tab = 'apercu') {
  const G = G_(g); if (!G) return aom404();
  if (!G_TABS.some(t => t[0] === tab)) tab = 'apercu';
  const P = A.panth[G.pan], s = aStat(g), bos = aBO(g), mine = mesDieux();
  const head = `<div class="cover">${artBg(g)}</div><div class="civhead">${gico(g, 'lg')}<div><h1>${esc(G.nom)}</h1>
      <div class="meta">${enTag(G.en, G.nom)}<a class="pill acc" href="#/aom/dieux/${P.id}" style="text-decoration:none">${P.nom}</a><span class="pill">${esc(G.titre)}</span></div></div>
    <div class="acts">${mine[0] === g ? `<span class="pill">${icon('star')}Mon dieu principal</span><button class="btn sm" data-aom-pin="${g}">Retirer</button>` : mine.includes(g) ? `<button class="btn sm" data-aom-main="${g}">${icon('star')}Mettre en principal</button><button class="btn sm" data-aom-pin="${g}">Retirer</button>` : `<button class="btn sm" data-aom-pin="${g}">${icon('star')}Ajouter à mes dieux</button>`}</div></div>
    <nav class="tabs">${G_TABS.map(([k, l]) => `<a href="#/aom/dieu/${g}${k === 'apercu' ? '' : '/' + k}" class="${k === tab ? 'on' : ''}">${l}${k === 'bo' ? ` (${bos.length})` : ''}</a>`).join('')}</nav>`;
  const K = { unites: 'u', batiments: 'b', technos: 't' }[tab];
  if (K) return head + `<p class="lead" style="margin-top:0">Tout ce que ${esc(G.nom)} peut ${{ u: 'former', b: 'construire', t: 'rechercher' }[K]}, à l'âge où ça se débloque. Certains objets dépendent du dieu mineur choisi.</p>` + byAge(aList(g, K), id => dbi(id, K === 't' ? null : `${aKind(A.o[id])}${A.mi[id] ? ` · avec ${[...A.mi[id]].filter(m => G.choix.some(c => c[0] === m && c[1].includes(id))).map(m => esc(A.base.mineurs[m].n)).join(' ou ')}` : ''}`.replace(/ · avec $/, '')));
  if (tab === 'bo') return head + aomBoList(g);
  if (tab === 'histoire') return head + await dieuHistoire(g);
  if (tab === 'mineurs') return head + `<p class="lead" style="margin-top:0">Un choix sur deux à chaque passage d'âge. Le pouvoir, l'unité et les technologies de l'autre te sont alors fermés.</p>${[2, 3, 4].map(a => `<div class="sec-title"><h2>${AOM_AGES[a]}</h2></div><div class="grid g2">${G.choix.filter(c => A.base.mineurs[c[0]].age === a).map(minorCard).join('')}</div>`).join('')}`;
  /* propres à ce dieu : aucun autre dieu du même panthéon ne les a */
  const uniq = Object.keys(A.o).filter(id => A.own[id]?.size === 1 && A.own[id].has(g) && A.o[id].k !== 'p' && !G.start.includes(id)).sort(ageTri);
  return head + `<div class="layout"><div>
    <p class="lead" style="margin-top:0"><b>Orientation : ${esc(G.focus)}.</b></p>
    <div class="sec-title"><h2>${hic('up', 'good')}Ses bonus</h2></div><div class="card"><ul class="list">${G.plus.map(x => `<li class="fb">${bonusTxt(x)}</li>`).join('')}</ul></div>
    <div class="sec-title"><h2>${hic('bulb')}Dès le départ</h2></div><div class="meca">${G.start.map(id => { const x = A.o[id]; return `<a class="mc" href="#/aom/e/${id}">${aico(id)}<div><b>${esc(x.n)}</b> <span class="muted" style="font-size:13px">${AOM_T[x.k][0]}</span><p>${esc(x.d)}</p>${x.k === 'p' ? favCost(x) : ''}</div></a>`; }).join('')}</div>
    <div class="sec-title"><h2>${hic('starf', 'gold')}Ses dieux mineurs</h2><a href="#/aom/dieu/${g}/mineurs">Comparer les choix →</a></div>
    <div class="tw"><table><tr><th>Âge</th><th>Choix 1</th><th>Choix 2</th></tr>${[2, 3, 4].map(a => `<tr><td><b>${AOM_AGES[a].replace('Âge ', '')}</b></td>${G.choix.filter(c => A.base.mineurs[c[0]].age === a).map(([m]) => `<td><a class="mcell" href="#/aom/mineur/${m}">${mico(m, 'sm')}<span><b>${esc(A.base.mineurs[m].n)}</b><small>${esc(A.base.mineurs[m].focus)}</small></span></a></td>`).join('')}</tr>`).join('')}</table></div>
    ${uniq.length ? `<div class="sec-title"><h2>${hic('helmet')}Seulement chez ${esc(G.nom)}</h2></div><div class="dbgrid">${uniq.map(id => dbi(id)).join('')}</div>` : ''}
  </div><aside class="aside">
    <div class="card"><h3>En classé</h3><div class="stat"><div><b>${pct1(s.wr)}</b>Victoires</div><div><b>${aRank(g)}<sup>e</sup></b>sur ${A.meta.stats.length}</div><div><b>${pct1(s.pr)}</b>Joué</div></div><p class="muted fine">aomstats.io, relevé du ${fmtDate(A.meta.maj)}</p></div>
    <div class="card"><h3>Gagner de la faveur</h3><p style="margin:0">${esc(P.faveur)}</p></div>
    <div class="card"><h3>${P.nom}</h3><p style="margin:0">${esc(P.trait)}</p>${P.eclaireur ? `<p class="muted" style="margin:8px 0 0;font-size:13.5px">Éclaireur : ${esc(P.eclaireur)}</p>` : ''}</div>
    <div class="card"><h3>Build orders</h3>${bos.length ? bos.map(b => `<a class="elink" href="#/aom/bo/${g}/${b.id}">${esc(b.nom)}</a>`).join('<br>') : '<p class="muted" style="margin:0">Pas encore de build sourcé pour ce dieu.</p>'}</div>
    <div class="card"><h3>Autres dieux ${{ grecs: 'grecs', egyptiens: 'égyptiens', nordiques: 'nordiques', atlantes: 'atlantes', chinois: 'chinois', japonais: 'japonais', azteques: 'aztèques' }[P.id]}</h3><div class="exs">${P.dieux.filter(x => x !== g).map(gLink).join('')}</div></div>
  </aside></div>`;
}
function aomMineurs() {
  return `<h1 style="font-size:34px">Dieux mineurs</h1><p class="lead">Les ${Object.keys(A.base.mineurs).length} dieux mineurs, par âge. Chacun apporte un pouvoir divin, une ou plusieurs unités mythiques et des technologies.</p>${[2, 3, 4].map(a => `<div class="sec-title"><h2>${AOM_AGES[a]}</h2></div><div class="dbgrid">${Object.entries(A.base.mineurs).filter(([, m]) => m.age === a).map(([k, m]) => `<a class="dbi" href="#/aom/mineur/${k}">${mico(k)}<div><b>${esc(m.n)}</b><span>${esc(m.titre)}</span><span class="muted">${esc(m.focus)}</span></div></a>`).join('')}</div>`).join('')}`;
}
async function aomMineur(m) {
  const X = A.base.mineurs[m]; if (!X) return aom404();
  const gs = Object.keys(A.base.dieux).filter(g => G_(g).choix.some(c => c[0] === m));
  const ids = [...new Set(gs.flatMap(g => G_(g).choix.find(c => c[0] === m)[1]))], H = (await aomHist(G_(gs[0]).pan)).d[m];
  const sec = (k, t) => { const l = ids.filter(id => A.o[id].k === k); return l.length ? `<div class="sec-title"><h2>${t}</h2></div><div class="meca">${l.map(id => { const x = A.o[id], own = gs.filter(g => A.own[id].has(g)); return `<a class="mc" href="#/aom/e/${id}">${aico(id)}<div><b>${esc(x.n)}</b> ${enTag(x.en, x.n)}<p>${esc(x.d)}</p>${k === 'p' ? favCost(x) : aCost(x.c)}${own.length < gs.length ? `<p class="muted fine">Seulement avec ${own.map(g => esc(G_(g).nom)).join(', ')}</p>` : ''}</div></a>`; }).join('')}</div>` : ''; };
  return aHead(gs[0], `Dieu mineur · ${AOM_AGES[X.age]}`, esc(X.n), `${esc(X.titre)} · ${esc(X.focus)}`, mico(m, 'lg')) +
    `<div class="aomline">${enTag(X.en, X.n)}<span>Passage d'âge :</span>${aCost(X.c)}</div>
    <p class="lead">${esc(H.un)} <button class="btn sm" data-goto="mythe">Lire son histoire</button></p>
    <div class="sec-title"><h2>Proposé par</h2></div><div class="exs">${gs.map(gLink).join('')}</div>
    ${sec('p', 'Pouvoir divin')}${sec('u', 'Unités')}${sec('b', 'Bâtiments')}${sec('t', 'Technologies')}
    <div class="sec-title" id="mythe"><h2>Son histoire</h2><a href="#/aom/histoire/${G_(gs[0]).pan}">Tout le panthéon →</a></div><div class="card">${mythe(H)}</div>`;
}
function aomPouvoirs() {
  const P = Object.keys(A.o).filter(id => A.o[id].k === 'p').sort(ageTri), l = P.filter(id => !A.o[id].passif), pas = P.filter(id => A.o[id].passif);
  const card = id => { const x = A.o[id], src = A.mi[id] ? [...A.mi[id]].map(m => esc(A.base.mineurs[m].n)) : [...A.own[id]].map(g => esc(G_(g).nom)); return `<a class="mc" href="#/aom/e/${id}">${aico(id)}<div><b>${esc(x.n)}</b> <span class="muted" style="font-size:13px">${src.join(', ')}</span><p>${esc(x.d)}</p>${favCost(x)}</div></a>`; };
  return `<h1 style="font-size:34px">Pouvoirs divins</h1><p class="lead">Le premier lancement est gratuit. Ensuite, chaque relance coûte de la faveur, un peu plus cher à chaque fois, et il faut attendre la recharge.</p>
  ${[1, 2, 3, 4].map(a => { const k = l.filter(id => A.age[id] === a); return k.length ? `<div class="sec-title"><h2>${AOM_AGES[a]}</h2><span class="muted" style="font-size:13px">${k.length}</span></div><div class="meca">${k.map(card).join('')}</div>` : ''; }).join('')}
  <div class="sec-title"><h2>Bénédictions et voies du Bushido</h2><span class="muted" style="font-size:13px">permanentes</span></div><div class="meca">${pas.map(card).join('')}</div>`;
}

/* ---------- build orders ---------- */
const boPill = b => oldBo(b) ? '<span class="pill warn">À revérifier</span>' : '<span class="pill ok">Récent</span>';
function boSteps(e) {
  let age = 0;
  return `<div class="steps">${e.map((s, i) => { const bar = s.a !== age ? `<div class="agebar">${AOM_AGES[age = s.a]}</div>` : ''; const ic = boIcs(s.t);
    return `${bar}<div class="step ${s.cle ? 'cle' : ''}"><div class="when"><b>${i + 1}</b></div><div class="stx"><span>${boTxt(s.t)}</span>${ic ? `<span class="sics">${ic}</span>` : ''}</div>${s.r ? `<span class="vils">${s.r.map((n, k) => `<span class="vil${n ? '' : ' z'}" title="${AOM_RES[k][0]}"><i style="background:var(--${AOM_RES[k][1]})"></i>${n}</span>`).join('')}</span>` : ''}</div>`; }).join('')}</div>`;
}
function boBody(b) {
  const S = A.bo.sources[b.src];
  return `${oldBo(b) ? `<div class="callout">Cette source a plus d'un an : l'ordre général reste utile, mais les coûts et les temps ont pu changer avec les patchs.</div>` : ''}${b.att ? `<div class="callout" style="margin-top:10px">${esc(b.att)}</div>` : ''}
    <div class="legend">${AOM_RES.map(([n, v]) => `<span><i style="background:var(--${v})"></i>${n}</span>`).join('')}<span>· villageois par ressource, quand la source le donne</span></div>
    ${boSteps(b.e)}${(b.v || []).map(v => `<h3 style="margin:18px 0 8px">${esc(v.n)}</h3>${boSteps(v.e)}`).join('')}
    <p class="bosrc">${icon('ext')}D'après ${esc(S.auteur)}, sur <a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(S.site)} ↗</a>, résumé et traduit. Publié le ${fmtDate(b.date)}${b.maj ? `, mis à jour le ${fmtDate(b.maj)}` : ''}.</p>`;
}
function aomBoList(g, only) {
  const l = aBO(g).filter(b => !only || b.id === only);
  if (!l.length) return `<div class="card"><h2 style="font-size:18px">Pas encore de build sourcé</h2><p>Je n'ai pas trouvé de build order fiable et vérifiable pour ${esc(G_(g).nom)}. Plutôt que d'en inventer un, la page reste vide.</p><a class="btn" href="#/aom/bo">Voir les dieux qui en ont un</a></div>`;
  return `<div class="bolist">${l.map((b, i) => `<details class="boacc" ${i ? '' : 'open'} id="bo-${b.id}"><summary><div class="bs-l">${boPill(b)}${b.partiel ? '<span class="pill">Ouverture seulement</span>' : ''}${b.v ? '<span class="pill acc">2 suites</span>' : ''}</div><h3>${esc(b.nom)}</h3><p>${esc(b.but)}</p><span class="chev">${icon('down')}</span></summary><div class="boin">${boBody(b)}</div></details>`).join('')}</div>`;
}
function aomBO(g, id) {
  if (g && !G_(g)) return aom404();
  if (g) { const G = G_(g); return aHead(g, 'Build orders', esc(G.nom), esc(G.focus), gico(g, 'lg')) + `<div style="height:16px"></div>` + aomBoList(g, aBO(g).some(b => b.id === id) ? id : '') +
    `<div class="sec-title"><h2>Autre dieu</h2><a href="#/aom/dieu/${g}">Fiche de ${esc(G.nom)} →</a></div><div class="exs">${[...new Set(A.bo.bo.map(b => b.d))].filter(x => x !== g).map(x => `<a class="glink" href="#/aom/bo/${x}">${gico(x, 'sm')}${esc(G_(x).nom)}</a>`).join('')}</div>`; }
  const tileB = x => { const n = aBO(x).length; return `<a class="botile ${n ? '' : 'off'}" href="#/aom/bo/${x}"><div class="bt-c aomb" style="background-image:url(${art(x)})"></div><div class="bt-b"><b>${esc(G_(x).nom)}</b><span>${n ? `${n} build` : 'pas encore de source'}</span></div></a>`; };
  return `<h1 style="font-size:34px">Build orders</h1><p class="lead">${A.bo.bo.length} builds, tous tirés de guides publiés, avec l'auteur, le lien et la date. Un dieu grisé n'a pas encore de build que je puisse sourcer.</p>
    ${A.base.pantheons.map(p => `<div class="sec-title"><h2>${p.nom}</h2></div><div class="botiles">${p.dieux.map(tileB).join('')}</div>`).join('')}`;
}

/* ---------- encyclopédie ---------- */
const DB_T = [['unites', 'u'], ['batiments', 'b'], ['technos', 't']];
const panIds = (pan, k) => Object.keys(A.o).filter(id => A.o[id].k === k && A.panth[pan].dieux.some(g => A.own[id]?.has(g))).sort(ageTri);
function aomDbRows(pan, k, q = '') {
  const nq = searchNorm(q), l = panIds(pan, k).filter(id => { const x = A.o[id]; return !nq || searchNorm(`${x.n} ${x.en} ${aKind(x)}`).includes(nq); });
  const all = A.panth[pan].dieux;
  return l.length ? byAge(l, id => { const own = all.filter(g => A.own[id].has(g)); return dbi(id, `${k === 't' ? esc(A.o[id].d) : aKind(A.o[id])}${own.length < all.length ? `<em class="mgk only">${own.map(g => esc(G_(g).nom)).join(', ')}</em>` : ''}`); }) : '<p class="muted">Rien ne correspond.</p>';
}
function aomDB(pan, type) {
  if (!A.panth[pan]) return `<h1 style="font-size:34px">Base de données</h1><p class="lead">Unités, bâtiments et technologies de chaque panthéon, avec coûts et statistiques tirés des fichiers du jeu.</p><div class="gallery">${A.base.pantheons.map(p => `<a class="gcard" href="#/aom/db/${p.id}/unites"><div class="gc aomb" style="background-image:url(${art(p.dieux[0])})"></div><div class="gb"><b>${p.nom}</b><p>${panIds(p.id, 'u').length} unités, ${panIds(p.id, 'b').length} bâtiments, ${panIds(p.id, 't').length} technologies</p></div></a>`).join('')}</div>`;
  const [t, k] = DB_T.find(x => x[0] === type) || DB_T[0], P = A.panth[pan];
  return aHead(P.dieux[0], 'Base de données', P.nom, `données du jeu ${A.base.donnees}, équilibrage ${A.base.patch} ajouté`) +
    `<div class="filters">${A.base.pantheons.map(p => `<a class="chip ${p.id === pan ? 'on' : ''}" href="#/aom/db/${p.id}/${t}">${p.nom}</a>`).join('')}</div>
    <nav class="tabs" style="margin-top:8px">${DB_T.map(([s, x]) => `<a href="#/aom/db/${pan}/${s}" class="${s === t ? 'on' : ''}">${AOM_T[x][1]} (${panIds(pan, x).length})</a>`).join('')}</nav>
    <div class="dbbar"><input type="search" placeholder="Filtrer : nom français, nom anglais, type…" data-aomq="${pan}|${k}" aria-label="Filtrer"></div><div data-aomlist>${aomDbRows(pan, k)}</div>`;
}
const statBox = x => `<div class="stat">${x.hp ? `<div><b>${fr1(x.hp)}</b>Points de vie</div>` : ''}<div><b>${x.ar[0]} %</b>Armure, tranchant</div><div><b>${x.ar[1]} %</b>Armure, perforant</div><div><b>${x.ar[2]} %</b>Armure, écrasement</div>${x.sp ? `<div><b>${fr1(x.sp)}</b>Vitesse</div>` : ''}${x.los ? `<div><b>${fr1(x.los)}</b>Vue</div>` : ''}${x.pop ? `<div><b>${x.pop}</b>Population</div>` : ''}</div>`;
const DMG = ['tranchant', 'perforant', 'écrasement', 'divin'];
const weaponRow = w => `<div class="wp"><b>${esc(w.t)}</b> · ${w.d.map((n, i) => n ? `<b>${fr1(n)}</b> ${DMG[i]}` : '').filter(Boolean).join(' + ')}${w.s ? ` toutes les ${fr1(w.s)} s` : ''}${w.r > 2 ? ` · portée ${w.rm ? fr1(w.rm) + ' à ' : ''}${fr1(w.r)}` : ''}${w.cd ? ` · recharge ${fr1(w.cd)} s` : ''}${Object.entries(w.b || {}).map(([c, n]) => ` · <em class="${n < 1 ? 'neg' : ''}">×${fr1(n)} contre ${AOM_CL[c]}</em>`).join('')}</div>`;
/* multiplicateur le plus fort d'une unité contre une classe */
const bonusVs = (x, c) => Math.max(0, ...(x.w || []).map(w => w.b?.[c] || 0));
function aomE(id) {
  const x = A.o[id]; if (!x || !A.own[id]) return aom404();
  const gs = Object.keys(A.base.dieux).filter(g => A.own[id].has(g)), by = [...(A.by[id] || [])], mi = [...(A.mi[id] || [])];
  const noms = [...new Set(by.map(b => A.o[b].n))].map(n => { const b = by.find(y => A.o[y].n === n); return `<a class="elink" href="#/aom/e/${b}">${esc(n)}</a>`; });
  let body = '';
  if (x.k === 'u' || x.k === 'b') {
    body = `<div class="sec-title"><h2>Statistiques de base</h2><span class="muted" style="font-size:13px">sans amélioration ni bonus de dieu</span></div>${aCost(x.c)}${statBox(x)}${x.w.map(weaponRow).join('')}`;
    if (x.k === 'b' && !x.w.length) body += '<p class="muted fine">N\'attaque pas à l\'état de base.</p>';
  } else if (x.k === 't') body = `<div class="sec-title"><h2>Coût</h2></div>${aCost(x.c) || ''}${!x.c.some(Boolean) ? '<p class="muted">Gratuite ou automatique.</p>' : ''}${x.ti ? '<p class="muted fine">Coût relevé à la main par aomtechtree.com : le fichier du jeu ne le donne pas directement.</p>' : ''}`;
  else if (!x.passif) body = `<div class="sec-title"><h2>Coût</h2></div>${favCost(x)}<p class="muted fine">Premier lancement gratuit, coût en faveur ensuite.</p>`;
  if (x.k === 'u') {
    const cl = x.cl || [], fort = [], faible = [];
    Object.keys(AOM_CL).forEach(c => { const b = bonusVs(x, c); if (b > 1) fort.push([c, b]); else if (b && b < 1) faible.push([c, b]); });
    const cont = Object.keys(A.o).filter(y => y !== id && A.o[y].k === 'u' && !(A.o[y].cl || []).includes('vil')).map(y => [y, Math.max(...['inf', 'arc', 'cav', 'siege', 'hum', 'arcship', 'ccship'].filter(c => cl.includes(c)).map(c => bonusVs(A.o[y], c)), 0)]).filter(p => p[1] > 1).sort((a, b) => b[1] - a[1] || ageTri(a[0], b[0]));
    body += `<div class="sec-title"><h2>${hic('vs')}Forces et faiblesses</h2><span class="muted" style="font-size:13px">multiplicateurs de dégâts du jeu</span></div><div class="grid g2">
      <div class="card"><h3>Il frappe plus fort contre</h3>${fort.length ? `<ul class="list">${fort.sort((a, b) => b[1] - a[1]).map(([c, n]) => `<li class="fb"><b>×${fr1(n)}</b><span>${AOM_CL[c]}</span></li>`).join('')}</ul>` : '<p class="muted" style="margin:0">Aucun bonus : dégâts réguliers.</p>'}${faible.length ? `<ul class="list" style="margin-top:10px">${faible.map(([c, n]) => `<li class="fb bad"><b>×${fr1(n)}</b><span>${AOM_CL[c]}</span></li>`).join('')}</ul>` : ''}</div>
      <div class="card"><h3>Ce qui le contre</h3>${cl.includes('myth') ? '<p style="margin:0"><b>Les héros</b>, qui ont de gros bonus contre toutes les unités mythiques.</p>' : cont.length ? `<div class="uql">${cont.slice(0, 8).map(([y, n]) => dbi(y, `×${fr1(n)} · ${[...new Set([...A.own[y]].map(g => A.panth[G_(g).pan].nom))].join(', ')}`)).join('')}</div>${cont.length > 8 ? `<p class="muted fine">et ${cont.length - 8} autres</p>` : ''}` : '<p class="muted" style="margin:0">Aucune unité n\'a de multiplicateur particulier contre elle.</p>'}</div></div>
      <p style="margin-top:12px"><a class="btn" href="#/aom/comparer/${id}">Comparer avec une autre unité →</a></p>`;
  }
  if (x.k === 'b') { const l = Object.keys(A.o).filter(y => A.by[y]?.has(id)).sort(ageTri); if (l.length) body += `<div class="sec-title"><h2>Ce qu'on y fait</h2></div>${byAge(l)}`; }
  const pans = A.base.pantheons.filter(p => p.dieux.some(g => gs.includes(g)));
  return aHead(gs[0], `Encyclopédie · ${AOM_T[x.k][0]}`, esc(x.n), `${aKind(x)} · dès l'${AOM_AGES[A.age[id]]}`, aico(id, 'lg')) +
    `<div class="layout" style="margin-top:18px"><div><div class="aomline">${enTag(x.en, x.n)}${noms.length ? `<span class="muted">${x.k === 't' ? 'Se recherche dans' : 'Se forme dans'} : ${noms.join(', ')}</span>` : ''}</div><p class="lead" style="margin-top:8px">${esc(x.d)}</p>${x.maj ? `<div class="callout"><b>Patch ${A.base.patch}</b> · ${esc(x.maj)}. Les chiffres affichés en tiennent compte.</div>` : ''}${body}</div>
    <aside class="aside">${mi.length ? `<div class="card"><h3>Avec le dieu mineur</h3><div class="exs">${mi.map(mLink).join('')}</div></div>` : ''}<div class="card"><h3>Disponible chez</h3>${gs.length === 23 ? '<p style="margin:0">Tous les dieux majeurs.</p>' : pans.map(p => `<p class="muted fine" style="margin:8px 0 6px">${p.nom}</p><div class="exs">${p.dieux.filter(g => gs.includes(g)).map(gLink).join('')}</div>`).join('')}</div></aside></div>`;
}

/* ---------- comparateur ---------- */
function aomComparer(a, b) {
  const U = Object.keys(A.o).filter(id => A.o[id].k === 'u' && A.own[id]);
  if (!U.includes(a)) a = 'hoplite'; if (!U.includes(b)) b = a === 'raiding-cavalry' ? 'hoplite' : 'raiding-cavalry';
  const opt = s => A.base.pantheons.map(p => `<optgroup label="${p.nom}">${U.filter(id => p.dieux.includes([...A.own[id]][0])).sort((x, y) => A.o[x].n.localeCompare(A.o[y].n, 'fr')).map(id => `<option value="${id}" ${id === s ? 'selected' : ''}>${esc(A.o[id].n)}</option>`).join('')}</optgroup>`).join('');
  const X = A.o[a], Y = A.o[b];
  const row = (l, f, dir = 1) => { const x = f(X), y = f(Y); return `<tr><td>${l}</td>${[[x, y], [y, x]].map(([m, o]) => `<td class="${m !== o && dir && (m > o) === (dir > 0) ? 'win' : ''}">${m ? fr1(m) : '-'}</td>`).join('')}</tr>`; };
  const main = u => u.w[0] || { d: [0, 0, 0, 0] }, dmg = u => u.w.length ? +(main(u).d.reduce((s, n) => s + n, 0) / (main(u).s || 1)).toFixed(1) : 0;
  const vs = (u, v) => Math.max(1, ...(v.cl || []).map(c => bonusVs(u, c)));
  const phrase = (u, v) => { const m = vs(u, v); return m > 1 ? `<li><b>${esc(u.n)}</b> a un multiplicateur de <b>×${fr1(m)}</b> contre ${esc(v.n)}.</li>` : ''; };
  return `<h1 style="font-size:34px">Comparateur d'unités</h1><p class="lead">Deux unités côte à côte, avec leurs valeurs de base. La meilleure est en vert.</p>
  <div class="picker"><label>Unité 1<select data-aomcmp="a">${opt(a)}</select></label><span class="vs">contre</span><label>Unité 2<select data-aomcmp="b">${opt(b)}</select></label></div>
  <div class="tw" style="margin-top:16px"><table class="cmpt"><tr><th></th>${[a, b].map(id => `<th><a class="mcell" href="#/aom/e/${id}">${aico(id)}<span><b>${esc(A.o[id].n)}</b><small>${aKind(A.o[id])}</small></span></a></th>`).join('')}</tr>
    <tr><td>Coût</td><td>${aCost(X.c, false)}</td><td>${aCost(Y.c, false)}</td></tr>${row('Formation (s)', u => u.c[4], -1)}${row('Population', u => u.pop || 0, -1)}${row('Points de vie', u => u.hp)}${row('Armure, tranchant (%)', u => u.ar[0])}${row('Armure, perforant (%)', u => u.ar[1])}${row('Armure, écrasement (%)', u => u.ar[2])}${row('Dégâts par seconde, attaque principale', dmg)}${row('Portée', u => main(u).r > 2 ? main(u).r : 0)}${row('Vitesse', u => u.sp || 0)}${row('Vue', u => u.los || 0, 1)}</table></div>
  ${phrase(X, Y) || phrase(Y, X) ? `<div class="callout" style="margin-top:14px"><ul style="margin:0;padding-left:18px">${phrase(X, Y)}${phrase(Y, X)}</ul></div>` : ''}
  <p class="muted fine">Dégâts par seconde calculés sans armure ni multiplicateur. Ce n'est pas une simulation de combat.</p>`;
}

/* ---------- apprendre, outils, sources ---------- */
function aomBases() {
  const c = (id, t, d) => `<a class="mc" href="#/aom/e/${id}">${aico(id)}<div><b>${t}</b><p>${d}</p></div></a>`;
  return aHead('poseidon', 'Apprendre', 'Les bases', 'Ce qu\'il faut comprendre avant sa première partie de Mythology.') + `
  <div class="sec-title"><h2>${hic('target')}Qui bat qui</h2></div><p class="lead">Un triangle pour les soldats humains, un autre pour le mythique.</p><div class="meca">
    ${c('hoplite', 'Infanterie, contre la cavalerie', 'Lente mais solide. Elle craint les soldats à distance.')}${c('toxotes', 'Soldats à distance, contre l\'infanterie', 'Ils frappent avant le contact. La cavalerie les rattrape.')}${c('hippeus', 'Cavalerie, contre les soldats à distance', 'Rapide, idéale pour harceler. L\'infanterie l\'arrête.')}
    ${c('minotaur', 'Unités mythiques, contre les soldats humains', 'Puissantes, mais payées en faveur. Les héros les démontent.')}${c('jason-hero-tc', 'Héros, contre les unités mythiques', 'Et contre les Titans. Peu rentables contre des soldats humains.')}${c('petrobolos', 'Siège, contre les bâtiments', 'Faible contre tout le reste : protège-le.')}</div>
  <div class="callout" style="margin-top:14px">Certaines unités sont des <b>unités de contre</b> et cassent le triangle (par exemple une cavalerie faite pour battre la cavalerie). La fiche de chaque unité donne ses multiplicateurs exacts.</div>
  <div class="sec-title"><h2>${hic('starf', 'gold')}La faveur</h2><a href="#/aom/pantheons">Comment la gagner →</a></div><div class="card"><p style="margin:0">C'est la quatrième ressource, à la place de la pierre d'AoE IV. Elle paie les unités mythiques, certaines technologies et les relances de pouvoirs. Chaque panthéon la gagne à sa façon.</p></div>
  <div class="sec-title"><h2>${hic('bulb')}Les pouvoirs divins</h2><a href="#/aom/pouvoirs">Tous les pouvoirs →</a></div><div class="card"><ul class="list"><li>Le premier lancement est gratuit.</li><li>Il se recharge avec le temps, puis coûte de la faveur, de plus en plus cher à chaque usage.</li><li>Les héros résistent à certains pouvoirs, comme la Malédiction.</li></ul></div>
  <div class="sec-title"><h2>${hic('clock')}Les âges</h2></div><div class="tw"><table><tr><th>Âge</th><th>Ce qu'il débloque</th></tr><tr><td><b>Archaïque</b></td><td>Économie, Temple, pouvoir de ton dieu majeur.</td></tr><tr><td><b>Classique</b></td><td>Premier dieu mineur, bâtiments militaires, Armurerie et Marché.</td></tr><tr><td><b>Héroïque</b></td><td>Deuxième dieu mineur, forteresses et siège.</td></tr><tr><td><b>Mythique</b></td><td>Troisième dieu mineur, dernières améliorations, Merveille et Porte du Titan.</td></tr></table></div>
  <p class="src">D'après les textes d'aide du jeu.</p>`;
}
const aomPantheons = () => aHead('odin', 'Apprendre', 'Les 7 panthéons', 'Comment chacun gagne sa faveur, son style et ses dieux.') +
  A.base.pantheons.map(p => `<div class="sec-title" id="pan-${p.id}"><h2>${p.nom}</h2><a href="#/aom/histoire/${p.id}">Son histoire →</a></div><div class="card"><dl class="kv"><dt>Faveur</dt><dd>${esc(p.faveur)}</dd><dt>Style</dt><dd>${esc(p.trait)}</dd>${p.eclaireur ? `<dt>Éclaireur</dt><dd>${esc(p.eclaireur)}</dd>` : ''}<dt>Dieux majeurs</dt><dd><div class="exs">${p.dieux.map(gLink).join('')}</div></dd></dl></div>`).join('') + '<p class="src">D\'après les textes d\'aide du jeu.</p>';
const aomApprendre = () => aHead('odin', 'Apprendre', 'Apprendre à jouer', 'Les règles propres à Mythology, puis les différences entre panthéons.') + `<div class="quick" style="margin-top:18px">${tile('#/aom/bases', 'guide', 'Les bases', 'Contres, faveur, pouvoirs, âges')}${tile('#/aom/pantheons', 'book', 'Les 7 panthéons', 'Faveur, style et dieux de chacun')}${tile('#/aom/histoire', 'scroll', 'Histoire et mythes', 'Qui sont les dieux, du majeur au mineur')}${tile('#/aom/bo', 'bo', 'Build orders', 'Des ouvertures étape par étape')}${tile('#/aom/dieux', 'civs', 'Choisir son dieu', 'Les 23 dieux majeurs et leurs bonus')}</div>`;
const aomOutils = () => aHead('hades', 'Stratégie', 'Préparer une partie', 'Choisis ton ouverture et vérifie tes unités.') + `<div class="quick" style="margin-top:18px">${tile('#/aom/bo', 'bo', 'Build orders', `${A.bo.bo.length} builds sourcés`)}${tile('#/aom/comparer', 'scale', 'Comparateur d’unités', 'Deux unités côte à côte')}${tile('#/aom/bases', 'target', 'Qui bat qui', 'Le triangle des contres')}${tile('#/aom/mineurs', 'starf', 'Dieux mineurs', 'Comparer les choix de chaque âge')}</div>`;
const aomEncyclo = () => aHead('isis', 'Encyclopédie', 'Encyclopédie', 'Tout le contenu du jeu, tiré de ses fichiers de données.') + `<form class="psearch" data-qsearch style="margin-top:18px"><input name="q" type="search" placeholder="Une unité, un pouvoir, une techno, en français ou en anglais…" aria-label="Rechercher dans l'encyclopédie"><button class="btn primary" type="submit">Chercher</button></form><div class="quick" style="margin-top:18px">${tile('#/aom/db', 'db', 'Base de données', 'Unités, bâtiments et technos des 7 panthéons')}${tile('#/aom/dieux', 'civs', 'Dieux majeurs', 'Les 23, par panthéon')}${tile('#/aom/mineurs', 'starf', 'Dieux mineurs', `Les ${Object.keys(A.base.mineurs).length}, par âge`)}${tile('#/aom/histoire', 'scroll', 'Histoire et mythes', 'Les récits derrière les 92 dieux')}${tile('#/aom/pouvoirs', 'bulb', 'Pouvoirs divins', 'Effet, coût et recharge')}</div>`;
const aomPlus = () => `<h1 style="font-size:30px">Plus</h1>${AOM_NAV.filter(([t]) => t && t !== 'Apprendre').map(([t, hub, items]) => `<div class="sec-title"><h2>${t}</h2>${hub ? `<a href="#/${hub}">Tout voir →</a>` : ''}</div><div class="hits">${items.map(([, h, ic, l]) => `<a class="hit" href="#/${h}"><span class="mi bat">${icon(ic)}</span><span class="ht"><b>${l}</b></span></a>`).join('')}</div>`).join('')}<div class="sec-title"><h2>Hub</h2></div><div class="hits"><a class="hit" href="#/jeux"><span class="mi bat">${icon('more')}</span><span class="ht"><b>Changer de jeu</b></span></a></div>`;
function aomSources() {
  const sans = Object.keys(A.base.dieux).filter(g => !aBO(g).length);
  const li = (ev, t, d) => `<tr><td><span class="ev ${ev[0]}">${ev[1]}</span></td><td><b>${t}</b></td><td>${d}</td></tr>`;
  const S = ['p', 'Sourcé'], M = ['e', 'À nuancer'], N = ['m', 'Manquant'];
  return `<h1 style="font-size:34px">Sources et fiabilité</h1><p class="lead">Ce qui est solide, ce qui l'est moins, et ce qui manque.</p>
  <div class="tw"><table><tr><th>État</th><th>Contenu</th><th>D'où ça vient</th></tr>
    ${li(S, 'Coûts, statistiques, arbres des dieux', `Fichiers du jeu au niveau du patch ${A.base.donnees}, repris de <a href="https://aomtechtree.com/" target="_blank" rel="noopener">aomtechtree.com ↗</a> (projet libre). J'y ai ajouté l'équilibrage du ${A.base.patch} pour l'Archère amazone, les murs, les tours et le Lycaon. Écarts connus : l'Homme-scorpion (dégâts dans la durée baissés au 19.16764) et quelques effets spéciaux du 19.18883, comme ceux de l'Oni et de la Sirène, ne sont pas chiffrés ici.`)}
    ${li(S, 'Bonus des dieux majeurs et faveur', 'Textes et valeurs du jeu.')}
    ${li(S, 'Patch en cours', `<a href="${esc(A.meta.patch.url)}" target="_blank" rel="noopener">Notes officielles ↗</a> du ${fmtDate(A.meta.patch.date)}.`)}
    ${li(M, 'Noms et descriptions en français', 'Traduction maison : je n\'ai pas trouvé de fichier public avec les noms français officiels. Un nom peut donc différer de ton jeu, c\'est pour ça que le nom anglais officiel est toujours affiché.')}
    ${li(S, 'Histoire et mythes', 'Résumés écrits pour ce site à partir d\'articles Wikipédia, cités sous chaque dieu avec les textes anciens dont ils parlent. Les mythes ont souvent plusieurs versions : les principales divergences et les interprétations modernes sont signalées. Je n\'ai pas dépouillé les textes anciens eux-mêmes.')}
    ${li(M, 'Premier pouvoir gratuit', 'Règle donnée par des guides de joueurs. Les fichiers du jeu ne donnent que le coût de base, sa hausse et la recharge.')}
    ${li(M, 'Taux de victoire', `<a href="${esc(A.meta.source.url)}" target="_blank" rel="noopener">aomstats.io ↗</a>, relevé figé du ${fmtDate(A.meta.maj)}. Le site ne précise pas clairement quels modes et quels niveaux entrent dans le total.`)}
    ${li(M, 'Build orders', `${A.bo.bo.length} guides publiés, résumés et traduits. ${A.bo.bo.filter(oldBo).length} ont plus d'un an et sont marqués « À revérifier ».`)}
    ${li(N, 'Builds sans source', `${sans.map(g => esc(G_(g).nom)).join(', ')}.`)}
    ${li(N, 'Matchups dieu contre dieu', 'Rien d\'assez solide pour l\'instant, donc pas de page.')}
  </table></div>`;
}
const aom404 = () => `<h1>Page introuvable</h1><p>Cette page n'existe pas dans le Codex Mythology.</p><a class="btn" href="#/aom">Retour à l'accueil</a>`;

/* ---------- recherche ---------- */
function aomIndex() {
  return A.idx ||= aomLoad().then(() => {
    const e = [];
    for (const g in A.base.dieux) { const G = G_(g); e.push({ k: 'dieu', n: G.nom, a: `${G.en} ${A.panth[G.pan].nom}`, s: `${A.panth[G.pan].nom} · ${G.focus}`, u: '#/aom/dieu/' + g, html: gico(g, 'sm') }); }
    for (const m in A.base.mineurs) { const X = A.base.mineurs[m]; e.push({ k: 'mineur', n: X.n, a: X.en, s: `${X.titre} · ${AOM_AGES[X.age]}`, u: '#/aom/mineur/' + m, html: mico(m, 'sm') }); }
    /* un même nom chez plusieurs panthéons (Forum, Temple…) : on précise lesquels */
    const noms = {}; for (const id in A.o) if (A.own[id]) (noms[A.o[id].k + A.o[id].n] ||= []).push(id);
    for (const id in A.o) { const x = A.o[id]; if (!A.own[id]) continue;
      const pans = [...new Set([...A.own[id]].map(g => A.panth[G_(g).pan].nom))], multi = noms[x.k + x.n].length > 1;
      e.push({ k: { u: 'unite', b: 'batiment', t: 'techno', p: 'pouvoir' }[x.k], n: x.n, a: x.en, s: multi ? `${pans.join(', ')} · ${x.d}` : x.d, u: '#/aom/e/' + id, html: aico(id, 'sm') }); }
    A.bo.bo.forEach(b => e.push({ k: 'bo', n: `${G_(b.d).nom} : ${b.nom}`, a: G_(b.d).en, s: b.but, u: `#/aom/bo/${b.d}/${b.id}`, html: gico(b.d, 'sm') }));
    A.base.pantheons.forEach(p => e.push({ k: 'page', n: `Histoire : ${p.nom}`, a: 'mythologie mythes', s: `Le panthéon et ses dieux, âge par âge`, u: '#/aom/histoire/' + p.id, html: `<span class="mi">${icon('scroll')}</span>` }));
    AOM_NAV.flatMap(n => n[2]).forEach(([, h, ic, l]) => e.push({ k: 'page', n: l, a: '', s: '', u: '#/' + h, html: `<span class="mi">${icon(ic)}</span>` }));
    return e.map(x => ({ ...x, _n: searchNorm(x.n), _a: searchNorm(x.a), _s: searchNorm(x.s), _tokens: searchNorm(x.n + ' ' + x.a).split(' ') }));
  }).catch(e => { A.idx = null; throw e; });
}

/* ---------- routeur ---------- */
async function aomRoute([r = '', a, b]) {
  await aomLoad();
  $('[data-mine]').innerHTML = aomMine();
  const V = { '': aomHome, dieux: aomDieux, dieu: aomDieu, mineurs: aomMineurs, mineur: aomMineur, pouvoirs: aomPouvoirs, bo: aomBO, db: aomDB, e: aomE, comparer: aomComparer, bases: aomBases, pantheons: aomPantheons, histoire: aomHistoire, apprendre: aomApprendre, outils: aomOutils, encyclopedie: aomEncyclo, plus: aomPlus, sources: aomSources, recherche: viewRecherche };
  return Object.hasOwn(V, r) ? V[r](a, b) : aom404();
}
const aomTitre = ([r, a]) => { const n = r === 'dieu' || r === 'bo' ? G_(a)?.nom : r === 'mineur' ? A.base?.mineurs[a]?.n : r === 'e' ? A.o[a]?.n : r === 'histoire' ? (A.panth?.[a] ? 'Histoire : ' + A.panth[a].nom : 'Histoire et mythes') : ''; return (n ? n + ' · ' : '') + 'Codex Mythology'; };

document.addEventListener('click', e => {
  const t = e.target.closest('[data-aom-pin],[data-aom-main]'); if (!t) return;
  const f = mesDieux(), g = t.dataset.aomPin || t.dataset.aomMain;
  store.set('aom.dieux', t.dataset.aomMain ? [g, ...f.filter(x => x !== g)].slice(0, 3) : f.includes(g) ? f.filter(x => x !== g) : [...f, g].slice(-3));
  route();
});
document.addEventListener('input', e => { if (e.target.matches('[data-aomq]')) { const [p, k] = e.target.dataset.aomq.split('|'); $('[data-aomlist]').innerHTML = aomDbRows(p, k, e.target.value); } });
document.addEventListener('change', e => { if (e.target.matches('[data-aomcmp]')) location.hash = `#/aom/comparer/${$('[data-aomcmp="a"]').value}/${$('[data-aomcmp="b"]').value}`; });
