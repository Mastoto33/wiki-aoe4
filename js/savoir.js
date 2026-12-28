/* Codex AoE IV — Savoir : glossaire, focus, chronologie, landmarks.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* ---------- #/savoir/… : glossaire et focus (Apprendre), chronologie et landmarks (Encyclopédie) ---------- */
/* liste des focus : data/savoir/focus.json, chargée au démarrage (init) en tableaux [id, titre, résumé, civs, icône] */
const FOCUS = [];
const focusOf = slug => FOCUS.filter(f => f[3].includes(slug));
const focusIco = f => { const civ = f[3][0]; return gameIcon(civ, f[4]) || `<span class="mi bat">${icon('scroll')}</span>`; };
async function viewSavoir(a) {
  if (a === 'glossaire') {
    const G = D.glossaire ||= await getJSON('data/savoir/glossaire.json');
    await dbCiv('francais');
    const ti = t => { if (t.i) { const [civ, n] = t.i.split(':'); const h = gameIcon(civ, n); if (h) return h; } if (t.civ) return `<span class="gflags">${t.civ.map(s => badge(D.bySlug[s], 'sm')).join('')}</span>`; return `<span class="mi">${icon(t.s || 'bulb')}</span>`; };
    return `<div class="dbhead" style="background-image:url(${cover('francais')})"><div><div><div class="k">Encyclopédie</div><h1>Glossaire</h1><span>Les mots du jeu et des joueurs, expliqués simplement.</span></div></div></div>
      <div class="dbbar" style="margin-top:14px"><input type="search" placeholder="Chercher un mot…" data-gq aria-label="Chercher un mot"></div>
      ${G.cats.map(([k, l]) => `<div class="sec-title"><h2>${l}</h2></div><div class="gloss">${G.termes.filter(t => t.c === k).map(t => `<div class="card gt" id="mot-${ancre(t.t)}" data-gt="${esc(norm(t.t + ' ' + t.d))}">${ti(t)}<div><b>${esc(t.t)}</b><p>${esc(t.d)}</p>${t.l ? `<a href="${t.l}">En savoir plus →</a>` : ''}</div></div>`).join('')}</div>`).join('')}`;
  }
  if (a === 'chronologie') {
    const R = D.reperes ||= await getJSON('data/savoir/reperes.json'); // grands repères du Moyen Âge
    const L = 300, Rr = 1720, x = y => ((y - L) / (Rr - L) * 100).toFixed(2) + '%';
    const rows = D.civs.map(c => { const [s, e] = c.periode.split('-').map(Number); return { c, s, e }; }).sort((p, q) => p.s - q.s || p.e - q.e);
    return `<div class="dbhead" style="background-image:url(${cover('byzantins')})"><div><div><div class="k">Encyclopédie</div><h1>Chronologie des civilisations</h1><span>Quand chaque civ du jeu a existé, et les grands repères du Moyen Âge.</span></div></div></div>
      <div class="chrono"><div class="chx">${[400, 600, 800, 1000, 1200, 1400, 1600].map(y => `<i style="left:${x(y)}">${y}</i>`).join('')}${R.map(({ annee: y, nom: l }) => `<div class="chev" style="left:${x(y)}"><span>${y} · ${l}</span></div>`).join('')}</div>
      ${rows.map(({ c, s, e }) => `<a class="chr" href="#/civ/${c.slug}"><span class="chn">${badge(c, 'sm')}${esc(nomCourt(c))}</span><span class="cht"><i class="${c.type}" style="left:${x(s)};width:max(${x(e - s + L)},6px)" title="${s}–${e}"><em>${s}–${e}</em></i></span></a>`).join('')}</div>
      <p class="muted fine">Les dates vont de la fondation du royaume ou de la dynastie à sa fin (ou à la dernière période que le jeu représente). Les variantes couvrent souvent un épisode plus court que leur civ d'origine.</p>
      <div class="sec-title"><h2>${hic('clock')}Les repères</h2></div>
      <div class="md"><ul>${R.map(e => `<li><b>${e.annee}, ${esc(e.titre)}</b> : ${esc(e.texte)}</li>`).join('')}</ul></div>`;
  }
  if (a === 'landmarks') {
    const withF = D.civs.filter(c => c.fiche).sort((x, y) => x.nom.localeCompare(y.nom, 'fr'));
    await Promise.all(withF.map(c => Promise.all([fiche(c.slug), dbCiv(c.slug)])));
    const lmi = (c, x) => `<div class="lmi ${x.reco ? 'reco' : ''}">${ficheIcon(c.slug, x, 'batiments') || `<span class="mi bat">${icon('castle')}</span>`}<div><b>${x.id ? `<a class="elink" href="${eUrl('batiments', x.id, c.slug)}">${esc(x.nom)}</a>` : esc(x.nom)}</b>${x.reco ? '<span class="pill acc">Conseillé</span>' : ''}<p>${esc(x.effet)}</p></div></div>`;
    const gt = (c, l) => esc(norm(c.nom + ' ' + l.map(x => x.nom + ' ' + x.effet).join(' ')));
    const lms = c => D.fiches[c.slug].landmarks;
    /* par âge : un bloc repliable par âge, une carte par civ */
    const parAge = [1, 2, 3, 4].map(age => {
      const cards = withF.map(c => { const l = lms(c).filter(x => x.age === age); return l.length ? `<div class="card lmc" data-gt="${gt(c, l)}"><a class="lmh" href="#/civ/${c.slug}/landmarks">${badge(c, 'sm')}<b>${esc(nomCourt(c))}</b></a>${l.map(x => lmi(c, x)).join('')}</div>` : ''; }).filter(Boolean);
      const n = withF.reduce((t, c) => t + lms(c).filter(x => x.age === age).length, 0);
      return `<details class="lmgrp card"><summary><b>${AGES[age]}</b><span class="muted">${n} landmarks · ${cards.length} civs</span></summary><div class="lmidx">${cards.join('')}</div></details>`;
    }).join('');
    /* par civ : un bloc repliable par civ, ses landmarks rangés par âge */
    const parCiv = withF.map(c => {
      const ages = [1, 2, 3, 4].map(age => [age, lms(c).filter(x => x.age === age)]).filter(([, l]) => l.length);
      return `<details class="lmgrp card"><summary>${badge(c, 'sm')}<b>${esc(c.nom)}</b><span class="muted">${lms(c).length} landmarks</span></summary>
        <div class="lmages">${ages.map(([age, l]) => `<div class="lmc" data-gt="${gt(c, l)}"><h4 class="ph4">${AGES[age]}</h4>${l.map(x => lmi(c, x)).join('')}</div>`).join('')}</div>
        <p class="mecalinks"><a class="btn sm" href="#/civ/${c.slug}/landmarks">Landmarks dans la fiche ${esc(nomCourt(c))} →</a></p></details>`;
    }).join('');
    return `<div class="dbhead" style="background-image:url(${cover('chinois')})"><div><div><div class="k">Encyclopédie</div><h1>Index des landmarks</h1><span>Tous les monuments du jeu, par âge ou par civ, avec le conseil de choix.</span></div></div></div>
      <div class="dbbar lmbar" style="margin-top:14px"><input type="search" placeholder="Chercher un landmark, une civ, un effet…" data-gq data-lmq aria-label="Chercher un landmark">
        <div class="seg" role="tablist"><button class="on" data-lmmode="age" role="tab" aria-selected="true">Par âge</button><button data-lmmode="civ" role="tab" aria-selected="false">Par civ</button></div>
        <button class="btn sm" data-lmall>Tout déplier</button></div>
      <div class="lmwrap" data-lmview="age">${parAge}</div>
      <div class="lmwrap" data-lmview="civ" hidden>${parCiv}</div>
      <p class="muted fine">« Conseillé » : le choix le plus joué en partie classée pour un plan standard. Le bon landmark dépend toujours de ton plan de jeu.</p>`;
  }
  const F = FOCUS.find(f => f[0] === a);
  if (F) {
    const src = await fetch(`data/savoir/${F[0]}.md`).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); });
    await Promise.all(F[3].map(dbCiv));
    return `<div class="dbhead" style="background-image:url(${cover(F[3][0])})"><div>${F[3].map(s => badge(D.bySlug[s], 'lg')).join('')}<div><div class="k">Focus mécanique</div><h1>${esc(F[1])}</h1><span>${esc(F[2])}</span></div></div></div>
      <div class="layout"><div>${md(src)}</div><aside class="aside">
        <div class="card"><h3>Civs concernées</h3>${F[3].map(s => `<a class="mine" href="#/civ/${s}">${badge(D.bySlug[s], 'sm')}<b>${esc(D.bySlug[s].nom)}</b></a>`).join('')}</div>
        <div class="card"><h3>Dans le jeu</h3><div class="uqi">${F[3].flatMap(s => (D.db[s]?.unites || []).filter(u => u.u).slice(0, 4).map(u => tipIco(s, 'unites', u))).join('')}</div></div>
        <div class="card"><h3>Autres focus</h3><ul class="list">${FOCUS.filter(f => f !== F).map(f => `<li><a href="#/savoir/${f[0]}">${esc(f[1])}</a></li>`).join('')}</ul></div>
      </aside></div>`;
  }
  return `<div class="dbhead" style="background-image:url(${cover('abbassides')})"><div><div><div class="k">Apprendre</div><h1>Focus mécaniques</h1><span>L'Histoire derrière les mécaniques uniques : d'où vient la Maison de la sagesse, pourquoi la Tente dorée, ce que fut le sultanat Tughluq.</span></div></div></div>
    <div class="grid g2">${FOCUS.map(f => `<a class="card strat" href="#/savoir/${f[0]}"><div class="sc" style="background-image:url(${cover(f[3][0])})">${badge(D.bySlug[f[3][0]], 'gf')}</div><div><div style="display:flex;gap:6px;flex-wrap:wrap">${f[3].map(s => `<span class="pill">${esc(nomCourt(D.bySlug[s]))}</span>`).join('')}</div><b>${esc(f[1])}</b><p>${esc(f[2])}</p></div></a>`).join('')}</div>
    <div class="sec-title"><h2>${hic('starf', 'gold')}Toutes les mécaniques uniques, civ par civ</h2><span class="muted" style="font-size:13px">texte officiel du jeu, ouvre une civ pour le détail</span></div>
    <div class="dbbar"><input type="search" placeholder="Chercher une civ…" data-mecaq aria-label="Chercher une civ"></div>
    <div class="mecacivs">${D.civs.filter(c => c.fiche).sort((x, y) => x.nom.localeCompare(y.nom, 'fr')).map(c => `<details class="mecaciv card" data-meca-civ="${c.slug}" data-gt="${esc(norm(c.nom + ' ' + (c.style || '')))}"><summary>${badge(c, 'sm')}<b>${esc(c.nom)}</b><span class="muted">${esc(c.style || '')}</span></summary><div data-meca-body><p class="muted">Chargement…</p></div></details>`).join('')}</div>`;
}
/* une civ ouverte dans « Toutes les mécaniques uniques » : chargée à la demande (fiche + données officielles) */
async function mecaCivBody(slug) {
  const [f, db] = await Promise.all([fiche(slug), dbCiv(slug)]);
  const fo = focusOf(slug);
  const uq = f.unites || [];
  return `${mecaFusion(slug, f, db)}
    ${uq.length ? `<h3 class="ph4">Unités uniques</h3><div class="meca">${uq.map(u => `<div class="mc">${ficheIcon(slug, u, 'unites') || `<span class="mi mil">${icon('helmet')}</span>`}<div><b>${u.id ? `<a class="elink" href="${eUrl('unites', u.id, slug)}">${esc(u.nom)}</a>` : esc(u.nom)}</b> <span class="muted" style="font-size:13px">${esc(u.role || '')}</span><p>${hl(u.cap || '')}</p></div></div>`).join('')}</div>` : ''}
    <p class="mecalinks"><a class="btn sm" href="#/civ/${slug}">Fiche complète →</a>${fo.map(x => `<a class="btn sm" href="#/savoir/${x[0]}">Focus : ${esc(x[1])} →</a>`).join('')}</p>`;
}
document.addEventListener('toggle', async e => {
  const d = e.target;
  if (!(d instanceof HTMLDetailsElement) || !d.open || !d.dataset.mecaCiv || d.dataset.loaded === '1') return;
  d.dataset.loaded = '1';
  const body = d.querySelector('[data-meca-body]');
  try { body.innerHTML = await mecaCivBody(d.dataset.mecaCiv); }
  catch (err) { d.dataset.loaded = ''; body.innerHTML = `<p class="muted">Impossible de charger cette civ (${esc(err.message)}).</p>`; }
}, true);
document.addEventListener('input', e => {
  if (!e.target.matches('[data-mecaq]')) return;
  const q = norm(e.target.value.trim());
  $$('.mecaciv').forEach(d => { d.hidden = !!q && !d.dataset.gt.includes(q); });
});

