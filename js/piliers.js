/* Codex AoE IV — Pages d'accueil des piliers : Apprendre, Encyclopédie, Outils, et « Plus » (mobile).
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
const tile = (href, ic, t, s) => `<a class="card" href="${href}">${icon(ic)}<b>${t}</b><span>${s}</span></a>`;
const pillarHead = (civ, k, t, s) => `<div class="dbhead" style="background-image:url(${cover(civ)})"><div><div><div class="k">${k}</div><h1>${t}</h1><span>${s}</span></div></div></div>`;

/* parcours par niveau : data/apprendre/parcours.json ; leçons cochées gardées dans le navigateur (store « parcours ») */
const parcoursDone = () => store.get('parcours', {});
const lvlProgress = n => { const d = parcoursDone(); const k = n.lecons.filter(l => d[n.id + '/' + l.id]).length; return [k, n.lecons.length]; };
async function viewApprendre(niv) {
  const P = D.parcours ||= await getJSON('data/apprendre/parcours.json');
  const N = P.niveaux.find(n => n.id === niv);
  if (N) return viewParcours(N);
  return pillarHead('japonais', 'Apprendre', 'Apprendre à jouer', 'Un parcours par niveau avec des exercices concrets, les build orders, les réflexes qui font gagner, le vocabulaire et l’Histoire derrière les mécaniques.') +
    `<div class="sec-title"><h2>${hic('target')}Ton parcours</h2><span class="muted" style="font-size:13px">coche les leçons au fur et à mesure</span></div>
    <div class="grid g2">${P.niveaux.map(n => { const [k, t] = lvlProgress(n); return `<a class="card lvlc" href="#/apprendre/${n.id}"><div class="lvlh"><b>${esc(n.titre)}</b><span class="muted">${k}/${t} leçons</span></div><p>${esc(n.resume)}</p><div class="qzprog"><i style="width:${k / t * 100}%"></i></div></a>`; }).join('')}</div>
    <div class="sec-title"><h2>${hic('book')}Tout le contenu</h2></div>
    <div class="quick">
      ${tile('#/bo', 'bo', 'Build orders', 'Pas à pas, par civ et par objectif')}
      ${tile('#/guide', 'guide', 'Bien jouer', 'Macro, timings, erreurs fréquentes')}
      ${tile('#/savoir', 'book', 'Focus mécaniques', `${FOCUS.length} mécaniques et leur Histoire`)}
      ${tile('#/savoir/glossaire', 'scroll', 'Glossaire', 'Les mots du jeu, expliqués')}
    </div>`;
}
function viewParcours(N) {
  const d = parcoursDone(), [k, t] = lvlProgress(N);
  return pillarHead('japonais', 'Apprendre · parcours', `Niveau ${esc(N.titre.toLowerCase())}`, esc(N.resume)) +
    `<div class="lvlbar"><span><b data-lvlk>${k}</b>/${t} leçons faites</span><div class="qzprog"><i data-lvlbar style="width:${k / t * 100}%"></i></div></div>
    <ol class="lessons">${N.lecons.map((l, i) => { const key = N.id + '/' + l.id, ok = !!d[key]; return `<li class="card lesson ${ok ? 'done' : ''}" data-lesson="${key}">
      <div class="lh"><span class="pn">${ok ? icon('check') : i + 1}</span><h2>${esc(l.titre)}</h2></div>
      <p>${esc(l.texte)}</p>
      <div class="lx"><b>Exercice</b><p>${esc(l.exercice)}</p></div>
      <div class="lf"><span class="ll">${l.liens.map(([h, n]) => `<a href="${esc(h)}">${esc(n)} →</a>`).join('')}</span><button class="btn sm ${ok ? '' : 'primary'}" data-lesson-toggle="${key}">${ok ? 'Fait, décocher' : 'Marquer comme fait'}</button></div>
    </li>`; }).join('')}</ol>`;
}
function toggleLesson(key) {
  const d = parcoursDone(); if (d[key]) delete d[key]; else d[key] = Date.now(); store.set('parcours', d);
  route();
}

