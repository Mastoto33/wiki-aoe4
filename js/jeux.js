/* Codex Age of Empires — Choix du jeu : registre des jeux, écran d'arrivée, bouton « Changer de jeu ».
   L'adresse nue ouvre le choix du jeu ; #/… reste le Codex AoE IV (tous ses anciens liens), #/aom/… est Mythology, #/aoe1/… est AoE I, #/aoe2/… est AoE II, #/aoe3/… est AoE III.
   Pour ajouter un jeu : une entrée dans JEUX, avec son menu, son routeur et son index de recherche.
   Scripts classiques chargés dans l'ordre par index.html : ils partagent la portée globale. */
'use strict';
/* petits outils partagés par les pages des autres jeux (js/aom.js, js/aoe1.js, js/aoe2.js, js/aoe3.js) */
const fr1 = n => String(n).replace('.', ',');
const enTag = (en, n) => en === n ? '' : `<span class="en" lang="en" title="Nom officiel anglais">${esc(en)}</span>`;
/* textes des builds : [Nom|identifiant] devient un lien vers la fiche */
const REFO = /\[([^|\]]+)\|([^\]]+)\]/g;
/* chiffres mis en avant dans un bonus */
const bonusTxt = t => t.split(/([+−]?\d+(?:,\d+)?(?: %)?)/).map((x, i) => i % 2 ? `<em class="num">${esc(x)}</em>` : esc(x)).join('');
const V2 = r => r >= 2 ? ['pp', '++', 'très favorable'] : r >= 1.25 ? ['p', '+', 'favorable'] : r > .8 ? ['e', '=', 'équilibré'] : r > .5 ? ['m', '−', 'défavorable'] : ['mm', '−−', 'très défavorable'];

/* blason maison (aucun logo officiel) */
const shield = (t, cls = 'logo') => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4 56 13v17c0 15.5-10.3 25.7-24 30C18.3 55.7 8 45.5 8 30V13z" fill="#37352F"/><path d="M32 9.5 51 16.6V30c0 12.4-8 20.8-19 24.6C21 50.8 13 42.4 13 30V16.6z" fill="none" stroke="#C9A85A" stroke-width="1.6"/><text x="32" y="${t.length > 2 ? 37.5 : 39.5}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="${t.length > 2 ? 18 : 23}" fill="#fff">${t}</text></svg>`;
const LEGAL = jeu => `${jeu} © Microsoft Corporation. Ce site utilise des éléments du jeu selon les Game Content Usage Rules de Microsoft ; non affilié à Microsoft.`;

