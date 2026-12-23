/* Codex AoE IV — Onglet Histoire : guide de lecture autour du récit.
   Données : data/histoire/cles/<slug>.json (textes écrits à la main, champ « carte » dessiné par tools/build_cartes.mjs).
   Le récit lui-même reste dans data/histoire/<slug>.md, rendu par mdHist (js/contenu.js). */
'use strict';
const guides = {};
async function guideHist(slug) {
  if (guides[slug]) return guides[slug];
  try { return guides[slug] = await getJSON(`data/histoire/cles/${slug}.json`); }
  catch { return null; } // le récit s'affiche quand même
}

function carteHist(g) {
  const c = g.carte;
  if (!c) return '';
  const pins = c.points.map((p, i) => {
    const l = g.lieux[i];
    return `<g><title>${esc(l.n)} : ${esc(l.r)}</title>${p.vx != null ? `<path class="lien" d="M${p.x} ${p.y}L${p.vx} ${p.vy}"/><circle class="vrai" cx="${p.vx}" cy="${p.vy}" r="2.2"/>` : ''}
      <circle class="pin" cx="${p.x}" cy="${p.y}" r="9"/><text class="num" x="${p.x}" y="${p.y + 3.6}">${i + 1}</text>${p.nom ? `<text class="nom" x="${p.x + p.nom[0]}" y="${p.y + p.nom[1]}" text-anchor="${p.nom[2]}">${esc(l.n)}</text>` : ''}</g>`;
  }).join('');
  return `<div class="hcarte"><svg viewBox="0 0 ${c.l} ${c.h}" role="img" aria-label="Carte des lieux importants, détaillés dans la liste">
      <path class="terre" d="${c.terre}"/><path class="fleuves" d="${c.fleuves}"/><path class="lacs" d="${c.lacs}"/>${pins}</svg>
    <ol>${g.lieux.map(l => `<li><b>${esc(l.n)}</b><span>${esc(l.r)}</span></li>`).join('')}</ol></div>
    <p class="hnote">Côtes et fleuves actuels. Fond de carte : Natural Earth.</p>`;
}

/* sections placées avant et après le récit : { t: titre, html } */
function sectionsHist(g) {
  const court = s => nomCourt(D.bySlug[s]);
  return {
    avant: [
      { t: 'L’essentiel en une minute', html: `<p class="hlead">${inline(g.essentiel)}</p>
        <div class="h3t"><div><b>Avant</b><p>${inline(g.avant)}</p></div><div class="now"><b>Pendant</b><p>${inline(g.pendant)}</p></div><div><b>Après</b><p>${inline(g.apres)}</p></div></div>` },
      { t: 'Où ça se passe', html: carteHist(g) },
      { t: 'Les dates qui font tout basculer', html: `<ol class="hdates">${g.dates.map(d => `<li><time>${esc(d.d)}</time><div><b>${esc(d.t)}</b><p>${inline(d.x)}</p><p class="suite"><span>Conséquence</span> ${inline(d.suite)}</p></div></li>`).join('')}</ol>
        <h3 class="hsub">Au même moment, ailleurs</h3>
        <div class="hailleurs">${g.ailleurs.map(a => `<a href="#/civ/${a.civ}/histoire"><b>${esc(a.d)}</b><p>${inline(a.x)}</p><span>Histoire : ${esc(court(a.civ))}</span></a>`).join('')}</div>` },
      { t: 'Les clés pour comprendre', html: `<div class="hcles">${g.cles.map(k => `<section class="hcard"><h3>${inline(k.q)}</h3><p>${inline(k.r)}</p></section>`).join('')}</div>` },
      { t: 'Les personnages à connaître', html: `<div class="hpers">${g.personnages.map(p => `<div><b>${esc(p.n)}</b><small>${esc(p.d)}</small><p>${inline(p.r)}</p></div>`).join('')}</div>` },
    ],
    apres: [
      { t: 'Ce qu’il en reste aujourd’hui', html: `<p>${inline(g.reste)}</p>` },
      { t: 'Vérifie ce que tu as retenu', html: `<p class="hnote">Réponds dans ta tête, puis ouvre pour vérifier.</p><div class="htest">${g.test.map(q => `<details><summary>${esc(q.q)}</summary><p>${inline(q.r)}</p></details>`).join('')}</div>
        <p class="hlire"><b>Pour aller plus loin</b> ${inline(g.lire)}</p>` },
    ],
  };
}
const pageHistoire = (src, c, g) => mdHist(src, g ? { ...c, ...sectionsHist(g) } : c);
