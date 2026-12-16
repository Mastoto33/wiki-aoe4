/* Codex AoE IV — Encyclopédie : une page par unité, bâtiment, technologie ou landmark.
   Route : #/e/<unites|batiments|technos>/<id>[/<civ>]
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
const ETYPE = { unites: ['Unité', 'Unités'], batiments: ['Bâtiment', 'Bâtiments'], technos: ['Technologie', 'Technologies'] };
const eUrl = (type, id, civ) => `#/e/${type}/${encodeURIComponent(id)}${civ ? '/' + civ : ''}`;
/* unités de référence pour « face aux unités de base » : la liste standard du Saint-Empire */
const REF_CIV = 'saint-empire', REF_UNITS = ['spearman', 'archer', 'horseman', 'man-at-arms', 'crossbowman', 'knight', 'handcannoneer'];

/* civs qui possèdent cet objet (même identifiant), d'après l'index de recherche */
async function civsWith(id) {
  const idx = await loadIndex().catch(() => []);
  const s = new Set();
  idx.forEach(e => (e.ic || []).forEach(x => { if (x[2] === id) s.add(x[0]); }));
  return D.civs.filter(c => s.has(c.slug)).map(c => c.slug);
}

/* statistiques âge par âge (aussi utilisé par la fiche rapide de la base de données) */
function dbVariants(x) {
  const v = x.v || [];
  if (!v.length) return costs(x.c || []);
  return v.map(s => `<div class="sec-title" style="margin:18px 0 6px"><h2 style="font-size:15px">${esc(s.n)}</h2><span class="pill">${AGE_SHORT[s.a]}</span></div>
      ${costs(s.c)}
      <div class="stat">${s.hp ? `<div><b>${s.hp}</b>Points de vie</div>` : ''}<div><b>${s.ar[0]}</b>Armure mêlée</div><div><b>${s.ar[1]}</b>Armure distance</div>${s.mv ? `<div><b>${String(Math.round(s.mv * 100) / 100).replace('.', ',')}</b>Vitesse</div>` : ''}</div>
      ${(s.w || []).map(w => `<div class="wp"><b>${esc(w.n)}</b> · ${esc(w.t)} · <b>${w.dmg}</b> dégâts${w.spd ? ` toutes les ${fmtN(w.spd)} s` : ''}${w.rng ? ` · portée ${fmtN(w.rng)}` : ''}${(w.b || []).map(b => ` · <em>+${b[1]} contre ${esc(b[0])}</em>`).join('')}</div>`).join('')}`).join('');
}

/* forces et faiblesses d'une unité de combat : bonus de dégâts + duels contre les unités de base */
function eMatchups(civ, x) {
  if (!(x.k || []).includes('military') || !(x.k || []).includes('land')) return '';
  const age = Math.max(3, x.a), me = { u: x, v: uvar(x, age) };
  if (!me.v?.hp) return '';
  const strong = new Map();
  (me.v.w || []).forEach(w => (w.b || []).forEach(b => strong.set(b[0], Math.max(strong.get(b[0]) || 0, b[1]))));
  const ref = REF_UNITS.map(id => D.db[REF_CIV]?.unites.find(u => u.id === id)).filter(u => u && u.a <= age && u.id !== x.id)
    .map(u => ({ u, v: uvar(u, age) }));
  const rows = canHit(me) ? ref.map(R => { const r = duel(me, R), v = VERD(r); return `<li class="uli">${tipIco(REF_CIV, 'unites', R.u)}<div><b>${esc(R.v.n || R.u.n)}</b><span>×${fmtN(r)}</span></div><span class="verd ${v[0].replace(/(.)\1/, '$1')}">${v[1]}</span></li>`; }).join('') : '';
  const weak = ref.filter(R => { const w = mainW(R.v); return w && bonusOn(w, x.k || []) > 0; }).map(R => R.v.n || R.u.n);
  return `<div class="sec-title"><h2>${hic('vs')}Forces et faiblesses</h2><span class="muted" style="font-size:13px">${AGES[age]}, à ressources égales</span></div>
    <div class="grid g2">
      <div class="card"><h3>Bonus de dégâts</h3>${strong.size ? `<p style="margin:0">${[...strong].map(([l, n]) => `+${n} contre <b>${esc(l)}</b>`).join(' · ')}</p>` : '<p class="muted" style="margin:0">Aucun bonus : dégâts réguliers contre tout.</p>'}
        <h3 style="margin-top:14px">Ses points faibles</h3>${weak.length ? `<p style="margin:0">Unités de base qui ont un bonus contre elle : ${weak.map(esc).join(', ')}.</p>` : '<p class="muted" style="margin:0">Aucune unité de base n\'a de bonus contre elle.</p>'}</div>
      ${rows ? `<div class="card"><h3>Contre les unités de base</h3><ul class="emu">${rows}</ul><p class="muted fine" style="margin:8px 0 0">Bataille de 1 500 ressources de chaque côté, sans forge, technos ni micro. Coefficient au-dessus de 1 : elle gagne.</p></div>` : ''}
    </div>
    <p style="margin-top:12px"><a class="btn" href="#/comparer/${civ}/${encodeURIComponent(x.id)}">Comparer avec une autre unité →</a></p>`;
}