const JEUX = {
  iv: {
    nom: 'Age of Empires IV', court: 'AoE IV', blason: 'IV', titre: 'Codex AoE IV', sous: 'Compagnon de partie', mini: 'Codex', home: '#/', pre: '',
    fond: 'img/covers/entete.webp', cadre: '51% 30%', entete: 'img/covers/entete.webp', devise: 'Civilisations, build orders et matchups', resume: 'Civilisations, build orders pas à pas, matchups, encyclopédie et suivi de tes parties.', chiffres: () => `${D.civs.length || 25} civilisations`,
    cherche: 'Rechercher une civ, une unité, un landmark, un build…',
    nav: () => NAV, tabs: () => TABS, key: navKey, pillar: PILLAR, liens: () => D.liens,
    index: () => loadIndex(), parent: () => parentOf(),
    quoi: 'Une civ, une unité, un landmark, un build, un mot du jeu…',
    aide: 'Cherche dans les 25 civs, toutes les unités, bâtiments et technologies, les landmarks, les build orders et le glossaire.',
    legal: 'Age of Empires IV © Microsoft Corporation. Codex AoE IV utilise des éléments du jeu selon les Game Content Usage Rules de Microsoft ; non affilié à Microsoft.',
  },
  aom: {
    nom: 'Age of Mythology: Retold', court: 'Mythology', blason: 'M', titre: 'Codex Mythology', sous: 'Compagnon de partie', mini: 'Codex', home: '#/aom', pre: 'aom/', script: 'js/aom.js',
    fond: 'img/aom/art-zeus.webp', cadre: '46% 10%', entete: 'img/aom/entete.webp', devise: 'Dieux, panthéons et unités mythiques', resume: 'Dieux majeurs et mineurs, pouvoirs divins, unités mythiques et build orders sourcés.', chiffres: () => '23 dieux majeurs, 7 panthéons', 
    cherche: 'Rechercher un dieu, une unité, un pouvoir, une techno…',
    nav: () => AOM_NAV, tabs: () => AOM_TABS, key: (r, a) => aomNavKey(r, a), get pillar() { return AOM_PILLAR; }, liens: () => AOM_LIENS,
    index: () => aomIndex(), parent: p => aomParent(p), vue: p => aomRoute(p), titreDe: p => aomTitre(p), mine: () => aomMine(),
    quoi: 'Un dieu, une unité, un pouvoir, une technologie…',
    aide: 'Cherche dans les 23 dieux majeurs, les dieux mineurs, les unités, bâtiments, technologies, pouvoirs divins et build orders.',
    legal: LEGAL('Age of Mythology: Retold'),
  },
  aoe1: {
    nom: 'Age of Empires I', court: 'AoE I', blason: 'I', titre: 'Codex AoE I', sous: 'Compagnon de partie', mini: 'Codex', home: '#/aoe1', pre: 'aoe1/', script: 'js/aoe1.js',
    fond: 'img/aoe1/couverture.webp', entete: 'img/aoe1/entete.webp', devise: 'L’Antiquité, de Sumer à Rome', resume: 'L’Antiquité, de Sumer à Rome : civilisations, build orders sourcés, contres et histoire. Version Return of Rome.', chiffres: () => '17 civilisations',
    cherche: 'Rechercher une civ, une unité, une techno, un build…',
    nav: () => AO1_NAV, tabs: () => AO1_TABS, key: (r, a) => ao1NavKey(r, a), get pillar() { return AO1_PILLAR; }, liens: () => AO1_LIENS,
    index: () => ao1Index(), parent: p => ao1Parent(p), vue: p => ao1Route(p), titreDe: p => ao1Titre(p), mine: () => ao1Mine(),
    quoi: 'Une civ, une unité, un bâtiment, une technologie…',
    aide: 'Cherche dans les 17 civs, leur histoire, les unités, bâtiments, technologies et build orders.',
    legal: LEGAL('Age of Empires et Age of Empires II: Definitive Edition'),
  },
  aoe2: {
    nom: 'Age of Empires II', court: 'AoE II', blason: 'II', titre: 'Codex AoE II', sous: 'Compagnon de partie', mini: 'Codex', home: '#/aoe2', pre: 'aoe2/', script: 'js/aoe2.js',
    fond: 'img/aoe2/couverture.webp', entete: 'img/aoe2/entete.webp', devise: 'Le Moyen Âge au complet', resume: 'Le Moyen Âge au complet : fiches de civ, build orders sourcés, matchups, contres et histoire. Definitive Edition.', chiffres: () => '56 civilisations',
    cherche: 'Rechercher une civ, une unité, une techno, un build…',
    nav: () => AO2_NAV, tabs: () => AO2_TABS, key: (r, a) => ao2NavKey(r, a), get pillar() { return AO2_PILLAR; }, liens: () => AO2_LIENS,
    index: () => ao2Index(), parent: p => ao2Parent(p), vue: p => ao2Route(p), titreDe: p => ao2Titre(p), mine: () => ao2Mine(),
    quoi: 'Une civ, une unité, un bâtiment, une technologie…',
    aide: 'Cherche dans les 56 civs, leur histoire, les unités, bâtiments, technologies et build orders.',
    legal: LEGAL('Age of Empires II: Definitive Edition'),
  },
  aoe3: {
    nom: 'Age of Empires III', court: 'AoE III', blason: 'III', titre: 'Codex AoE III', sous: 'Compagnon de partie', mini: 'Codex', home: '#/aoe3', pre: 'aoe3/', script: 'js/aoe3.js',
    fond: 'img/aoe3/couverture.webp', entete: 'img/aoe3/entete.webp', devise: 'De la Renaissance aux empires coloniaux', resume: 'De la Renaissance aux empires coloniaux : métropoles, cartes et envois, contres, build orders sourcés et histoire. Definitive Edition.', chiffres: () => '24 civilisations', neuf: true,
    cherche: 'Rechercher une civ, une unité, une carte, un build…',
    nav: () => AO3_NAV, tabs: () => AO3_TABS, key: (r, a) => ao3NavKey(r, a), get pillar() { return AO3_PILLAR; }, liens: () => AO3_LIENS,
    index: () => ao3Index(), parent: p => ao3Parent(p), vue: p => ao3Route(p), titreDe: p => ao3Titre(p), mine: () => ao3Mine(),
    quoi: 'Une civ, une unité, un bâtiment, une carte de métropole…',
    aide: 'Cherche dans les 24 civs, leur histoire, les unités, bâtiments, technologies, cartes et build orders.',
    legal: LEGAL('Age of Empires III: Definitive Edition'),
  },
};

/* chargement progressif : le code et les données d'un jeu n'arrivent qu'à sa première ouverture ;
   le service worker garde ensuite tout ce jeu pour le hors ligne */
const jeuxPrets = {};
function chargerJeu(id) {
  return jeuxPrets[id] ||= (id === 'iv' ? chargerIV() : new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = JEUX[id].script; s.onload = ok; s.onerror = () => { s.remove(); ko(new Error('le code du jeu n’est pas arrivé')); };
    document.head.append(s);
  })).then(() => garderHorsLigne(id), e => { jeuxPrets[id] = null; throw e; });
}
function garderHorsLigne(id) {
  if (navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.active?.postMessage({ garder: id })).catch(() => {});
}

