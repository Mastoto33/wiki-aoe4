/* Codex AoE IV — Savoir : glossaire, focus, chronologie, landmarks.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* ---------- savoir : glossaire, focus, chronologie, landmarks ---------- */
const FOCUS = [
  ['maison-sagesse', 'La Maison de la sagesse', 'Ailes, Âge d\'or : monter d\'Âge en construisant', ['abbassides', 'ayyubides'], 'Maison de la sagesse'],
  ['tughluq', 'Forts et gouverneurs des Tughluq', 'Un donjon qui gouverne, des éléphants qui transportent', ['tughluq'], 'Fort'],
  ['tente-doree', 'La Tente dorée et les édits', 'Un seul landmark, des bonus par zone', ['horde-or'], 'Tente dorée'],
  ['impot-chinois', 'Dynasties et impôt chinois', 'Deux landmarks, une dynastie, de l\'or partout', ['chinois', 'zhu-xi'], 'Fonctionnaire impérial'],
  ['templiers', 'Commanderies et pèlerins', 'Un ordre qui choisit ses alliés', ['templiers'], 'Pèlerin'],
  ['ottomans', 'Conseil impérial et écoles militaires', 'Points de vizir et armée gratuite', ['ottomans'], 'École militaire'],
  ['vikings', 'Sagas et maisons longues', 'Quêtes, villageois automatiques, raids', ['vikings'], 'Maison longue'],
];
const focusOf = slug => FOCUS.filter(f => f[3].includes(slug));
const focusIco = f => { const civ = f[3][0]; return gameIcon(civ, f[4]) || `<span class="mi bat">${icon('scroll')}</span>`; };
const EVTS = [[1066, 'Hastings'], [1206, 'Gengis Khan'], [1258, 'Sac de Bagdad'], [1347, 'Peste noire'], [1429, 'Orléans'], [1453, 'Constantinople']];
async function viewSavoir(a) {
  if (a === 'glossaire') {
    const G = D.glossaire ||= await getJSON('data/savoir/glossaire.json');
    await dbCiv('francais');
    const ti = t => { if (t.i) { const [civ, n] = t.i.split(':'); const h = gameIcon(civ, n); if (h) return h; } if (t.civ) return `<span class="gflags">${t.civ.map(s => badge(D.bySlug[s], 'sm')).join('')}</span>`; return `<span class="mi">${icon(t.s || 'bulb')}</span>`; };
    return `<div class="dbhead" style="background-image:url(${cover('francais')})"><div><div><div class="k">Savoir</div><h1>Glossaire</h1><span>Les mots du jeu et des joueurs, expliqués simplement.</span></div></div></div>
      <div class="dbbar" style="margin-top:14px"><input type="search" placeholder="Chercher un mot…" data-gq aria-label="Chercher un mot"></div>
      ${G.cats.map(([k, l]) => `<div class="sec-title"><h2>${l}</h2></div><div class="gloss">${G.termes.filter(t => t.c === k).map(t => `<div class="card gt" data-gt="${esc(norm(t.t + ' ' + t.d))}">${ti(t)}<div><b>${esc(t.t)}</b><p>${esc(t.d)}</p>${t.l ? `<a href="${t.l}">En savoir plus →</a>` : ''}</div></div>`).join('')}</div>`).join('')}`;
  }
  if (a === 'chronologie') {
    const L = 300, Rr = 1720, x = y => ((y - L) / (Rr - L) * 100).toFixed(2) + '%';
    const rows = D.civs.map(c => { const [s, e] = c.periode.split('-').map(Number); return { c, s, e }; }).sort((p, q) => p.s - q.s || p.e - q.e);
    return `<div class="dbhead" style="background-image:url(${cover('byzantins')})"><div><div><div class="k">Savoir</div><h1>Chronologie des civilisations</h1><span>Quand chaque civ du jeu a existé, et les grands repères du Moyen Âge.</span></div></div></div>
      <div class="chrono"><div class="chx">${[400, 600, 800, 1000, 1200, 1400, 1600].map(y => `<i style="left:${x(y)}">${y}</i>`).join('')}${EVTS.map(([y, l]) => `<div class="chev" style="left:${x(y)}"><span>${y} · ${l}</span></div>`).join('')}</div>
      ${rows.map(({ c, s, e }) => `<a class="chr" href="#/civ/${c.slug}"><span class="chn">${badge(c, 'sm')}${esc(nomCourt(c))}</span><span class="cht"><i class="${c.type}" style="left:${x(s)};width:max(${x(e - s + L)},6px)" title="${s}–${e}"><em>${s}–${e}</em></i></span></a>`).join('')}</div>
      <p class="muted fine">Les dates vont de la fondation du royaume ou de la dynastie à sa fin (ou à la dernière période que le jeu représente). Les variantes couvrent souvent un épisode plus court que leur civ d'origine.</p>
      <div class="sec-title"><h2>${hic('clock')}Les repères</h2></div>
      <div class="md"><ul>
        <li><b>1066, Hastings</b> : Guillaume de Normandie bat Harold. C'est la fin de l'ère viking telle que le jeu la représente et le début de l'Angleterre normande.</li>
        <li><b>1206, Gengis Khan</b> : Temüjin est proclamé khan de tous les Mongols. En deux générations, son empire touche la Chine, la Perse et la Russie.</li>
        <li><b>1258, sac de Bagdad</b> : les Mongols détruisent la capitale abbasside. Le califat survit au Caire, sous la protection des Mamelouks.</li>
        <li><b>1347, Peste noire</b> : un tiers à la moitié de l'Europe meurt en quelques années.</li>
        <li><b>1429, Orléans</b> : Jeanne d'Arc fait lever le siège, tournant de la guerre de Cent Ans.</li>
        <li><b>1453, Constantinople</b> : Mehmed II prend la ville ; fin de l'Empire byzantin. Même année, fin de la guerre de Cent Ans.</li>
      </ul></div>`;
  }
  if (a === 'landmarks') {
    const withF = D.civs.filter(c => c.fiche);
    await Promise.all(withF.map(c => Promise.all([fiche(c.slug), dbCiv(c.slug)])));
    return `<div class="dbhead" style="background-image:url(${cover('chinois')})"><div><div><div class="k">Savoir</div><h1>Index des landmarks</h1><span>Tous les monuments du jeu, par âge et par civ, avec le conseil de choix.</span></div></div></div>
      <div class="dbbar" style="margin-top:14px"><input type="search" placeholder="Chercher un landmark, une civ…" data-gq aria-label="Chercher un landmark"></div>
      ${[1, 2, 3, 4].map(age => `<div class="sec-title"><h2>${AGES[age]}</h2></div><div class="lmidx">${withF.map(c => { const l = D.fiches[c.slug].landmarks.filter(x => x.age === age); return l.length ? `<div class="card lmc" data-gt="${esc(norm(c.nom + ' ' + l.map(x => x.nom + ' ' + x.effet).join(' ')))}"><a class="lmh" href="#/civ/${c.slug}/landmarks">${badge(c, 'sm')}<b>${esc(nomCourt(c))}</b></a>
        ${l.map(x => `<div class="lmi ${x.reco ? 'reco' : ''}">${gameIcon(c.slug, x.nom) || `<span class="mi bat">${icon('castle')}</span>`}<div><b>${esc(x.nom)}</b>${x.reco ? '<span class="pill acc">Conseillé</span>' : ''}<p>${esc(x.effet)}</p></div></div>`).join('')}</div>` : ''; }).join('')}</div>`).join('')}`;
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
  return `<div class="dbhead" style="background-image:url(${cover('abbassides')})"><div><div><div class="k">Savoir</div><h1>Comprendre le jeu</h1><span>Glossaire, focus sur les mécaniques historiques, chronologie et index des landmarks.</span></div></div></div>
    <div class="sec-title"><h2>${hic('guide')}Les références</h2></div>
    <div class="quick sv">
      <a class="card" href="#/savoir/glossaire">${icon('scroll')}<b>Glossaire</b><span>Boom, timing, landmark, édit…</span></a>
      <a class="card" href="#/savoir/chronologie">${icon('clock')}<b>Chronologie</b><span>Les 25 civs sur une frise</span></a>
      <a class="card" href="#/savoir/landmarks">${icon('castle')}<b>Index des landmarks</b><span>Tous les monuments par âge</span></a>
      <a class="card" href="#/guide">${icon('guide')}<b>Bien jouer</b><span>Macro, timings, erreurs</span></a>
      <a class="card" href="#/contres">${icon('vs')}<b>Tableau des contres</b><span>Qui bat qui, en vrais chiffres</span></a>
      <a class="card" href="#/comparer">${icon('scale')}<b>Comparateur</b><span>Deux unités ou deux civs</span></a>
    </div>
    <div class="sec-title"><h2>${hic('starf', 'gold')}Focus mécaniques</h2><span class="muted" style="font-size:13px">l'Histoire derrière les mécaniques uniques</span></div>
    <div class="grid g2">${FOCUS.map(f => `<a class="card strat" href="#/savoir/${f[0]}"><div class="sc" style="background-image:url(${cover(f[3][0])})">${badge(D.bySlug[f[3][0]], 'gf')}</div><div><div style="display:flex;gap:6px;flex-wrap:wrap">${f[3].map(s => `<span class="pill">${esc(nomCourt(D.bySlug[s]))}</span>`).join('')}</div><b>${esc(f[1])}</b><p>${esc(f[2])}</p></div></a>`).join('')}</div>`;
}
