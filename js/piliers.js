/* Codex AoE IV — Pages d'accueil des piliers : Apprendre, Encyclopédie, Outils, et « Plus » (mobile).
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
const tile = (href, ic, t, s) => `<a class="card" href="${href}">${icon(ic)}<b>${t}</b><span>${s}</span></a>`;
const pillarHead = (civ, k, t, s) => `<div class="dbhead" style="background-image:url(${cover(civ)})"><div><div><div class="k">${k}</div><h1>${t}</h1><span>${s}</span></div></div></div>`;

function viewApprendre() {
  const me = store.get('maCiv');
  const steps = [
    ['quiz/nouveau', 'quiz', 'Choisis une civ', 'Le quiz te propose une civ selon ton style. Une seule civ au début : tu progresses plus vite.'],
    [me ? `bo/${me}` : 'bo', 'bo', 'Apprends un build order', 'Un seul build, répété jusqu’à le connaître par cœur, vaut mieux que cinq à moitié.'],
    ['guide', 'guide', 'Les réflexes de base', 'Production de villageois continue, pas de ressources qui dorment, éclaireur actif.'],
    ['savoir/glossaire', 'scroll', 'Le vocabulaire', 'Boom, timing, fast castle, raid : les mots que tu liras partout.'],
  ];
  return pillarHead('japonais', 'Apprendre', 'Apprendre à jouer', 'Les build orders, les réflexes qui font gagner, le vocabulaire et l’Histoire derrière les mécaniques.') +
    `<div class="sec-title"><h2>${hic('target')}Par où commencer</h2></div>
    <ol class="path">${steps.map(([h, ic, t, s], i) => `<li><a class="card" href="#/${h}"><span class="pn">${i + 1}</span>${icon(ic)}<div><b>${t}</b><p>${s}</p></div></a></li>`).join('')}</ol>
    <div class="sec-title"><h2>${hic('book')}Tout le contenu</h2></div>
    <div class="quick">
      ${tile('#/bo', 'bo', 'Build orders', 'Pas à pas, par civ et par objectif')}
      ${tile('#/guide', 'guide', 'Bien jouer', 'Macro, timings, erreurs fréquentes')}
      ${tile('#/savoir', 'book', 'Focus mécaniques', `${FOCUS.length} mécaniques et leur Histoire`)}
      ${tile('#/savoir/glossaire', 'scroll', 'Glossaire', 'Les mots du jeu, expliqués')}
    </div>`;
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
  return pillarHead('anglais', 'Outils', 'Outils', 'Préparer un matchup, comparer deux unités, trouver la civ qui te correspond.') +
    `<div class="quick" style="margin-top:18px">
      ${tile('#/matchups', 'vs', 'Préparer un matchup', 'Plan de jeu, contres d’unités et comparaison des deux civs')}
      ${tile('#/comparer', 'scale', 'Comparateur d’unités', 'Deux unités côte à côte, duel à ressources égales')}
      ${tile('#/quiz/nouveau', 'quiz', 'Quelle civ pour moi ?', 'Huit questions sur ton style de jeu')}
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