function viewEncyclopedie() {
  return pillarHead('chinois', 'Encyclopédie', 'Encyclopédie', 'Toutes les unités, tous les bâtiments, technologies et landmarks du jeu, avec les noms officiels français.') +
    `<form class="psearch" data-qsearch style="margin-top:18px"><input name="q" type="search" placeholder="Une unité, un bâtiment, une techno, un landmark…" aria-label="Rechercher dans l'encyclopédie"><button class="btn primary" type="submit">Chercher</button></form>
    <div class="quick" style="margin-top:18px">
      ${tile('#/db', 'db', 'Base de données', 'Unités, bâtiments et technos des 25 civs')}
      ${tile('#/savoir/landmarks', 'castle', 'Landmarks', 'Tous les monuments, par âge et par civ')}
      ${tile('#/savoir/chronologie', 'clock', 'Chronologie', 'Les 25 civs sur une frise historique')}
      ${tile('#/savoir/glossaire', 'scroll', 'Glossaire', 'Les mots du jeu et des joueurs')}
    </div>`;
}

function viewOutils() {
  return pillarHead('anglais', 'Stratégie', 'Préparer une partie', 'Choisis ton ouverture, anticipe ton adversaire et prépare ta composition.') +
    `<div class="quick" style="margin-top:18px">
      ${tile('#/bo', 'bo', 'Build orders', 'Choisir et entraîner une ouverture')}
      ${tile('#/matchups', 'vs', 'Préparer un matchup', 'Plan de jeu, contres d’unités et comparaison des deux civs')}
      ${tile('#/comparer', 'scale', 'Comparateur d’unités', 'Deux unités côte à côte, duel à ressources égales')}
      ${tile('#/contres', 'target', 'Contres & compositions', 'Savoir quelles unités produire')}
      ${tile('#/comparer/civs', 'civs', 'Comparer les civilisations', 'Forces, styles et statistiques')}
    </div>`;
}

/* mobile : tout ce qui n'est pas dans la barre d'onglets */
function viewPlus() {
  const sec = NAV.filter(([t]) => t && t !== 'Apprendre');
  return `<h1 style="font-size:30px">Plus</h1>
    ${sec.map(([t, hub, items]) => `<div class="sec-title"><h2>${t}</h2>${hub ? `<a href="#/${hub}">Tout voir →</a>` : ''}</div>
      <div class="hits">${items.map(([, h, ic, l]) => `<a class="hit" href="#/${h}"><span class="mi bat">${icon(ic)}</span><span class="ht"><b>${l}</b></span></a>`).join('')}</div>`).join('')}
    <div class="sec-title"><h2>Affichage</h2></div>
    <div class="hits"><a class="hit" href="#" data-theme-toggle><span class="mi bat">${icon(curTheme() === 'dark' ? 'sun' : 'moon')}</span><span class="ht"><b>${curTheme() === 'dark' ? 'Thème clair' : 'Thème sombre'}</b></span></a></div>`;
}

/* ---------- Préparer un matchup : Matchups + Contres + Comparer deux civs, en onglets ---------- */
function prepHead(k, me, them) {
  const m = D.bySlug[me] ? me : '_', t = D.bySlug[them] ? them : '';
  const tabs = [
    ['plan', `#/matchups/${m}${t ? '/' + t : ''}`, 'Plan de jeu'],
    ['contres', `#/contres/${m}/${t || '_'}`, 'Contres d’unités'],
    ['civs', `#/comparer/civs/${m}/${t || '_'}`, 'Les deux civs'],
  ];
  const lead = {
    plan: 'Le verdict, ce que l’adversaire va tenter, quoi jouer et quel build lancer.',
    contres: 'Qui bat qui entre tes unités et les siennes, calculé à partir des vraies stats du jeu : bonus de dégâts, armure, points de vie, cadence, portée et coût.',
    civs: 'Les deux civs côte à côte : forces, unités clés, taux de victoire du moment.',
  }[k];
  return `<h1 style="font-size:34px">Préparer un matchup</h1><p class="lead">${lead}</p>
    <nav class="tabs" aria-label="Préparer un matchup">${tabs.map(([key, h, l]) => `<a href="${h}" class="${key === k ? 'on' : ''}"${key === k ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
}