async function viewEncyclo(type, id, civ) {
  if (!ETYPE[type] || !id) return viewEncyclopedie();
  const civs = await civsWith(id);
  civ = civs.includes(civ) ? civ : (civs.includes(store.get('maCiv')) ? store.get('maCiv') : civs[0]);
  if (!civ) return `<h1>Introuvable</h1><p>Cet objet n'existe pas dans la base. <a href="#/encyclopedie">Retour à l'encyclopédie</a></p>`;
  await Promise.all([dbCiv(civ), type === 'unites' ? dbCiv(REF_CIV) : null, fiche(civ).catch(() => null)]);
  const x = D.db[civ][type].find(y => y.id === id);
  if (!x) return `<h1>Introuvable</h1><p><a href="#/encyclopedie">Retour à l'encyclopédie</a></p>`;
  const c = D.bySlug[civ];
  const lm = type === 'batiments' && D.fiches[civ]?.landmarks?.find(l => l.id === id); // landmark : le conseil de la fiche
  const kind = lm ? (lm.tag === 'Merveille' ? 'Merveille' : 'Landmark') : ETYPE[type][0];
  const by = x.by?.length ? `<p class="muted" style="margin:6px 0 0">${type === 'batiments' ? 'Construit par' : type === 'technos' ? 'Recherchée dans' : 'Produite par'} : ${x.by.map(esc).join(', ')}</p>` : '';
  return `<div class="dbhead" style="background-image:url(${cover(civ)})"><div>${ico(civ, x.i, 'lg')}<div><div class="k">Encyclopédie · ${kind}</div><h1>${esc(x.n)}${x.u ? ' <span class="uq">Unique</span>' : ''}</h1><span>${esc(x.cl)} · ${/Monument|Merveille/.test(x.cl) ? 'se construit à l’' : 'dès l’'}${AGES[x.a]}</span></div></div></div>
    ${civs.length > 1 ? `<div class="dbcivs" style="margin-top:14px" aria-label="Civilisations">${civs.map(s => `<a href="${eUrl(type, id, s)}" class="${s === civ ? 'on' : ''}"><img src="img/flags/${s}.png" alt="" loading="lazy">${esc(nomCourt(D.bySlug[s]))}</a>`).join('')}</div>`
      : `<p class="muted" style="margin:14px 0 0">${badge(c, 'sm')} Propre à : <a href="#/civ/${civ}">${esc(c.nom)}</a></p>`}
    <div class="layout"><div>
      <div class="card"><p class="desc" style="margin:0;white-space:pre-line">${esc(x.d)}</p>${by}</div>
      ${lm ? `<div class="card" style="margin-top:12px"><h3>${lm.reco ? '<span class="pill acc">Conseillé</span> ' : ''}Le choix dans la partie</h3><p style="margin:6px 0 0">${esc(lm.effet)}</p>${lm.conseil ? `<p class="muted" style="margin:6px 0 0">${esc(lm.conseil)}</p>` : ''}</div>` : ''}
      ${type === 'unites' ? eMatchups(civ, x) : ''}
      <div class="sec-title"><h2>${hic('db')}${(x.v || []).length > 1 ? 'Âge par âge' : 'Caractéristiques'}</h2></div>
      <div class="card">${dbVariants(x)}</div>
    </div><aside class="aside">
      <div class="card"><h3>Chez ${esc(nomCourt(c))}</h3><ul class="list"><li><a href="#/civ/${civ}">Fiche de la civ</a></li><li><a href="#/db/${civ}/${type}">Tous ses ${ETYPE[type][1].toLowerCase()}</a></li><li><a href="#/bo/${civ}">Ses build orders</a></li></ul></div>
    </aside></div>`;
}