/* index des landmarks : bascule âge / civ, tout déplier, et la recherche ouvre les blocs qui contiennent un résultat */
document.addEventListener('click', e => {
  const m = e.target.closest('[data-lmmode]');
  if (m) {
    $$('[data-lmmode]').forEach(b => { b.classList.toggle('on', b === m); b.setAttribute('aria-selected', b === m); });
    $$('[data-lmview]').forEach(v => { v.hidden = v.dataset.lmview !== m.dataset.lmmode; });
    return;
  }
  const all = e.target.closest('[data-lmall]');
  if (all) {
    const view = $('[data-lmview]:not([hidden])'); if (!view) return;
    const open = ![...view.querySelectorAll('details.lmgrp')].every(d => d.open);
    view.querySelectorAll('details.lmgrp').forEach(d => { d.open = open; });
    all.textContent = open ? 'Tout replier' : 'Tout déplier';
  }
});
document.addEventListener('input', e => {
  if (!e.target.matches('[data-lmq]')) return;
  const q = e.target.value.trim();
  setTimeout(() => $$('details.lmgrp').forEach(d => {
    const hit = [...d.querySelectorAll('[data-gt]')].some(x => !x.hidden);
    d.hidden = !!q && !hit;
    if (q) d.open = hit;
  }), 0);
});
