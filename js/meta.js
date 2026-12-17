/* Codex AoE IV — Méta en direct et analyse des parties.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* ---------- méta en direct (AoE4 World) ---------- */
async function liveMeta() {
  if (!D.meta) return;
  let m = null;
  try { m = JSON.parse(sessionStorage.getItem('codex.live') || 'null'); } catch { m = null; }
  if (!m || Date.now() - m.t > 3 * 3600e3) {
    try {
      const d = await a4w('/stats/rm_solo/civilizations');
      const stats = (d.data || []).map(x => ({ civ: A4W_CIV[x.civilization], wr: x.win_rate, pr: x.pick_rate, n: x.games_count, dur: x.duration_median })).filter(x => x.civ && D.bySlug[x.civ]);
      m = { t: Date.now(), stats, n: stats.reduce((s, x) => s + x.n, 0) };
      sessionStorage.setItem('codex.live', JSON.stringify(m));
    } catch (e) { return; }
  }
  if (m.stats.length < 10) return;
  D.meta.stats = m.stats; D.meta.live = m;
  const r = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (r === '' && $('[data-home-meta]')) $('[data-home-meta]').innerHTML = metaBlock();
}

/* ---------- analyse des parties ---------- */
function analyse(GS, p) {
  const solo = GS.filter(x => x.solo && x.known && x.gm.duration >= 180);
  if (solo.length < 5) return '<p class="muted fine">Au moins 5 résultats 1v1 de 3 minutes ou plus sont nécessaires pour afficher les tendances.</p>';
  const B = [[0, 15, 'Moins de 15 min'], [15, 25, '15 à 25 min'], [25, 35, '25 à 35 min'], [35, 999, 'Plus de 35 min']].map(([a, b, l]) => {
    const g = solo.filter(x => x.gm.duration / 60 >= a && x.gm.duration / 60 < b); return { l, n: g.length, w: g.filter(x => x.win).length };
  });
  const maps = {}; solo.forEach(x => { const k = x.gm.map || '?'; (maps[k] ||= { n: 0, w: 0 }).n++; if (x.win) maps[k].w++; });
  const mapL = Object.entries(maps).filter(([, v]) => v.n >= 3).map(([k, v]) => ({ k, ...v, wr: v.w / v.n * 100 })).sort((a, b) => b.n - a.n).slice(0, 5);
  const rated = solo.filter(x => x.me.rating && x.opp[0]?.rating);
  const up = rated.filter(x => x.opp[0].rating > x.me.rating + 25), dn = rated.filter(x => x.opp[0].rating < x.me.rating - 25);
  const wr = a => a.length ? a.filter(x => x.win).length / a.length * 100 : null;
  const trend = GS.filter(x => x.solo && x.known && x.gm.kind === 'rm_1v1' && Number.isFinite(x.me.rating)).slice().reverse();
  const losses = solo.filter(x => !x.win && x.me.result === 'loss');
  const shortL = losses.filter(x => x.gm.duration < 15 * 60).length, longL = losses.filter(x => x.gm.duration >= 30 * 60).length;
  const adv = [];
  if (losses.length >= 3 && shortL / losses.length >= 0.35) adv.push(['down', `<b>${shortL} de tes ${losses.length} défaites durent moins de 15 minutes.</b> En regardant les replays, vérifie les timings de ton ouverture, l’exploration et la défense. La durée seule ne révèle pas la cause.`, '#/apprendre/debutant', 'Revoir les fondamentaux']);
  if (losses.length >= 3 && longL / losses.length >= 0.35) adv.push(['clock', `<b>${longL} défaites après 30 minutes.</b> Vérifie les transitions économiques, les technologies et la composition de ton armée dans les replays.`, '#/apprendre/intermediaire', 'Revoir les transitions']);
  const bestB = B.filter(x => x.n >= 3).sort((a,b)=>b.w/b.n-a.w/a.n)[0];
  if (bestB) adv.push(['up', `Ton taux de victoire observé le plus élevé est sur les parties de <b>${bestB.l.toLowerCase()}</b> (${bestB.w}/${bestB.n}, ${pct(bestB.w/bestB.n*100)}). Ce n’est pas une preuve que prolonger ou écourter une partie aide à gagner.`]);
  const badMap = mapL.filter(m=>m.wr<40).sort((a,b)=>a.wr-b.wr)[0];
  if (badMap) adv.push(['compass', `Sur <b>${esc(badMap.k)}</b>, tu as gagné ${badMap.w} partie${badMap.w !== 1 ? 's' : ''} sur ${badMap.n}. Compare tes replays sur cette carte avant de modifier ton plan de jeu.`]);
  const spark = trend.length >= 4 ? (() => { const ys = trend.map(x => x.me.rating), lo = Math.min(...ys), hi = Math.max(...ys), W = 300, H = 60, sx = W / (ys.length - 1);
    const pts = ys.map((y, i) => `${(i * sx).toFixed(1)},${(H - 6 - (y - lo) / ((hi - lo) || 1) * (H - 12)).toFixed(1)}`).join(' ');
    const dlt = ys[ys.length - 1] - ys[0];
    return `<div class="spark"><div><small>Ton classement 1v1 sur tes ${ys.length} dernières parties classées</small><b class="wv ${dlt > 0 ? 'up' : dlt < 0 ? 'dn' : ''}">${dlt > 0 ? '+' : ''}${dlt} pts</b><span class="muted">de ${ys[0]} à ${ys[ys.length - 1]}</span></div>
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg></div>`; })() : '';
  const bar = x => { const w = x.n ? x.w / x.n * 100 : 0; return `<div class="ab"><span>${x.l}</span><span class="abar"><i class="${w >= 50 ? 'p' : 'n'}" style="width:${w}%"></i></span><b>${x.n ? pct(w) : '–'}</b><em>${x.n} partie${x.n > 1 ? 's' : ''}</em></div>`; };
  return `<h4 class="ph4">Analyse de tes parties <span class="muted">(${solo.length} parties en 1v1)</span></h4>
  <div class="anal">
    <div class="card"><h3>${icon('clock')}Victoires selon la durée</h3>${B.map(bar).join('')}</div>
    ${mapL.length ? `<div class="card"><h3>${icon('compass')}Par carte</h3>${mapL.map(m => bar({ l: esc(m.k), n: m.n, w: m.w })).join('')}</div>` : ''}
    ${rated.length >= 5 ? `<div class="card"><h3>${icon('vs')}Selon le niveau d'en face</h3>${bar({ l: 'Mieux classé', n: up.length, w: up.filter(x => x.win).length })}${bar({ l: 'Niveau proche', n: rated.length - up.length - dn.length, w: rated.filter(x => !up.includes(x) && !dn.includes(x) && x.win).length })}${bar({ l: 'Moins bien classé', n: dn.length, w: dn.filter(x => x.win).length })}</div>` : ''}
  </div>
  ${spark}
  ${adv.length ? `<div class="advs">${adv.map(([i, t, l, lt]) => `<div class="adv">${icon(i)}<div><p>${t}</p>${l ? `<a href="${l}">${lt} →</a>` : ''}</div></div>`).join('')}</div>` : ''}
  <p class="muted fine">Ces tendances décrivent les résultats disponibles, pas leurs causes. Elles ne remplacent pas le visionnage du replay : les statistiques utilisées ici ne mesurent ni le temps d'inactivité du forum ni les timings des builds.</p>`;
}
