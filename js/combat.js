/* Codex AoE IV — Modèle de combat, tableau des contres, comparateur.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* ---------- modèle de combat (contres, comparateur) ---------- */
const uvar = (u, age) => { const v = u.v || []; let r = null; v.forEach(x => { if (x.a <= age) r = x; }); return r || v[0]; };
const mainW = v => (v?.w || []).find(w => w.t !== 'Feu');
const armorOf = (w, v) => w.t === 'Mêlée' ? v.ar[0] : w.t === 'Distance' ? v.ar[1] : 0;
const bonusList = (w, k) => (w.b || []).filter(b => b[2] && b[2].some(g => g.every(t => k.includes(t))));
const bonusOn = (w, k) => bonusList(w, k).reduce((s, b) => s + b[1], 0);
const resCost = v => (v.c[0] || 0) + (v.c[1] || 0) + (v.c[2] || 0) + (v.c[3] || 0) || 1;
const isRanged = w => w && w.rng >= 2;
function hitOn(A, B) {
  const w = mainW(A.v); if (!w) return null;
  const b = bonusOn(w, B.u.k || []);
  return { w, b, dmg: Math.max(1, w.dmg + b - armorOf(w, B.v)) };
}
function ttk(A, B) {
  const h = hitOn(A, B); if (!h || !B.v.hp) return Infinity;
  const hits = Math.ceil(B.v.hp / h.dmg);
  return (hits - 1) * (h.w.spd || 1) + 0.01;
}
/* rapport d'efficacité entre deux armées de même valeur (1 500 ressources) : loi de Lanchester,
   tir groupé et portée des tireurs (exposants et coefficient calés sur les contres connus du jeu) */
const canHit = X => mainW(X.v) && !['ram', 'trebuchet', 'tower'].some(t => (X.u.k || []).includes(t));
function duel(A, B) {
  if (!canHit(A)) return 0;
  if (!canHit(B)) return 9;
  const wa = mainW(A.v), wb = mainW(B.v), ra = isRanged(wa), rb = isRanged(wb);
  let al = hitOn(A, B).dmg / (wa.spd || 1) / B.v.hp, be = hitOn(B, A).dmg / (wb.spd || 1) / A.v.hp;
  if (ra) al *= 1.6; if (rb) be *= 1.6;
  const NA = 1500 / resCost(A.v), NB = 1500 / resCost(B.v);
  return (al * NA ** (ra ? 1.5 : 1.25)) / (be * NB ** (rb ? 1.5 : 1.25));
}
const VERD = r => r >= 2 ? ['pp', 'Écrase'] : r >= 1.25 ? ['p', 'Bat'] : r > 0.8 ? ['e', 'Égal'] : r > 0.5 ? ['m', 'Perd'] : ['mm', 'Écrasé'];
function fighters(civ, age, asAttacker) {
  const d = D.db[civ]; if (!d) return [];
  return d.unites.filter(u => u.a <= age && (u.k || []).includes('land') && (u.k || []).includes('military') && !(u.k || []).includes('worker'))
    .map(u => ({ u, v: uvar(u, age) })).filter(x => x.v?.hp && x.v.c.slice(0, 4).some(Boolean) && (!asAttacker || (canHit(x) && !(x.u.k || []).includes('siege'))));
}
const fmtN = x => String(Math.round(x * 10) / 10).replace('.', ',');

