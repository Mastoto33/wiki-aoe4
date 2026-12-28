/* Codex AoE IV — Vues : accueil, civilisations, fiche civ, build orders, matchups, Bien jouer.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* ---------- vues ---------- */
/* sélecteur de civ par drapeaux */
function flagPicker(cur) {
  const grp = t => D.civs.filter(c => c.type === t).map(c => `<button class="fp ${c.slug === cur ? 'on' : ''}" data-set-mine="${c.slug}" title="${esc(c.nom)}">${badge(c, 'fpf')}<span>${esc(nomCourt(c))}</span></button>`).join('');
  return `<div class="fpick"><small>Civilisations principales</small><div class="fpg">${grp('principale')}</div><small>Variantes</small><div class="fpg">${grp('variante')}</div></div>`;
}
const fmtDate = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
function metaBlock() {
  const M = D.meta; if (!M) return '';
  const mine = store.get('maCiv');
  const st = [...M.stats].sort((a, b) => b.wr - a.wr);
  const maxP = Math.max(...st.map(x => x.pr));
  const row = (x, i) => { const c = D.bySlug[x.civ]; if (!c) return ''; const d = x.wr - 50;
    return `<a class="wr ${x.civ === mine ? 'me' : ''}" href="#/civ/${c.slug}"><span class="rk">${i + 1}</span>${badge(c, 'sm')}<b>${esc(nomCourt(c))}</b>
      <span class="wbar"><i class="${d >= 0 ? 'p' : 'n'}" style="${d >= 0 ? 'left:50%' : `left:${50 + d * 5}%`};width:${Math.min(50, Math.abs(d) * 5)}%"></i></span>
      <span class="wv ${d >= 1 ? 'up' : d <= -1 ? 'dn' : ''}">${x.wr.toFixed(1).replace('.', ',')} %</span>
      <span class="pbar" title="Taux de sélection"><i style="width:${x.pr / maxP * 100}%"></i><em>${x.pr.toFixed(1).replace('.', ',')} %</em></span></a>`; };
  const TON = { up: ['up', 'En hausse'], down: ['down', 'En baisse'], mid: ['compass', 'Ajusté'] };
  const myStat = mine && M.stats.find(x => x.civ === mine);
  const myRank = myStat ? st.indexOf(myStat) + 1 : 0;
  const myNote = mine && M.patchnotes.find(x => x.civ === mine);
  return `
  <div class="sec-title"><h2>En ce moment</h2><a href="${esc(M.patch.url)}" target="_blank" rel="noopener">Notes du patch ↗</a></div>
  <div class="patchband">
    <div><span class="pill acc">${esc(M.patch.nom)}</span><b>Sorti le ${fmtDate(M.patch.date)}</b><span class="muted">${esc(M.patch.build)}</span></div>
    <ul>${M.general.map(g => `<li>${esc(g)}</li>`).join('')}</ul>
  </div>
  ${myStat ? `<div class="card mymeta">${badge(D.bySlug[mine], 'lg')}<div><small>Ta civ en ce moment</small><b>${esc(D.bySlug[mine].nom)} : ${myRank}<sup>e</sup> sur ${st.length}</b>
    <span>${myStat.wr.toFixed(1).replace('.', ',')} % de victoires, jouée dans ${myStat.pr.toFixed(1).replace('.', ',')} % des parties.</span>
    ${myNote ? `<span class="pn ${myNote.ton}">${icon(TON[myNote.ton][0])}<em>Patch ${esc(M.patch.nom.replace('Patch ', ''))}</em> ${esc(myNote.t)}</span>` : ''}</div></div>` : ''}
  <div class="metagrid">
    <div class="card trend">
      <h3>Ce qui marche</h3>
      ${M.tendances.map(t => `<div class="tr ${t.ton}"><div class="trf">${t.civs.map(s => D.bySlug[s] ? badge(D.bySlug[s], 'sm') : '').join('')}</div><div><b>${esc(t.t)}</b><p>${esc(t.d)}</p></div></div>`).join('')}
    </div>
    <div class="card ladder">
      <h3>Taux de victoire <small>${M.live ? '<span class="live"></span>en direct · classé 1v1, tous niveaux' : esc(M.source.detail)}</small></h3>
      <div class="wrhead"><span></span><span>Victoires (50 % au centre)</span><span>Joué</span></div>
      ${st.map(row).join('')}
      <p class="src">Source : <a href="${esc(M.source.url)}" target="_blank" rel="noopener">${esc(M.source.nom)}</a>, ${M.live ? `données en direct (${Math.round(M.live.n / 1000)} k parties du patch en cours, mises à jour toutes les 3 h)` : `relevé du ${fmtDate(M.maj)}`}. Un taux de victoire n'est pas une difficulté : une civ peu jouée par des spécialistes gagne plus.</p>
    </div>
  </div>
  <div class="sec-title"><h2>Stratégies du moment</h2></div>
  <div class="grid g2">${M.strats.map(x => { const c = D.bySlug[x.civ]; return `<a class="card strat" href="#/bo/${c.slug}"><div class="sc" style="background-image:url(${cover(c.slug)})">${badge(c, 'gf')}</div><div><div style="display:flex;gap:6px;flex-wrap:wrap">${butTag(x)}<span class="pill">${esc(nomCourt(c))}</span></div><b>${esc(x.t)}</b><p>${esc(x.d)}</p></div></a>`; }).join('')}</div>
  <div class="sec-title"><h2>Ce que le patch a changé</h2><a href="${esc(M.patch.url)}" target="_blank" rel="noopener">Tout le détail ↗</a></div>
  <div class="pnotes">${M.patchnotes.map(n => { const c = D.bySlug[n.civ]; return `<a class="pnote ${n.ton}" href="#/civ/${c.slug}">${badge(c, 'sm')}<div><b>${esc(nomCourt(c))}</b><span class="tag">${icon(TON[n.ton][0])}${TON[n.ton][1]}</span><p>${esc(n.t)}</p></div></a>`; }).join('')}</div>`;
}