/* jeu affiché, d'après l'adresse */
const hashParts = () => location.hash.replace(/^#\/?/, '').split('/').map(p => { try { return decodeURIComponent(p); } catch { return p; } });
function jeuDe() {
  if (!location.hash || location.hash === '#') return 'hub';
  const r = hashParts()[0];
  return r === 'jeux' ? 'hub' : r !== 'iv' && Object.hasOwn(JEUX, r) ? r : 'iv';
}
const jeuCourant = () => JEUX[jeuDe()] || JEUX.iv;
const rechercheUrl = q => `#/${jeuCourant().pre}recherche/${encodeURIComponent(q)}`;

/* habille le cadre commun (blason, titre, recherche, pied de page) aux couleurs du jeu affiché */
let jeuHabille = null;
/* le logo : un clic ramène à l'accueil du jeu, un clic depuis cet accueil ramène au choix des jeux */
function reglerLogo(J) {
  if (!J) return;
  const [r, a, b] = hashParts(), accueil = !(J === JEUX.iv && r !== 'iv' ? r : a || b);
  $$('.brand').forEach(l => { l.href = accueil ? '#/jeux' : J.home; l.title = accueil ? 'Changer de jeu' : `Accueil ${J.titre}`; l.setAttribute('aria-label', accueil ? `${J.titre}, choisir un autre jeu` : `${J.titre}, accueil`); });
}
function habillerJeu() {
  const id = jeuDe();
  if (id !== 'hub') store.set('jeu', id);
  reglerLogo(JEUX[id]);
  if (id === jeuHabille) return;
  jeuHabille = id;
  document.documentElement.dataset.jeu = id;
  const J = JEUX[id];
  if (J) {
    $$('.brand').forEach(b => { $('svg', b).outerHTML = shield(J.blason); $('b', b).textContent = b.closest('.topbar') ? J.mini : J.titre; });
    $$('[data-search] input').forEach(i => i.setAttribute('aria-label', J.cherche));
    $('.side .brand small').textContent = J.sous;
  }
  renderFoot();
}
const jeuLien = `<a class="jeusw" href="#/jeux">${icon('more')}<span>Changer de jeu</span></a>`;

/* bandeau de l'accueil de chaque jeu : son illustration, son blason, son nom */
const homeHead = id => { const J = JEUX[id]; return `<header class="homehead" style="background-image:url(${J.entete})"><div>${shield(J.blason)}<div><div class="k">${esc(J.nom)}</div><h1>${J.titre}</h1><span>${J.devise} · ${J.chiffres()}</span></div></div></header>`; };

/* villages d'AoE II et métropoles d'AoE III : sur mobile l'image défile de côté, on la cale sur le bâtiment ouvert */
function centrerVille() {
  const s = $('.cpt-s'), b = s && $('.on', s); if (b && s.scrollWidth > s.clientWidth && (b.offsetLeft < s.scrollLeft || b.offsetLeft + b.offsetWidth > s.scrollLeft + s.clientWidth)) s.scrollLeft = b.offsetLeft - s.clientWidth / 2;
  const v = $('.vil3'); if (!v || v.scrollWidth <= v.clientWidth) return;
  const on = $('.on', v); v.scrollLeft = (on ? on.offsetLeft : v.scrollWidth * .515) - v.clientWidth / 2;
}

/* ---------- écran d'arrivée ---------- */
function viewHub() {
  const last = store.get('jeu', null);
  const ordre = Object.keys(JEUX);
  const carte = id => { const J = JEUX[id]; return `<a class="jeu" href="${J.home}" data-jeu-carte="${id}" style="background-image:url(${J.fond});background-position:${J.cadre || '50% 20%'}">
    ${id === last ? '<span class="dot">Dernier ouvert</span>' : J.neuf ? '<span class="dot">Nouveau</span>' : ''}
    <div class="jeu-t">${shield(J.blason, 'jeu-b')}<div><h2>${J.nom}</h2><p>${J.devise}</p><span>${J.chiffres()}</span></div></div></a>`; };
  return `<div class="hub"><header class="hubh">${shield('C')}<div><h1>Codex</h1><p>Le compagnon de tes parties d’Age of Empires et d’Age of Mythology.</p></div></header>
    <h2 class="hubq">À quoi tu joues ?</h2>
    <div class="jeux">${ordre.map(carte).join('')}</div>
    <footer class="hubf"><a href="#" data-theme-toggle>${curTheme() === 'dark' ? icon('sun', 'h-ic') + 'Thème clair' : icon('moon', 'h-ic') + 'Thème sombre'}</a><p class="legal">Age of Empires et Age of Mythology © Microsoft Corporation. Site de fan qui utilise des éléments des jeux selon les Game Content Usage Rules de Microsoft ; non affilié à Microsoft.</p></footer></div>`;
}