/* ---------- tableau des contres ---------- */
const civOpts = (sel, ph) => `${ph ? `<option value="">${ph}</option>` : ''}` + ['principale', 'variante'].map(t => `<optgroup label="${t === 'principale' ? 'Principales' : 'Variantes'}">${D.civs.filter(c => c.type === t).map(c => `<option value="${c.slug}" ${c.slug === sel ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</optgroup>`).join('');
async function viewContres(me, them, age) {
  me = D.bySlug[me] ? me : (store.get('maCiv') || 'francais');
  them = D.bySlug[them] ? them : (me === 'anglais' ? 'francais' : 'anglais');
  age = [2, 3, 4].includes(+age) ? +age : 3;
  await Promise.all([dbCiv(me), dbCiv(them)]);
  const mine = fighters(me, age, true), theirs = fighters(them, age, false).sort((a, b) => (b.u.u - a.u.u) || a.u.a - b.u.a);
  const theirsAtk = fighters(them, age, true);
  const eligible = (A, B) => { const w = mainW(A.v); return w && (!(A.u.k || []).includes('siege') || bonusOn(w, B.u.k || []) > 0); };
  const mc = D.bySlug[me], tc = D.bySlug[them];
  const head = `${prepHead('contres', me, them)}
  <div class="card picker" style="margin-top:16px">
    <label>Je joue<select data-ct="me">${civOpts(me)}</select></label>${boutonInverser(`#/contres/${them}/${me}/${age}`)}
    <label>Contre<select data-ct="them">${civOpts(them)}</select></label>
  </div>
  <div class="dbbar" style="margin-top:12px">${[2, 3, 4].map(a => `<a class="chip ${a === age ? 'on' : ''}" href="#/contres/${me}/${them}/${a}">${AGES[a]}</a>`).join('')}</div>`;
  if (!theirs.length || !mine.length) return head + '<p class="muted">Pas assez d\'unités à cet âge.</p>';
  const R = new Map();
  const r = (A, B) => { const key = A.u.id + '>' + B.u.id + (A === B); if (!R.has(key)) R.set(key, duel(A, B)); return R.get(key); };
  const matrix = `<div class="ctmx"><table><tr><th class="cn"><span>Toi ↓ · Lui →</span></th>${theirs.map(B => `<th>${tipIco(them, 'unites', B.u, 'sm')}<small>${esc(B.u.n)}</small></th>`).join('')}</tr>
    ${mine.filter(A => theirs.some(B => eligible(A, B))).map(A => `<tr><th class="rn">${tipIco(me, 'unites', A.u, 'sm')}<span>${esc(A.u.n)}</span></th>${theirs.map(B => { if (!eligible(A, B)) return '<td class="na">·</td>'; const x = r(A, B); const [k, l] = VERD(x); return `<td class="v-${k}" title="${esc(A.u.n)} contre ${esc(B.u.n)} : ${l.toLowerCase()} (×${fmtN(x)})">${{ pp: '++', p: '+', e: '=', m: '−', mm: '−−' }[k]}</td>`; }).join('')}</tr>`).join('')}</table></div>
    <div class="ctleg"><span class="v-pp">++</span>écrase <span class="v-p">+</span>bat <span class="v-e">=</span>égal <span class="v-m">−</span>perd <span class="v-mm">−−</span>écrasé · à ressources égales, sans améliorations de forge</div>`;
  const cards = theirs.map(B => {
    const best = mine.filter(A => eligible(A, B)).map(A => ({ A, x: r(A, B), h: hitOn(A, B) })).sort((a, b) => b.x - a.x);
    const good = best.filter(o => o.x >= 1.25).slice(0, 3);
    const BA = theirsAtk.find(x => x.u.id === B.u.id);
    const fear = BA ? mine.map(A => ({ A, x: r(BA, A) })).filter(o => o.x >= 1.25).sort((a, b) => b.x - a.x).slice(0, 3) : [];
    const li = (o, them2) => `<li>${tipIco(me, 'unites', o.A.u, 'sm')}<div><b>${esc(o.A.u.n)}</b>${them2 ? '' : (o.h?.b ? `<span class="bon">+${o.h.b} contre ${esc(bonusList(o.h.w, B.u.k || []).map(b => b[0]).join(', '))}</span>` : '')}</div><span class="verd ${VERD(them2 ? 1 / o.x : o.x)[0].replace(/(.)\1/, '$1')} sm">${them2 ? 'perd' : VERD(o.x)[1]}</span></li>`;
    return `<div class="card ctc"><div class="ctt">${tipIco(them, 'unites', B.u)}<div><b>${esc(B.u.n)}${B.u.u ? '<span class="uq">Unique</span>' : ''}</b><span>${esc(B.u.cl)} · ${B.v.hp} PV · armure ${B.v.ar[0]}/${B.v.ar[1]}</span></div></div>
      <h4 class="ok">${icon('check')}Contre-le avec</h4>${good.length ? `<ul>${good.map(o => li(o)).join('')}</ul>` : `<p class="muted">Aucune unité ne le bat nettement à coût égal. Le moins mauvais : <b>${esc(best[0]?.A.u.n || '?')}</b>. Joue le nombre, les tours ou le siège.</p>`}
      ${fear.length ? `<h4 class="ko">${icon('x')}Ne lui envoie pas</h4><ul>${fear.map(o => li(o, true)).join('')}</ul>` : ''}</div>`;
  }).join('');
  return head + `<div class="sec-title"><h2>${hic('vs')}Le tableau</h2><span class="muted" style="font-size:13px">${esc(nomCourt(mc))} en lignes, ${esc(nomCourt(tc))} en colonnes</span></div>${matrix}
    <div class="sec-title"><h2>${hic('target')}Unité par unité</h2></div><div class="ctgrid">${cards}</div>
    <div class="callout" style="margin-top:18px"><b>Comment c'est calculé.</b> Pour chaque paire, on simule une bataille entre deux armées de même valeur (1 500 ressources) avec les stats officielles de l'âge choisi : dégâts + bonus − armure, cadence, points de vie et coût, en tenant compte du tir groupé des unités à distance. Le modèle est calé sur les contres connus (lanciers contre cavalerie, arbalétriers contre blindés, etc.). Les engins de siège sont listés comme cibles mais pas comme attaquants : leurs dégâts de zone ne se résument pas à un duel. Ça ne prend pas en compte la forge, les technos, le micro ni les formations : c'est une tendance, pas une vérité absolue. <a href="#/matchups/${me}/${them}">Voir le plan de matchup →</a></div>`;
}

/* ---------- comparateur ---------- */
const CMPROWS = [
  ['Coût total', v => resCost(v), 'lo'], ['Temps de production', v => v.c[4], 'lo', ' s'], ['Points de vie', v => v.hp, 'hi'],
  ['Armure mêlée', v => v.ar[0], 'hi'], ['Armure distance', v => v.ar[1], 'hi'], ['Dégâts par coup', v => mainW(v)?.dmg, 'hi'],
  ['Cadence', v => mainW(v)?.spd, 'lo', ' s'], ['Dégâts par seconde', v => { const w = mainW(v); return w ? w.dmg / (w.spd || 1) : null; }, 'hi'],
  ['Portée', v => mainW(v)?.rng, 'hi'], ['Vitesse', v => v.mv, 'hi'],
];
function unitOpts(civ, sel) {
  const d = D.db[civ];
  return [1, 2, 3, 4].map(a => { const l = d.unites.filter(u => u.a === a && u.v?.[0]?.hp); return l.length ? `<optgroup label="${AGES[a]}">${l.map(u => `<option value="${u.id}" ${u.id === sel ? 'selected' : ''}>${esc(u.n)}</option>`).join('')}</optgroup>` : ''; }).join('');
}
const defUnit = civ => (D.db[civ].unites.find(u => u.id === 'man-at-arms') || D.db[civ].unites.find(u => (u.k || []).includes('manatarms')) || D.db[civ].unites.find(u => (u.k || []).includes('military') && u.v?.[0]?.hp))?.id;
async function viewComparer(a, b, c, d, e) {
  const head = `<h1 style="font-size:34px">Comparateur d'unités</h1><p class="lead">Mets deux unités côte à côte : stats, coûts, bonus et duel simulé à ressources égales.</p>`;
  if (a === 'civs') {
    const x = D.bySlug[b] ? b : (store.get('maCiv') || 'francais'), y = D.bySlug[c] ? c : (x === 'anglais' ? 'francais' : 'anglais');
    await Promise.all([x, y].flatMap(s => [fiche(s), dbCiv(s)]));
    if (x !== y) await fiche(x);
    return prepHead('civs', x, y) + compareCivs(x, y);
  }
  const ca = D.bySlug[a] ? a : (store.get('maCiv') || 'francais'), cb = D.bySlug[c] ? c : (ca === 'anglais' ? 'francais' : 'anglais');
  await Promise.all([dbCiv(ca), dbCiv(cb)]);
  const ua = D.db[ca].unites.find(u => u.id === b) || D.db[ca].unites.find(u => u.id === defUnit(ca));
  const ub = D.db[cb].unites.find(u => u.id === d) || D.db[cb].unites.find(u => u.id === defUnit(cb));
  const age = [1, 2, 3, 4].includes(+e) ? Math.max(+e, ua.a, ub.a) : Math.max(3, ua.a, ub.a);
  const A = { u: ua, v: uvar(ua, age) }, B = { u: ub, v: uvar(ub, age) };
  const side = (civ, u, v, k) => `<div class="cmps">${badge(D.bySlug[civ], 'sm')}<select data-cmp="c${k}" aria-label="Civilisation">${civOpts(civ)}</select><select data-cmp="u${k}" aria-label="Unité">${unitOpts(civ, u.id)}</select>
    <div class="cmph">${tipIco(civ, 'unites', u, 'lg')}<div><b>${esc(v.n || u.n)}</b><span>${esc(u.cl)}</span>${costs(v.c)}</div></div></div>`;
  const rows = CMPROWS.map(([l, f, best, unit = '']) => { const x = f(A.v), y = f(B.v); if (x == null && y == null) return '';
    const win = x == null || y == null || x === y ? 0 : (best === 'hi' ? x > y : x < y) ? 1 : 2;
    return `<tr><td class="${win === 1 ? 'win' : ''}">${x == null ? '–' : fmtN(x) + unit}</td><th>${l}</th><td class="${win === 2 ? 'win' : ''}">${y == null ? '–' : fmtN(y) + unit}</td></tr>`; }).join('');
  const bon = (X) => (mainW(X.v)?.b || []).map(b => `+${b[1]} contre ${esc(b[0])}`).join('<br>') || '–';
  const ha = hitOn(A, B), hb = hitOn(B, A);
  const ta = ttk(A, B), tb = ttk(B, A), x = duel(A, B);
  const v = VERD(x);
  const line = (X, Y, h, t) => h ? `<p><b>${esc(X.u.n)}</b> inflige <b class="num">${h.dmg}</b> par coup à ${esc(Y.u.n)}${h.b ? ` (dont <b class="num">+${h.b}</b> de bonus)` : ''} : il le tue en <b class="num">${Math.ceil(Y.v.hp / h.dmg)}</b> coups, environ <b class="num">${fmtN(t)} s</b>.</p>` : `<p><b>${esc(X.u.n)}</b> ne peut pas attaquer ${esc(Y.u.n)}.</p>`;
  return head + `<div class="dbbar" style="margin-top:14px">${[1, 2, 3, 4].map(k => `<a class="chip ${k === age ? 'on' : ''} ${k < Math.max(ua.a, ub.a) ? 'off' : ''}" href="#/comparer/${ca}/${ua.id}/${cb}/${ub.id}/${k}">${AGES[k]}</a>`).join('')}</div>
  <div class="cmpgrid">${side(ca, ua, A.v, 'a')}<div class="cmpvs">${boutonInverser(`#/comparer/${cb}/${ub.id}/${ca}/${ua.id}${e ? '/' + age : ''}`, 'les deux unités')}</div>${side(cb, ub, B.v, 'b')}</div>
  <div class="tw cmpt"><table>${rows}<tr><td>${bon(A)}</td><th>Bonus</th><td>${bon(B)}</td></tr></table></div>
  <div class="card cmpduel"><h3>${icon('vs')}Bataille à ressources égales</h3><span class="verd ${v[0].replace(/(.)\1/, '$1')}">${esc(A.u.n)} : ${v[1].toLowerCase()}</span>
    ${line(A, B, ha, ta)}${line(B, A, hb, tb)}
    <p class="muted" style="font-size:13.5px;margin:8px 0 0">Coefficient d'efficacité : <b>×${fmtN(x)}</b> pour deux armées de 1 500 ressources (au-dessus de 1, ${esc(A.u.n)} gagne). Sans forge ni technos ni micro.</p></div>
  <p style="margin-top:14px"><a class="btn" href="#/contres/${ca}/${cb}/${Math.max(2, age)}">Tout le tableau des contres ${esc(nomCourt(D.bySlug[ca]))} contre ${esc(nomCourt(D.bySlug[cb]))} →</a></p>`;
}
/* « Le matchup en une phrase » : la phrase de ta fiche, puis des tips tirés des deux fiches, du plan de matchup et du modèle de combat */
function muCounters(a, b, age = 3) {
  const noHero = x => !(x.u.k || []).some(k => ['hero', 'leader', 'khan', 'daimyo'].includes(k)); /* héros à part : coût et limite à 1 faussent le calcul */
  const mine = fighters(a, age, true).filter(noHero), theirs = fighters(b, age, true).filter(noHero);
  if (!mine.length || !theirs.length) return [];
  const key = theirs.filter(x => x.u.u); /* leurs unités uniques d'abord, sinon leurs unités de base les plus redoutables */
  const pool = (key.length ? key : theirs.slice().sort((x, y) => mine.reduce((t, m) => t + duel(x, m), 0) - mine.reduce((t, m) => t + duel(y, m), 0)).reverse()).slice(0, 2);
  return pool.map(T => { const best = mine.map(m => ({ m, r: duel(m, T) })).sort((x, y) => y.r - x.r)[0]; return best && best.r >= 1.1 ? { T, m: best.m, r: best.r } : null; }).filter(Boolean);
}
function muTips(a, b, full = true) {
  const A = D.bySlug[a], B = D.bySlug[b], tips = [];
  if (!A || !B) return '';
  const back = a !== b && muRow(b, a);
  if (back) tips.push(['Vu d’en face', `Ce que la fiche ${nomCourt(B)} leur conseille contre toi : ${back.comment}`]);
  muCounters(a, b).forEach(x => tips.push(['Contre leur ' + x.T.u.n, `Ta meilleure réponse à l'Âge III est ${x.m.u.n} (coefficient ×${fmtN(x.r)} à ressources égales, sans technos).`]));
  const M = D.matchups, key = M?.civs[b] ? b : B.base, vs = key && M.civs[key];
  if (full && vs) { tips.push(['Ce qui marche', vs.jouer + '. ' + vs.quoi]); tips.push(['Le piège', vs.eviter + '.']); }
  if (full && M?.variantes[b]) tips.push(['Spécial ' + nomCourt(B), M.variantes[b]]);
  const tf = D.fiches[b];
  if (tf?.faiblesses?.[0]) tips.push(['Leur faille', tf.faiblesses[0].t + (tf.faiblesses[0].d ? ' : ' + tf.faiblesses[0].d : '')]);
  return tips.length ? `<ul class="mutips">${tips.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ul>` : '';
}
function compareCivs(a, b) {
  a = D.bySlug[a] ? a : (store.get('maCiv') || 'francais'); b = D.bySlug[b] ? b : (a === 'anglais' ? 'francais' : 'anglais');
  const st = (D.meta?.stats || []).slice().sort((x, y) => y.wr - x.wr);
  const col = s => {
    const c = D.bySlug[s], f = D.fiches[s], db = D.db[s], m = st.find(x => x.civ === s);
    const uq = db ? db.unites.filter(u => u.u) : [];
    return `<div class="card cmpc"><div class="cmpch" style="background-image:url(${cover(s)})">${badge(c, 'lg')}</div>
      <select data-cmpc="${s === a ? 'a' : 'b'}" aria-label="Civilisation">${civOpts(s)}</select>
      <dl class="kv"><dt>Difficulté</dt><dd>${stars(c.diff)}</dd><dt>Style</dt><dd>${esc(c.style)}</dd><dt>Période</dt><dd>${esc(c.periode)} · ${esc(c.origine)}</dd>
      ${m ? `<dt>Victoires</dt><dd><b class="wv ${m.wr >= 51 ? 'up' : m.wr <= 49 ? 'dn' : ''}">${m.wr.toFixed(1).replace('.', ',')} %</b> · ${st.indexOf(m) + 1}<sup>e</sup>/${st.length}</dd><dt>Jouée</dt><dd>${m.pr.toFixed(1).replace('.', ',')} % des parties</dd>` : ''}
      ${f ? `<dt>Build orders</dt><dd>${f.bo.length}</dd>` : ''}</dl>
      ${f ? `<h4 class="ok">${icon('up')}Forces</h4><ul class="mul">${f.forces.slice(0, 3).map(x => `<li><b>${esc(x.t)}</b></li>`).join('')}</ul><h4 class="ko">${icon('down')}Faiblesses</h4><ul class="mul">${f.faiblesses.slice(0, 3).map(x => `<li><b>${esc(x.t)}</b></li>`).join('')}</ul>` : ''}
      ${uq.length ? `<h4>${icon('starf')}Unités uniques</h4><div class="uqi">${uq.map(u => tipIco(s, 'unites', u)).join('')}</div>` : ''}
      <a class="btn sm" href="#/civ/${s}" style="margin-top:12px">Fiche complète →</a></div>`;
  };
  const row = muRow(a, b), v = verdict(a, b);
  return `<div class="cmpcivs">${col(a)}<div class="cmpvs">${boutonInverser(`#/comparer/civs/${b}/${a}`)}</div>${col(b)}</div>
    ${row || v ? `<div class="card mukey" style="margin-top:14px"><h3>${icon('target')}Le matchup en une phrase</h3>${v ? `<p>${verdPill(v, 'sm')} <b>${esc(verdictChiffres(v))}</b>. ${verdictPhrase(v)}</p>` : ''}${row ? `<p style="margin-top:8px">${esc(row.comment)}</p>` : ''}${muTips(a, b)}<p class="muted fine">Source : ${verdictSource()}.</p></div>` : ''}
    <p style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="#/matchups/${a}/${b}">Plan de matchup →</a><a class="btn" href="#/contres/${a}/${b}">Tableau des contres →</a></p>`;
}