function viewHome() {
  const mine = store.get('maCiv');
  const c = mine && D.bySlug[mine];
  const last = store.get('lastBuild');
  const recent = last && D.bySlug[last.civ] && typeof last.id === 'string' && typeof last.name === 'string' ? last : null;
  return `
  ${homeHead('iv')}
  <div class="hero">
    <div class="hl">
    <div class="card">
      <p class="lead">Prépare ta stratégie, entraîne tes ouvertures et retrouve les informations du jeu en quelques secondes.</p>
      <div class="home-actions">
        <a class="btn primary" href="#/bo${c ? '/' + c.slug : ''}">${icon('bo')}Choisir un build order</a>
        <a class="btn" href="#/matchups">Préparer un matchup</a>
        <a class="btn" href="#/civs">Explorer les civilisations</a>
      </div>
      ${recent ? `<div class="home-recent"><span class="muted">Dernier build consulté</span><a href="${buildUrl(recent.civ,recent.id)}">${badge(D.bySlug[recent.civ],'sm')}<b>${esc(recent.name)}</b></a>${recent.training ? `<a class="btn sm" href="${buildUrl(recent.civ,recent.id,true)}">${icon('play')}S’entraîner à nouveau</a>` : ''}</div>` : ''}
    </div>
    <div class="quick hq">
      ${tile('#/apprendre', 'guide', 'Apprendre', 'Parcours par niveau, exercices et réflexes')}
      ${tile('#/encyclopedie', 'db', 'Encyclopédie', 'Unités, bâtiments, technos, landmarks')}
      ${tile('#/outils', 'target', 'Préparer une partie', 'Builds, matchups et comparateurs')}
      ${tile('#/profil', 'user', 'Ma progression', 'Bilan de mes parties et débrief des défaites')}
    </div>
    </div>
    <div class="card minecard ${c ? '' : 'vide'}">
      <div class="mclabel">Ma civ</div>
      ${c ? `<a href="#/civ/${c.slug}" class="mchead">${badge(c, 'lg')}<div><h2 class="display" style="font-size:22px">${esc(c.nom)}</h2>${stars(c.diff)}</div></a>
        <p class="muted" style="margin:0 0 12px;font-size:14px">${esc(c.retenir || c.style)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn sm" href="#/bo/${c.slug}">Ses build orders</a><a class="btn sm" href="#/matchups/${c.slug}">Ses matchups</a></div>
        ${favs().length > 1 ? `<div class="mcother"><span class="muted">Aussi :</span>${favs().slice(1).map(s => `<a href="#/civ/${s}">${badge(D.bySlug[s], 'sm')}${esc(nomCourt(D.bySlug[s]))}</a>`).join('')}</div>` : ''}
        <div class="mclinks"><details class="chg"><summary>Changer de civ principale</summary>${flagPicker(c.slug)}</details><a href="#/profil">Ma progression →</a></div>`
      : `<p>Épingle ta civilisation pour retrouver ses builds et matchups ici.</p><details class="home-pick"><summary class="btn">Choisir ma civilisation</summary>${flagPicker('')}</details><a class="home-quiz" href="#/quiz">Je ne sais pas laquelle choisir →</a>`}
    </div>
  </div>

  <div data-home-meta>${metaBlock()}</div>`;
}

function viewCivs(params) {
  const f = Object.assign({ origine: 'tout', diff: 0, dlc: 'tout' }, store.get('filtres', {}), params);
  const ok = c => (f.origine === 'tout' || c.origine === f.origine) && (!f.diff || c.diff === f.diff) && (f.dlc === 'tout' || c.dlc === f.dlc);
  const chip = (k, v, l) => `<button class="chip ${f[k] === v ? 'on' : ''}" data-filter="${k}" data-v="${v}">${l}</button>`;
  const sep = '<span style="width:1px;background:var(--line);margin:0 4px"></span>';
  const princ = D.civs.filter(c => c.type === 'principale' && ok(c)), vars = D.civs.filter(c => c.type === 'variante' && ok(c));
  return `<h1 class="ptitre">Civilisations</h1>
  <p class="lead">Les ${D.civs.length} civilisations du jeu : ${D.civs.filter(c => c.type === 'principale').length} principales et ${D.civs.filter(c => c.type === 'variante').length} variantes. Une variante reprend une civ principale et change une partie de ses unités, bonus et monuments. Les fiches marquées <span class="dot" style="position:static">Fiche complète</span> ont aussi leurs build orders détaillés.</p>
  <div class="filters">
    ${['tout', 'Europe', 'Asie', 'Moyen-Orient', 'Afrique'].map(o => chip('origine', o, o === 'tout' ? 'Toutes origines' : o)).join('')}
    ${sep}${[0, 1, 2, 3].map(d => `<button class="chip ${f.diff === d ? 'on' : ''}" data-filter="diff" data-v="${d}">${d ? stars(d) : 'Toute difficulté'}</button>`).join('')}
  </div>
  <div class="filters" style="margin-top:-6px">${chip('dlc', 'tout', 'Toutes les extensions')}${Object.entries(D.dlcs).map(([k, l]) => `<button class="chip ${f.dlc === k ? 'on' : ''}" data-filter="dlc" data-v="${k}">${k === 'base' ? '' : `<img class="dlci" src="img/dlc/${k}.png" alt="">`}${esc(l)}</button>`).join('')}</div>
  ${princ.length ? `<div class="sec-title"><h2>Civilisations principales</h2><span class="muted" style="font-size:13px">${princ.length}</span></div><div class="gallery">${princ.map(civCard).join('')}</div>` : ''}
  ${vars.length ? `<div class="sec-title"><h2>Variantes</h2><span class="muted" style="font-size:13px">${vars.length}</span></div><div class="gallery">${vars.map(civCard).join('')}</div>` : ''}
  ${princ.length + vars.length ? '' : '<p class="muted">Aucune civ avec ces filtres.</p>'}`;
}

async function viewCiv(slug, tab = 'apercu') {
  const c = D.bySlug[slug];
  if (!c) return viewNotFound();
  const f = await fiche(slug);
  const base = c.base ? D.bySlug[c.base] : null;
  const mine = store.get('maCiv') === slug;
  const [db, hist] = await Promise.all([dbCiv(slug), histoire(slug)]);
  const isDb = DBT.some(t => t[0] === tab);
  const tabs = [['apercu', 'Aperçu'], ...(f ? [['bo', `Build orders (${f.bo.length})`], ['landmarks', 'Landmarks'], ['matchups', 'Matchups']] : []), ['unites', 'Unités & bâtiments'], ...(hist || f ? [['histoire', 'Histoire']] : [])];
  if (!isDb && !tabs.some(t => t[0] === tab)) tab = 'apercu';

  const head = `<div class="cover"><i style="background-image:url(${cover(c.slug)})"></i></div><div class="civhead">${badge(c, 'lg')}<div>
      <h1>${esc(c.nom)}</h1>
      <div class="meta">${stars(c.diff)}<span class="pill" data-o="${esc(c.origine)}">${esc(c.origine)}</span><span class="pill">${esc(c.periode)}</span>${base ? `<a class="pill acc" href="#/civ/${base.slug}" style="text-decoration:none">Variante de ${esc(nomCourt(base))}</a>` : ''}${dlcTag(c)}</div>
    </div>
    <div class="acts">
      ${favs().includes(slug) ? `${mine ? `<span class="pill">${icon('star')}Ma civ principale</span>` : `<button class="btn sm" data-fav-main="${slug}">${icon('star')}Mettre en principale</button>`}<button class="btn sm" data-fav="${slug}">${icon('check')}Dans mes civs · retirer</button>`
        : `<button class="btn sm" data-fav="${slug}">${icon('star')}Ajouter à mes civs</button>`}
    </div></div>
    ${f?.citation ? `<p class="quote">« ${esc(f.citation)} »</p>` : ''}`;

  const tabsHtml = `<nav class="tabs">${tabs.map(([k, l]) => `<a href="#/civ/${slug}${k === 'apercu' ? '' : '/' + k}" class="${tab === k || (k === 'unites' && isDb) ? 'on' : ''}">${l}</a>`).join('')}</nav>`;
  if (isDb) return head + tabsHtml + dbBlock(slug, tab, '#/civ/' + slug).replace('<nav class="tabs" style="margin-top:8px">', '<nav class="tabs sub">');
  if (tab === 'histoire' && hist) return head + tabsHtml + pageHistoire(hist, c, await guideHist(slug));
  if (!f) return head + tabsHtml + viewCivLight(c, db);

  const aside = `<aside class="aside">
    <div class="card"><h3>À retenir</h3><p style="margin:0">${esc(c.retenir || c.style)}</p></div>
    <div class="card"><h3>Landmarks conseillés</h3><ul class="list">${[1, 2, 3, 4].map(a => { const l = f.landmarks.find(x => x.age === a && x.reco); return l ? `<li class="lml">${ficheIcon(slug, l, 'batiments')}<div><span class="muted" style="font-size:12px">${AGE_SHORT[a]}</span><b>${esc(l.nom)}</b></div></li>` : ''; }).join('')}</ul></div>
    ${duelsResume(slug)}
    ${focusOf(slug).map(F => `<a class="card focc" href="#/savoir/${F[0]}">${focusIco(F)}<div><small>Focus mécanique</small><b>${esc(F[1])}</b></div></a>`).join('')}
    ${f.variantes.length ? `<div class="card"><h3>Variantes</h3><div class="exs">${f.variantes.map(civLink).join('')}</div></div>` : ''}
  </aside>`;

  let body = '';
  if (tab === 'apercu') {
    body = `<p class="lead" style="margin-top:0">${esc(f.intro)}</p>
      ${f.change?.length && base ? `<div class="sec-title"><h2>${hic('compass')}Ce qui change par rapport aux ${esc(nomCourt(base))}</h2><a href="#/civ/${base.slug}">Fiche ${esc(nomCourt(base))} →</a></div>${meca(slug, f.change)}` : ''}
      <div class="grid g2" style="margin-top:18px">
        <div class="card"><h2 style="font-size:16px;margin-bottom:12px">${hic("up","good")}Forces</h2><ul class="list">${f.forces.map(x => `<li class="fb"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join('')}</ul></div>
        <div class="card"><h2 style="font-size:16px;margin-bottom:12px">${hic("down","bad")}Faiblesses</h2><ul class="list">${f.faiblesses.map(x => `<li class="fb bad"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join('')}</ul></div>
      </div>
      <div class="sec-title"><h2>${hic("clock")}Stratégie par âge</h2></div>
      <div class="tw"><table><tr><th>Âge</th><th>Priorités</th><th>Focus</th></tr>${f.phases.map(p => `<tr><td><b>${AGE_SHORT[p.age]}</b></td><td><div class="prio">${(ic => ic ? `<span class="sics">${ic}</span>` : '')(gameIcons(slug, p.prio, 3))}<span>${esc(p.prio)}</span></div></td><td><span class="pill">${esc(p.focus)}</span></td></tr>`).join('')}</table></div>
      <div class="sec-title"><h2>${hic("helmet")}Unités clés</h2></div>
      <div class="meca">${f.unites.map(u => `<div class="mc">${ficheIcon(slug, u, 'unites') || `<span class="mi mil">${icon('helmet')}</span>`}<div><b>${u.id ? `<a class="elink" href="${eUrl('unites', u.id, slug)}">${esc(u.nom)}</a>` : esc(u.nom)}</b> <span class="muted" style="font-size:13px">${esc(u.role)}</span><p>${hl(u.cap)}</p></div></div>`).join('')}</div>
      <div class="sec-title"><h2>${hic('starf', 'gold')}Mécaniques uniques</h2><span class="muted" style="font-size:13px">survole une icône pour le détail</span></div>
      ${mecaFusion(slug, f, db)}
      ${db ? `<details class="offi"><summary>${icon('scroll')}Bonus de civilisation chiffrés (texte officiel du jeu)</summary>${officielGroupes(slug, db, true)}</details>` : ''}
      <div class="sec-title"><h2>${hic("bulb")}Pro tips</h2></div>
      <div class="grid g2">${f.tips.map(t => `<div class="card tip">${gameIcon(slug, t.t + ' ' + t.d) || `<span class="mi">${icon('bulb')}</span>`}<div><b>${esc(t.t)}</b><div style="font-size:14px;margin-top:4px">${esc(t.d)}</div></div></div>`).join('')}</div>`;
  } else if (tab === 'bo') {
    body = `<p class="lead" style="margin-top:0">Choisis le build selon ce que tu veux faire de ta partie, puis suis le tableau étape par étape : population, villageois par ressource et action à faire.</p>
      <div class="grid g2" style="margin-top:14px">${f.bo.map(b => boCard(c, b)).join('')}</div>
      ${f.bo.map(b => boDetail(c, b)).join('')}`;
  } else if (tab === 'landmarks') {
    const lAges = [1, 2, 3, 4].filter(a => f.landmarks.some(l => l.age === a));
    body = lAges.map((a, k) => `<div class="sec-title" style="${k === 0 ? 'margin-top:0' : ''}"><h2>${AGES[a]}</h2></div>
      <div class="grid g2">${f.landmarks.filter(l => l.age === a).map(l => `<div class="card" style="${l.reco ? 'border-color:var(--accent)' : ''}">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><div class="lmt">${ficheIcon(slug, l, 'batiments') || `<span class="mi bat">${icon('castle')}</span>`}<h3 style="font-size:16px">${l.id ? `<a class="elink" href="${eUrl('batiments', l.id, slug)}">${esc(l.nom)}</a>` : esc(l.nom)}</h3></div>${l.reco ? '<span class="pill acc">Conseillé</span>' : l.tag ? `<span class="pill">${esc(l.tag)}</span>` : ''}</div>
        <p style="margin:8px 0;font-size:14px">${esc(l.effet)}</p><p class="muted" style="margin:0;font-size:13.5px">→ ${esc(l.conseil)}</p></div>`).join('')}</div>`).join('');
  } else if (tab === 'matchups') {
    body = `<p class="lead" style="margin-top:0">Comment jouer contre chaque type d’adversaire, avec le taux de victoire réel des ${esc(nomCourt(c))} dans chaque duel.</p>
      ${verdictLegende()}
      <div class="tw muttw" style="margin-top:10px"><table><tr><th>Adversaire</th><th>Comment jouer</th></tr>${f.matchups.map(m => `<tr><td><b>${esc(m.type)}</b><div class="duels">${m.ex.filter(s => s !== slug).map(s => duelChip(slug, s)).join('')}</div></td><td>${esc(m.comment)}</td></tr>`).join('')}</table></div>
      ${(l => l.length ? `<div class="sec-title"><h2>${hic('vs')}Les autres duels</h2><span class="muted" style="font-size:13px">sans conseil dédié dans la fiche</span></div><div class="duels">${l.map(s => duelChip(slug, s)).join('')}</div>` : '')(duelsDe(slug).map(x => x.c.slug).filter(s => !f.matchups.some(m => m.ex.includes(s))))}
      <p class="muted fine">Source : ${verdictSource()}. Un taux décrit la moyenne des joueurs, pas ta partie.</p>
      <p style="margin-top:16px"><a class="btn" href="#/matchups/${slug}">Préparer un matchup précis →</a></p>`;
  } else if (tab === 'histoire') {
    body = `<div class="card"><h2 class="display" style="font-size:20px;margin-bottom:10px">${esc(f.histoire.titre)}</h2><p style="margin:0;font-size:15.5px">${esc(f.histoire.resume)}</p></div>
      <div class="callout" style="margin-top:14px"><b>Le saviez-vous ?</b> ${esc(f.histoire.saviez)}</div>`;
  }
  return head + tabsHtml + `<div class="layout"><div>${body}</div>${aside}</div>`;
}

function viewCivLight(c, db) {
  const vs = D.matchups.civs[c.slug] || D.matchups.civs[c.base];
  const vNote = D.matchups.variantes[c.slug];
  const kids = D.civs.filter(x => x.base === c.slug);
  const uq = db ? db.unites.filter(u => u.u) : [];
  return `<div class="layout"><div>
    <p class="lead" style="margin-top:0">${esc(db?.resume || c.style)}</p>
    <div class="card" style="margin-top:16px"><h2 style="font-size:16px;margin-bottom:8px">${hic("target")}Style de jeu</h2><p style="margin:0">${esc(c.style)}</p></div>
    ${db ? officielGroupes(c.slug, db) : ''}
    ${vs ? `<div class="sec-title"><h2>${hic("compass")}L'affronter</h2>${c.base ? `<span class="muted" style="font-size:13px">d'après la fiche ${esc(nomCourt(D.bySlug[c.base]))}</span>` : ''}</div>
      <div class="card"><dl class="kv">
        <dt>Son plan</dt><dd>${esc(vs.plan)}</dd><dt>La menace</dt><dd>${esc(vs.menace)}</dd>
        <dt>Quoi jouer</dt><dd>${esc(vs.quoi)}</dd><dt>Comment</dt><dd>${esc(vs.comment)}</dd>
        ${vNote ? `<dt>Spécificité</dt><dd><b>${esc(vNote)}</b></dd>` : ''}
      </dl></div>` : ''}
  </div>
  <aside class="aside">
    <div class="card"><h3>À retenir</h3><p style="margin:0">${esc(c.retenir || c.style)}</p>${db?.axes ? `<p class="muted" style="margin:8px 0 0;font-size:13.5px">Axes officiels : ${esc(db.axes)}</p>` : ''}</div>
    ${uq.length ? `<div class="card"><h3>Unités uniques</h3><div class="uql">${uq.map(u => `<button class="dbi" data-dbi="${c.slug}|unites|${u.id}">${ico(c.slug, u.i)}<div><b>${esc(u.n)}</b><span>${esc(u.cl)}</span></div></button>`).join('')}</div></div>` : ''}
    ${focusOf(c.slug).map(F => `<a class="card focc" href="#/savoir/${F[0]}">${focusIco(F)}<div><small>Focus mécanique</small><b>${esc(F[1])}</b></div></a>`).join('')}
    ${kids.length ? `<div class="card"><h3>Variantes</h3><div class="exs">${kids.map(k => civLink(k.slug)).join('')}</div></div>` : ''}
    ${vs ? `<div class="card"><h3>En bref</h3><ul class="list"><li><span>À jouer</span><b>${esc(vs.jouer)}</b></li><li><span>À éviter</span><b>${esc(vs.eviter)}</b></li></ul></div>` : ''}
  </aside></div>`;
}

const lvl = n => `<span class="pill">${['', 'Débutant', 'Intermédiaire', 'Avancé'][n]}</span>`;
function boCard(c, b) {
  return `<a class="card bocard" href="${buildUrl(c.slug, b.id)}">
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${butTag(b)}${lvl(b.niveau)}${b.detail && !sansSource(b) ? '<span class="pill acc">Pas à pas</span>' : ''}${boFresh(b)}</div>
    <h3>${esc(b.nom)}</h3><p>${esc(b.objectif)}</p>
    ${b.quand ? `<p class="quand"><b>À jouer si</b> ${esc(b.quand)}</p>` : ''}</a>`;
}
function boDetail(c, b, head = true, direct = false) {
  let html = !head ? '' : `<div class="sec-title" id="bo-${b.id}"><h2>${esc(b.nom)}</h2>${butTag(b)}</div><p class="muted" style="margin:-4px 0 6px">${esc(b.objectif)}</p>${b.quand ? `<p class="quand" style="margin:0 0 12px"><b>À jouer si</b> ${esc(b.quand)}</p>` : ''}`;
  html += `<div class="bo-mode-links">${!direct ? `<a class="btn sm" href="${buildUrl(c.slug, b.id)}">${icon('bo')}Ouvrir ce build</a>` : ''}${canTrainBuild(b) ? `<a class="btn primary" href="${buildUrl(c.slug, b.id, true)}">${icon('play')}Mode entraînement</a>` : ''}${direct && typeof trainingBadge === 'function' ? trainingBadge(c.slug, b) : ''}</div>`;
  /* ce que le dernier patch change pour ce build (data : notesPatch) */
  if (b.notesPatch?.notes?.length) html += `<div class="callout bopatch"><b>Ce qui change au patch ${esc(b.notesPatch.patch)}</b><ul>${b.notesPatch.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  if (sansSource(b)) html += `<div class="callout nosrc"><b>Plan de jeu sans source publiée</b><p>Noms, âges et technologies contrôlés sur les données du patch ${esc(b.controle)}. Les temps et les répartitions sont indicatifs : aucun build publié et récent ne correspond.</p></div>`;
  if (b.detail) {
    html += legend + '<div class="steps">';
    let age = 0;
    const ici = typeof trainingStep === 'function' ? trainingStep(c.slug, b.id) : -1; // étape de l'entraînement en cours
    b.etapes.forEach((s, i) => {
      if (s.age !== age) { age = s.age; html += `<div class="agebar">${AGES[age]}</div>`; }
      html += `<div class="step ${s.cle ? 'cle' : ''} ${i === ici ? 'ici' : ''}"${i === ici ? ' aria-current="step"' : ''}><div class="when">${s.pop ? `<b>${s.pop}</b>pop` : '<b>…</b>'}${s.t ? `<br>${esc(s.t)}` : ''}</div><div class="stx"><span>${esc(s.txt)}</span>${(ic => ic ? `<span class="sics">${ic}</span>` : '')(gameIcons(c.slug, s.txt, 3))}</div>${vils(s.vils)}</div>`;
    });
    html += '</div>';
    const savoir = [...(b.conseils || []), D.fiches[c.slug]?.technos].filter(Boolean); // les technologies propres à la civ valent pour tous ses builds
    if (savoir.length) html += `<div class="callout" style="margin-top:12px"><b>À savoir</b><ul style="margin:6px 0 0;padding-left:18px">${savoir.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
    if (b.source) html += `<p class="bosrc">${icon('ext')}D'après « ${esc(b.source.titre)} » (${esc(b.source.auteur)}) sur <a href="${esc(b.source.url)}" target="_blank" rel="noopener">aoe4guides.com ↗</a>, adapté et traduit${b.source.maj ? `. Source mise à jour le ${fmtDate(b.source.maj)} (${esc(b.source.saison)})` : ''}${boOld(b) ? ' : elle a plus d’un an, les timings peuvent avoir bougé depuis' : ''}.</p>`;
  } else {
    html += `<div class="card plan">${b.plan.map(p => `<div class="age"><b>${AGE_SHORT[p.age]}</b><ul>${p.items.map(i => `<li>${(ic => ic ? `<span class="sics">${ic}</span>` : '')(gameIcons(c.slug, i, 2))}${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>`;
  }
  return html;
}

const BUTD = { agressif: "Frapper l'éco adverse dès l'Âge II", eco: "Grossir plus vite que l'adversaire", chateau: "Sauter le Féodal et arriver fort à l'Âge III", defense: 'Encaisser la pression, puis contre-attaquer', tardif: "Tenir jusqu'à l'Âge IV et gagner sur la durée" };
async function viewBO(x, y, id, mode) {
  const withF = D.civs.filter(c => c.fiche);
  await Promise.all(withF.map(c => fiche(c.slug)));
  const mine = store.get('maCiv');
  const civ = D.bySlug[x]?.fiche ? D.bySlug[x] : null;
  const but = BUTS[civ ? y : x] ? (civ ? y : x) : '';
  if (!civ) {
    const tile = c => { const bos = D.fiches[c.slug].bo; const n = bos.filter(b => !but || b.but === but).length;
      return `<a class="botile ${n ? '' : 'off'} ${c.slug === mine ? 'me' : ''}" href="#/bo/${c.slug}${but ? '/' + but : ''}"><div class="bt-c" style="background-image:url(${cover(c.slug)})">${badge(c, 'gf')}${c.slug === mine ? '<span class="dot">Ma civ</span>' : ''}</div>
        <div class="bt-b"><b>${esc(nomCourt(c))}</b><span>${n} build${n > 1 ? 's' : ''}${but ? ' « ' + BUTS[but][0].toLowerCase() + ' »' : ''}</span><div class="bt-i">${[...new Set(bos.map(b => b.but))].map(k => BUTS[k] ? `<i class="but-${k}" title="${BUTS[k][0]}">${icon(BUTS[k][1])}</i>` : '').join('')}</div></div></a>`; };
    const sorted = t => withF.filter(c => c.type === t).sort((a, b) => (b.slug === mine) - (a.slug === mine));
    return `<h1 class="ptitre">Build orders</h1>
    <p class="lead">Choisis ta civ, ses build orders se déroulent en dessous. Tu peux aussi filtrer d'abord par <b>ce que tu veux faire de ta partie</b>.</p>
    <div class="buts mini">${Object.entries(BUTS).map(([k, [l, i]]) => `<a class="butc but-${k} ${but === k ? 'on' : ''}" href="#/bo${but === k ? '' : '/' + k}">${icon(i)}<b>${l}</b><span>${BUTD[k]}</span></a>`).join('')}</div>
    ${mine && D.bySlug[mine]?.fiche ? '' : ''}
    <div class="sec-title"><h2>Civilisations principales</h2></div><div class="botiles">${sorted('principale').map(tile).join('')}</div>
    <div class="sec-title"><h2>Variantes</h2></div><div class="botiles">${sorted('variante').map(tile).join('')}</div>
    <p class="muted" style="margin-top:18px;font-size:13.5px">Les civs sans fiche complète n'ont pas encore de build orders : elles arrivent au fil des mises à jour.</p>`;
  }
  await dbCiv(civ.slug);
  const f = D.fiches[civ.slug];
  const selected = y === 'build' ? f.bo.find(b => b.id === id) : null;
  if (y === 'build' && !selected) return `<h1>Build introuvable</h1><p>Ce build n'existe pas dans la fiche de ${esc(civ.nom)}.</p><a class="btn" href="#/bo/${civ.slug}">Tous ses builds</a>`;
  if (selected && mode === 'entrainement') {
    if (canTrainBuild(selected)) return viewBuildTraining(civ, selected);
    return `<h1>Mode entraînement indisponible</h1><p>Ce build ne contient pas d'étapes détaillées.</p><a class="btn" href="${buildUrl(civ.slug, selected.id)}">Voir le build</a>`;
  }
  const list = selected ? [selected] : f.bo.filter(b => !but || b.but === but);
  const has = new Set(f.bo.map(b => b.but));
  const others = withF.filter(c => c.slug !== civ.slug);
  return `<div class="dbhead" style="background-image:url(${cover(civ.slug)})"><div class="dbh-in">${badge(civ, 'lg')}<div><div class="k">Build orders</div><h1>${esc(civ.nom)}</h1><span>${f.bo.length} builds · ${esc(civ.retenir || civ.style)}</span></div>
    <a class="btn sm" href="#/civ/${civ.slug}">Fiche complète →</a></div></div>
  <div class="buts mini">${Object.entries(BUTS).filter(([k]) => has.has(k)).map(([k, [l, i]]) => `<a class="butc but-${k} ${but === k ? 'on' : ''}" href="#/bo/${civ.slug}${but === k ? '' : '/' + k}">${icon(i)}<b>${l}</b><span>${f.bo.filter(b => b.but === k).length} build${f.bo.filter(b => b.but === k).length > 1 ? 's' : ''}</span></a>`).join('')}</div>
  ${selected ? `<a class="btn sm bo-all-link" href="#/bo/${civ.slug}">${icon('back')}Tous les builds de cette civ</a>` : ''}
  <div class="bolist">${list.map((b, i) => `<details class="boacc" ${i === 0 ? 'open' : ''} id="bo-${b.id}"><summary>
      <div class="bs-l">${butTag(b)}${lvl(b.niveau)}${b.detail && !sansSource(b) ? '<span class="pill acc">Pas à pas</span>' : ''}${boFresh(b)}</div>
      <h3>${esc(b.nom)}</h3><p>${esc(b.objectif)}</p>${b.quand ? `<p class="quand"><b>À jouer si</b> ${esc(b.quand)}</p>` : ''}<span class="chev">${icon('down')}</span></summary>
      <div class="boin">${boDetail(civ, b, false, !!selected)}</div></details>`).join('')}</div>
  <div class="sec-title"><h2>Autre civ</h2></div>
  <div class="dbcivs">${others.map(c => `<a href="#/bo/${c.slug}"><img src="img/flags/${c.slug}.png" alt="" loading="lazy">${esc(nomCourt(c))}</a>`).join('')}</div>
  <div class="callout" style="margin-top:22px">Les builds « Vérifié » suivent une source publiée sur aoe4guides.com, citée sous chaque build. Les plans de jeu sans source sont signalés. Les temps restent des repères : l'important, c'est de ne jamais couper la production de villageois.</div>`;
}

/* fiche de civ : les trois meilleurs et les trois pires duels qui sortent de la marge d'erreur */
function duelsResume(slug) {
  const l = duelsDe(slug), plus = l.filter(x => x.v.k === '+').slice(0, 3), moins = l.filter(x => x.v.k === '-').slice(-3).reverse();
  const bloc = (t, cls, a) => a.length ? `<h4 class="${cls}">${t}</h4><div class="duels col">${a.map(x => duelChip(slug, x.c.slug)).join('')}</div>` : '';
  return plus.length || moins.length ? `<div class="card duelsum"><h3>Matchups</h3>${bloc('Ses meilleurs duels', 'ok', plus)}${bloc('Ses duels les plus durs', 'ko', moins)}<a href="#/civ/${slug}/matchups">Tous ses matchups →</a></div>` : '';
}
/* le conseil tactique de ma fiche contre cette civ (le verdict, lui, vient de js/verdicts.js) */
const muRow = (me, them) => { const f = me && D.fiches[me]; if (!f) return null; const b = D.bySlug[them]?.base;
  return f.matchups.find(m => m.ex.includes(them)) || (b && f.matchups.find(m => m.ex.includes(b))) || null; };
/* build conseillé selon le verdict ; à objectif égal, un build vérifié au patch en cours passe devant */
const muBO = (me, ev) => { const f = D.fiches[me]; if (!f) return null;
  const pref = ev === '+' ? ['agressif', 'chateau', 'eco'] : ev === '-' ? ['defense', 'chateau', 'eco', 'tardif'] : ['eco', 'chateau', 'agressif'];
  /* d'abord un build vérifié sur le patch en cours, dans l'ordre des objectifs ; à défaut, le premier qui convient */
  const ok = b => b.patch === curPatch(), par = l => pref.map(k => l.find(b => b.but === k)).find(Boolean);
  return par(f.bo.filter(ok)) || par(f.bo) || f.bo[0]; };
/* échange les deux camps : « url » est la même page, vue de l'autre côté */
const boutonInverser = (url, quoi = 'les deux civilisations') => `<button type="button" class="vs swap" data-swap="${esc(url)}" aria-label="Inverser ${quoi}" title="Inverser ${quoi}">${icon('swap')}</button>`;
const doDont = (jouer, eviter, cls = '') => `<div class="dd ${cls}"><div class="do"><span class="ddl">${icon('check')}Joue</span><p>${esc(jouer)}</p></div><div class="dont"><span class="ddl">${icon('x')}Évite</span><p>${esc(eviter)}</p></div></div>`;
/* fraîcheur d'un build : vérifié au patch en cours, source récente, ou à revérifier */
const curPatch = () => (D.meta?.patch?.nom || '').replace(/^Patch\s*/, '');
const boOld = b => !!(b.source?.maj && D.meta?.patch?.date && (new Date(D.meta.patch.date) - new Date(b.source.maj)) / 864e5 > 365);
const sansSource = b => !b.patch && !b.source && !!b.controle;
function boFresh(b) {
  if (b.patch && b.patch === curPatch()) return `<span class="pill srcp">Vérifié patch ${esc(b.patch)}</span>`;
  if (sansSource(b)) return `<span class="pill" title="Noms, âges et technologies contrôlés sur les données du patch ${esc(b.controle)}. Aucun build publié ne correspond : les temps sont indicatifs">Plan de jeu, sans source</span>`;
  if (b.source) return boOld(b) ? `<span class="pill oldp" title="Source mise à jour le ${esc(fmtDate(b.source.maj))}">Source ${b.source.maj.slice(0, 4)}, à revérifier</span>` : '<span class="pill srcp">Source aoe4guides</span>';
  return '<span class="pill oldp" title="Pas encore comparé à un build de référence sur le patch en cours">À vérifier</span>';
}
function viewMatchups(me, them) {
  const all = D.civs;
  me = me === '_' ? '' : (me || store.get('maCiv') || '');
  const opt = (sel, ph) => `<option value="">${ph}</option>` + ['principale', 'variante'].map(t => `<optgroup label="${t === 'principale' ? 'Principales' : 'Variantes'}">${all.filter(c => c.type === t).map(c => `<option value="${c.slug}" ${c.slug === sel ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</optgroup>`).join('');
  const M = D.matchups;
  let res = '';
  if (them) {
    const t = D.bySlug[them], mc = me ? D.bySlug[me] : null;
    const key = M.civs[them] ? them : t?.base;
    const vs = M.civs[key];
    const vNote = M.variantes[them];
    const tf = D.fiches[them];
    const row = muRow(me, them);
    const v = verdict(me, them), miroir = me && me === them;
    const bo = me ? muBO(me, v?.k || '=') : null;
    const theirBo = tf?.bo?.[0];
    const li = a => a.map(x => `<li><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join('');
    res = `<div class="vsban">
      <div class="vsside" style="background-image:url(${cover(mc ? me : them)})">${mc ? `${badge(mc, 'lg')}<div><span>Toi</span><b>${esc(nomCourt(mc))}</b></div>` : `<div><span>Choisis ta civ</span><b>pour un plan sur mesure</b></div>`}</div>
      <div class="vsmid">${v ? `${verdPill(v)}<p>${verdictPhrase(v)}</p><p class="vsnum"><b>${pc1(v.wr)}</b> de victoires sur ${nFr(v.n)} parties${v.k === '?' ? `, à ${Math.round(v.marge)} points près` : ''}</p>` : `<span class="verd n">${miroir ? 'Miroir' : 'VS'}</span>${miroir ? '<p>Même civ des deux côtés : l’exécution décide.</p>' : ''}`}
        ${bo ? `<a class="btn primary sm vsbo" href="${buildUrl(me, bo.id)}" title="${esc(bo.nom)}">${icon('bo')}<span>Build conseillé : ${esc(bo.nom)}</span></a>` : ''}</div>
      <div class="vsside r" style="background-image:url(${cover(them)})"><div><span>En face</span><b>${esc(nomCourt(t))}</b></div>${badge(t, 'lg')}</div>
    </div>
    ${v ? `<p class="muted fine vssrc">${verdictNiveau(v) ? `<b>${verdictNiveau(v)}</b> ` : ''}Source : ${verdictSource()}.</p>` : ''}
    ${row || v ? `<div class="card mukey"><h3>${icon('target')}Le matchup en une phrase</h3>${row ? `<p>${esc(row.comment)}</p>` : '<p class="muted">La fiche n’a pas de conseil dédié à ce duel : pars du plan ci-dessous.</p>'}${muTips(me, them, false)}</div>` : ''}
    ${vs ? `<div class="sec-title"><h2>${hic('vs')}Ton plan contre ${esc(nomCourt(t))}</h2>${key !== them ? `<span class="muted" style="font-size:13px">conseils de base ${esc(nomCourt(D.bySlug[key]))}</span>` : ''}</div>
      <div class="muplan">
        <div class="card mp-them"><h3>${icon('info')}Ce qu'ils vont faire</h3><p>${esc(vs.plan)}</p><div class="danger"><b>${icon('clock')}La menace</b><p>${esc(vs.menace)}</p></div>${theirBo ? `<p class="muted" style="margin:10px 0 0;font-size:13.5px">Ouverture fréquente : <a href="#/bo/${them}">${esc(theirBo.nom)}</a></p>` : ''}</div>
        <div class="card mp-do"><h3>${icon('check')}À faire</h3><p class="big">${esc(vs.jouer)}</p><p><b>Quoi produire :</b> ${esc(vs.quoi)}</p><p><b>Comment :</b> ${esc(vs.comment)}</p>${vNote ? `<p><b>Spécial ${esc(nomCourt(t))} :</b> ${esc(vNote)}</p>` : ''}</div>
        <div class="card mp-dont"><h3>${icon('x')}À éviter</h3><p class="big">${esc(vs.eviter)}</p>${tf ? `<p class="muted" style="font-size:13.5px;margin-bottom:4px">Ce qu'ils font de mieux :</p><ul class="mul">${li(tf.forces.slice(0, 3))}</ul>` : ''}</div>
      </div>` : ''}
    <div class="muboth">
      ${tf ? `<div class="card"><h3>${icon('target')}Leurs failles à exploiter</h3><ul class="mul ok">${li(tf.faiblesses.slice(0, 3))}</ul></div>` : ''}
      ${tf ? `<div class="card"><h3>${icon('helmet')}Leurs unités clés</h3><ul class="mul">${tf.unites.slice(0, 4).map(u => `<li class="uli">${ficheIcon(them, u, 'unites')}<div><b>${esc(u.nom)}</b><span>${esc(u.role)}</span></div></li>`).join('')}</ul></div>` : ''}
      ${bo ? `<a class="card mubo" href="${buildUrl(me, bo.id)}"><h3>${icon('bo')}Ton build conseillé</h3><b>${esc(bo.nom)}</b><p>${esc(bo.objectif)}</p><span class="btn sm">Voir le build →</span></a>` : (me ? '' : `<div class="card"><h3>${icon('bo')}Ton build conseillé</h3><p class="muted">Choisis ta civ en haut pour un build adapté à ce matchup.</p></div>`)}
    </div>
    ${me ? `<div class="mutools"><a class="card" href="#/contres/${me}/${them}">${icon('vs')}<div><b>Tableau des contres</b><span>Quelle unité contre chacune des leurs</span></div></a><a class="card" href="#/comparer/civs/${me}/${them}">${icon('scale')}<div><b>Comparer les deux civs</b><span>Forces, uniques, taux de victoire</span></div></a></div>` : ''}
    <div class="muother"><a class="gcard" href="#/civ/${them}"><div class="gc" style="background-image:url(${cover(them)})">${badge(t, 'gf')}</div><div class="gb"><b>Fiche ${esc(nomCourt(t))}</b><p>${esc(t.style)}</p></div></a></div>`;
  }
  const mine = me && D.fiches[me];
  const tiles = Object.entries(M.civs).map(([s, v]) => { const c = D.bySlug[s]; return { s, v, c, r: verdict(me, s) }; });
  if (mine) tiles.sort((a, b) => (b.r?.wr ?? 50) - (a.r?.wr ?? 50));
  return `${prepHead('plan', me, them)}
  <p class="muted" style="margin:12px 0 0">« ${esc(M.citation)} » Choisis ta civ et celle d'en face.</p>
  <div class="card picker" style="margin-top:12px">
    <label>Je joue<select data-mu="me">${opt(me, 'Ma civ…')}</select></label>
    ${me && them ? boutonInverser(`#/matchups/${them}/${me}`) : '<div class="vs">VS</div>'}
    <label>Contre<select data-mu="them">${opt(them, 'Adversaire…')}</select></label>
  </div>
  ${res}
  ${!them ? `<div class="sec-title"><h2>${hic("bo")}${mine ? `${esc(nomCourt(D.bySlug[me]))} contre chaque civ` : 'Résumé express'}</h2><span class="muted" style="font-size:13px">clique sur une civ pour le plan complet</span></div>
  ${mine ? '' : `<p class="muted" style="margin:-6px 0 12px;font-size:14px">Choisis ta civ en haut pour voir, sur chaque carte, ton taux de victoire moyen dans ce duel.</p>`}
  <div class="mulegend"><span class="dd-k do">${icon('check')}Joue</span> ce qui marche contre eux <span class="dd-k dont">${icon('x')}Évite</span> le piège à ne pas faire${mine ? ' · <span class="verd p sm">Favorable</span><span class="verd e sm">Équilibré</span><span class="verd m sm">Difficile</span><span class="verd n sm">Incertain</span> pour toi' : ''}</div>
  <div class="mutiles">${tiles.map(({ s, v, c, r }) => `<a class="mut" href="#/matchups/${me || '_'}/${s}"><div class="mc-c" style="background-image:url(${cover(s)})">${badge(c, 'gf')}${r ? `<span class="verd ${r.cls} sm on" title="${esc(verdictChiffres(r))}">${r.nom} · ${Math.round(r.wr)} %</span>` : ''}</div><div class="mc-b"><b>${esc(c.nom)}</b>${doDont(v.jouer, v.eviter, 'sm')}</div></a>`).join('')}</div>
  <div class="sec-title"><h2>${hic("compass")}Les 6 règles qui valent contre tout le monde</h2></div><ol class="rules">${M.regles.map(r => `<li>${r}</li>`).join('')}</ol>${mine ? `<p class="muted fine">Taux de victoire : ${verdictSource()}.</p>` : ''}` : ''}`;
}

const GICO = {
  'Le forum ne s\'arrête jamais': ['Villageois'], 'Pas de ressources qui dorment': ['res:food', 'res:wood', 'res:gold'], 'Maisons en avance': ['Habitation'],
  'Villageois inactifs : zéro': ['Villageois'], 'Regarde la carte': ['Éclaireur'], 'Un seul build à la fois': ['Forum'], "D'abord contre l'IA": ['Caserne'],
  "Le build s'adapte": ['Palissade'], 'Se battre sous un forum ou une tour': ['Tour en pierre'], 'Oublier les technos éco': ['Moulin'],
  'Tout envoyer, tout perdre': ['Chevalier royal'], 'Ne pas reproduire après un combat': ['Caserne'], 'Une seule source de production': ['Écurie', "Camp de tir à l'arc"],
};
function gi(name) {
  if (name.startsWith('res:')) return `<img class="resi" src="img/res/${name.slice(4)}.png" alt="">`;
  const d = D.db.francais; const x = d && [...d.unites, ...d.batiments].find(y => y.n === name);
  return x ? ico('francais', x.i) : '';
}
const TRI = [['Lancier', 'Lanciers'], ['Archer', 'Archers'], ['Cavalier', 'Cavalerie'], ['Arbalétrier français', 'Arbalétriers'], ["Homme d'armes", "Hommes d'armes"]];
function triangle() {
  const u = n => gi(n);
  return `<div class="tri">
    <svg viewBox="0 0 300 260" class="tri-svg" aria-hidden="true"><defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" fill="currentColor"/></marker></defs>
      <g stroke="currentColor" stroke-width="2.5" fill="none" marker-end="url(#ah)"><path d="M135 52 70 170"/><path d="M95 205h110"/><path d="M228 172 165 52"/></g></svg>
    <div class="tn t1">${u('Lancier')}<b>Lanciers</b></div><div class="tn t2">${u('Archer')}<b>Archers</b></div><div class="tn t3">${u('Cavalier')}<b>Cavalerie</b></div>
    <p class="tl l1">bat</p><p class="tl l2">bat</p><p class="tl l3">bat</p>
  </div>
  <div class="tri-x"><div class="mc">${u('Arbalétrier français')}<div><b>Arbalétriers</b><p>battent les unités <b class="num">blindées</b> : hommes d'armes, chevaliers.</p></div></div>
  <div class="mc">${u("Homme d'armes")}<div><b>Hommes d'armes</b><p>battent les <b class="num">archers</b> et les lanciers, perdent contre les arbalétriers.</p></div></div></div>`;
}
function timeline(rows) {
  const toMin = s => { const m = s.match(/(\d+):(\d+)/g); if (!m) return null; const v = m.map(x => { const [a, b] = x.split(':'); return +a + b / 60; }); return [Math.min(...v), Math.max(...v)]; };
  const R = rows.slice(1).map(r => [r[0], toMin(r[1]), toMin(r[2]), r[1], r[2]]).filter(r => r[1] && r[2]);
  const max = 16, pct = x => (x / max * 100).toFixed(1) + '%';
  const bar = (v, cls, lab) => `<div class="tb ${cls}" style="left:${pct(v[0])};width:max(${pct(v[1] - v[0])},10px)" title="${esc(lab)}"><span>${esc(lab)}</span></div>`;
  return `<div class="tline">${R.map(r => `<div class="tr"><b>${esc(r[0])}</b><div class="tt">${bar(r[1], 'deb', r[3])}${bar(r[2], 'int', r[4])}</div></div>`).join('')}
    <div class="tr axis"><b></b><div class="tt">${[0, 4, 8, 12, 16].map(m => `<i style="left:${pct(m)}">${m} min</i>`).join('')}</div></div>
    <div class="legend"><span><i style="background:var(--mid)"></i>Débutant</span><span><i style="background:var(--good)"></i>Intermédiaire</span></div></div>`;
}
async function viewGuide() {
  await dbCiv('francais');
  const G = D.guides;
  const SIC = { macro: 'clock', 'apprendre-bo': 'bo', reperes: 'target', erreurs: 'down', triangle: 'vs' };
  const point = (p, n, s) => `<div class="gp ${s.id === 'erreurs' ? 'bad' : ''}"><div class="gpi">${(GICO[p.t] || []).map(gi).join('') || `<span class="nb">${n + 1}</span>`}</div><div><b>${esc(p.t)}</b><p>${hl(p.d)}</p></div></div>`;
  return `<h1 class="ptitre">Bien jouer</h1>
  <p class="lead">Les fondamentaux pour progresser de débutant à intermédiaire. Pas besoin de micro de fou : la macro fait gagner la majorité des parties à ce niveau.</p>
  <div class="gnav">${G.sections.map(s => `<a href="#/guide/${s.id}">${icon(SIC[s.id] || 'bulb')}<b>${esc(s.titre)}</b><span>${esc(s.niveau)}</span></a>`).join('')}</div>
  ${G.sections.map(s => `<section class="gsec" id="g-${s.id}"><div class="sec-title"><h2>${hic(SIC[s.id] || 'bulb', s.id === 'erreurs' ? 'bad' : '')}${esc(s.titre)}</h2><span class="pill">${esc(s.niveau)}</span></div>
    ${s.intro ? `<p class="muted" style="margin:-4px 0 14px">${esc(s.intro)}</p>` : ''}
    ${s.id === 'triangle' ? triangle() : ''}
    ${s.points && s.id !== 'triangle' ? `<div class="gps">${s.points.map((p, n) => point(p, n, s)).join('')}</div>` : ''}
    ${s.tableau ? timeline(s.tableau) + `<div class="tw" style="margin-top:12px"><table>${s.tableau.map((r, i) => `<tr>${r.map(x => i ? `<td>${esc(x)}</td>` : `<th>${esc(x)}</th>`).join('')}</tr>`).join('')}</table></div>` : ''}</section>`).join('')}`;
}

const viewNotFound = () => `<h1>Page introuvable</h1><p><a href="#/">Retour à l'accueil</a></p>`;
