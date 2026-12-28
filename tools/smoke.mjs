// Tests de fumée : ouvre toutes les pages en PC et en mobile et échoue sur toute erreur JavaScript.
// Usage : python3 -m http.server 8000 (à la racine), puis node tools/smoke.mjs
// Adresse : BASE=http://localhost:8000/ node tools/smoke.mjs
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch {
  console.error('Playwright introuvable : npm i -g playwright (puis npx playwright install chromium)');
  process.exit(2);
}

const BASE = process.env.BASE || 'http://localhost:8000/';
const civs = JSON.parse(fs.readFileSync(new URL('../data/civs.json', import.meta.url))).civs.map(c => c.slug);
const AOM = JSON.parse(fs.readFileSync(new URL('../data/aom/base.json', import.meta.url)));
const AO1 = JSON.parse(fs.readFileSync(new URL('../data/aoe1/base.json', import.meta.url)));
const AO2 = JSON.parse(fs.readFileSync(new URL('../data/aoe2/base.json', import.meta.url)));
const AO3 = JSON.parse(fs.readFileSync(new URL('../data/aoe3/base.json', import.meta.url)));
const ROUTES = [
  '', 'civs', 'bo', 'bo/agressif', 'matchups', 'matchups/japonais/francais', 'matchups/_/sengoku',
  'contres', 'contres/francais/anglais/2', 'comparer', 'comparer/civs', 'db', 'guide',
  'savoir', 'savoir/glossaire', 'savoir/chronologie', 'savoir/landmarks', 'savoir/tughluq', 'profil', 'quiz', 'page-inconnue',
  'apprendre', 'apprendre/debutant', 'apprendre/intermediaire', 'encyclopedie', 'outils', 'plus', 'comparer/civs/japonais/francais', 'contres/_/_',
  'e/unites/samurai/japonais', 'e/unites/spearman', 'e/batiments/floating-gate/japonais', 'e/technos/daimyo-manor/japonais', 'e/unites/inconnu',
  'bo/francais/build/deux-forums', 'bo/francais/build/deux-forums/entrainement', 'bo/francais/build/inconnu',
  'recherche', 'recherche/lancier', 'recherche/notre%20dame', 'recherche/zzzz', 'db/francais/unites/spearman',
  ...civs.flatMap(s => [`civ/${s}`, `bo/${s}`]),
  ...civs.map(s => `civ/${s}/histoire`),
  ...['bo', 'landmarks', 'matchups', 'unites', 'batiments', 'technos'].map(t => `civ/japonais/${t}`),
  /* hub et Mythology */
  'jeux', 'aom', 'aom/dieux', 'aom/dieux/grecs', 'aom/mineurs', 'aom/mineur/athena', 'aom/pouvoirs', 'aom/bo', 'aom/bo/poseidon', 'aom/db', 'aom/comparer', 'aom/comparer/hoplite/turma',
  'aom/bases', 'aom/pantheons', 'aom/histoire', ...AOM.pantheons.map(p => `aom/histoire/${p.id}`), 'aom/apprendre', 'aom/outils', 'aom/encyclopedie', 'aom/plus', 'aom/sources', 'aom/recherche/hoplite', 'aom/page-inconnue', 'aom/constructor',
  'aom/e/hoplite', 'aom/e/temple-greek', 'aom/e/pickaxe', 'aom/e/bolt', 'aom/e/obsidian-mirror', 'aom/e/way-of-the-sun-bushido', 'aom/e/inconnu',
  ...AOM.pantheons.flatMap(p => ['unites', 'batiments', 'technos'].map(t => `aom/db/${p.id}/${t}`)),
  ...Object.keys(AOM.dieux).map(g => `aom/dieu/${g}`), ...['mineurs', 'unites', 'batiments', 'technos', 'bo', 'histoire'].map(t => `aom/dieu/zeus/${t}`),
  /* AoE I */
  'aoe1', 'aoe1/civs', 'aoe1/bo', 'aoe1/bo/palmyriens', 'aoe1/contres', 'aoe1/contres/3', 'aoe1/contres/4/10', 'aoe1/comparer', 'aoe1/comparer/hoplite/legionary', 'aoe1/comparer/civs', 'aoe1/comparer/civs/grecs/romains',
  'aoe1/bases', 'aoe1/versions', 'aoe1/histoire', 'aoe1/db', 'aoe1/apprendre', 'aoe1/outils', 'aoe1/encyclopedie', 'aoe1/plus', 'aoe1/sources', 'aoe1/recherche/hoplite', 'aoe1/page-inconnue', 'aoe1/constructor',
  'aoe1/e/hoplite', 'aoe1/e/temple', 'aoe1/e/logistics', 'aoe1/e/inconnu', ...['unites', 'batiments', 'technos'].map(t => `aoe1/db/${t}`),
  ...Object.keys(AO1.civs).flatMap(c => [`aoe1/civ/${c}`, `aoe1/civ/${c}/histoire`]), ...['unites', 'batiments', 'technos', 'bo'].map(t => `aoe1/civ/grecs/${t}`),
  /* AoE III */
  'aoe3', 'aoe3/civs', 'aoe3/civs/asie', 'aoe3/civs/cav', 'aoe3/bo', 'aoe3/bo/ff', 'aoe3/bo/francais', 'aoe3/bo/polonais', 'aoe3/bo/fr-standard', 'aoe3/contres', 'aoe3/contres/4/nombre', 'aoe3/contres/3/depense/francais', 'aoe3/contres/2/depense/francais/ottomans', 'aoe3/comparer', 'aoe3/comparer/hussar/skirmisher', 'aoe3/comparer/falconet/standard-army', 'aoe3/comparer/civs', 'aoe3/comparer/civs/chinois/lakotas',
  'aoe3/meta', 'aoe3/bases', 'aoe3/metropole', 'aoe3/histoire', 'aoe3/apprendre', 'aoe3/outils', 'aoe3/encyclopedie', 'aoe3/plus', 'aoe3/sources', 'aoe3/recherche/mousquetaire', 'aoe3/page-inconnue', 'aoe3/constructor',
  'aoe3/e/musketeer', 'aoe3/e/barracks', 'aoe3/e/gang-saw', 'aoe3/e/standard-army', 'aoe3/e/falconet', 'aoe3/e/bow-rider', 'aoe3/e/inconnu', ...['unites', 'batiments', 'technos'].map(t => `aoe3/db/${t}`),
  ...Object.keys(AO3.civs).flatMap(c => [`aoe3/civ/${c}`, `aoe3/civ/${c}/histoire`, `aoe3/civ/${c}/metropole`]), ...['unites', 'batiments', 'technos', 'bo'].map(t => `aoe3/civ/francais/${t}`), 'aoe3/civ/polonais/bo',
  /* AoE II */
  'aoe2', 'aoe2/civs', 'aoe2/civs/toutes', 'aoe2/civs/europe', 'aoe2/civs/afrique', 'aoe2/civs/orient', 'aoe2/civs/asie', 'aoe2/civs/ameriques', 'aoe2/bo', 'aoe2/bo/rush', 'aoe2/bo/francs', 'aoe2/bo/wei', 'aoe2/bo/eclaireurs-22', 'aoe2/contres', 'aoe2/contres/3', 'aoe2/contres/4/nombre', 'aoe2/contres/4/depense/toutes', 'aoe2/comparer', 'aoe2/comparer/knight/pikeman', 'aoe2/comparer/civs', 'aoe2/comparer/civs/francs/mayas',
  'aoe2/meta', 'aoe2/bases', 'aoe2/histoire', 'aoe2/db', 'aoe2/apprendre', 'aoe2/outils', 'aoe2/encyclopedie', 'aoe2/plus', 'aoe2/sources', 'aoe2/recherche/chevalier', 'aoe2/page-inconnue', 'aoe2/constructor',
  'aoe2/e/knight', 'aoe2/e/castle', 'aoe2/e/bloodlines', 'aoe2/e/longbowman', 'aoe2/e/inconnu', ...['unites', 'batiments', 'technos'].map(t => `aoe2/db/${t}`),
  ...Object.keys(AO2.civs).flatMap(c => [`aoe2/civ/${c}`, `aoe2/civ/${c}/histoire`]), ...['matchups', 'unites', 'batiments', 'technos', 'bo'].map(t => `aoe2/civ/francs/${t}`), 'aoe2/civ/wei/matchups', 'aoe2/civ/wei/bo',
];
const VIEWPORTS = [['PC', { viewport: { width: 1440, height: 900 } }], ['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]];

const fails = [];
process.on('uncaughtExceptionMonitor', () => { if (fails.length) console.error(fails.join('\n')); });
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
/* PC et mobile sont indépendants : ils passent en même temps */
await Promise.all(VIEWPORTS.map(async ([name, opts]) => {
  const ctx = await browser.newContext(opts);
  /* pas d'appel réseau externe pendant les tests (AoE4 World) : la page doit se débrouiller sans */
  await ctx.route(u => !u.href.startsWith(BASE), r => r.abort());
  const page = await ctx.newPage();
  let errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE)) errs.push(`fichier manquant ${r.url().slice(BASE.length)}`); });
  /* toutes les pages, réparties sur trois onglets */
  const reste = [...ROUTES];
  await Promise.all(Array.from({ length: 3 }, async () => {
    const pg = await ctx.newPage();
    let errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    pg.on('console', m => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    pg.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE)) errs.push(`fichier manquant ${r.url().slice(BASE.length)}`); });
    while (reste.length) {
      const r = reste.shift();
      errs = [];
      await pg.goto(BASE + '#/' + r);
      await pg.waitForSelector('#view h1', { timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(250);
      const h1 = await pg.locator('#view h1').count();
      if (await pg.locator('#view h1').first().textContent().catch(() => '') === 'Oups') fails.push(name + ' #/' + r + ' : page en erreur');
      const wide = await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      if (errs.length) fails.push(`${name} #/${r} : ${errs.join(' ; ')}`);
      if (!h1) fails.push(`${name} #/${r} : aucun titre h1`);
      if (wide) fails.push(`${name} #/${r} : débordement horizontal`);
    }
    await pg.close();
  }));
  /* bouton Retour sur une page ouverte directement (lien partagé, appli installée) */
  for (const [from, to] of [['bo/japonais', '#/bo'], ['bo/japonais/eco', '#/bo/japonais'], ['civ/japonais/bo', '#/civs'], ['savoir/glossaire', '#/encyclopedie'], ['contres/francais/anglais/2', '#/outils'], ['db/francais', '#/db'], ['e/unites/spearman', '#/encyclopedie'], ['aom/dieu/zeus', '#/aom/dieux'], ['aom/bo/hades/hades-deux-forums', '#/aom/bo/hades'], ['aom/e/hoplite', '#/aom/encyclopedie'], ['aoe2/civ/francs/histoire', '#/aoe2/civs/europe'], ['aoe2/civs/asie', '#/aoe2/civs'], ['aoe2/bo/eclaireurs-22', '#/aoe2/bo'], ['aoe1/civ/grecs/histoire', '#/aoe1/civs'], ['aoe1/e/hoplite', '#/aoe1/db/unites']]) {
    errs = [];
    const p2 = await ctx.newPage();
    p2.on('pageerror', e => errs.push(e.message));
    await p2.goto(BASE + '#/' + from);
    await p2.waitForTimeout(300);
    await p2.locator('[data-back]').first().click();
    await p2.waitForTimeout(300);
    const h = new URL(p2.url()).hash;
    if (errs.length || h !== to) fails.push(`${name} Retour depuis #/${from} : arrivé sur ${h} (attendu ${to}) ${errs.join(' ; ')}`);
    await p2.close();
  }
  // Hub : l'adresse nue propose les jeux, chaque jeu a son menu, sa recherche et sa mémoire.
  {
    const p3 = await ctx.newPage(); errs = []; p3.on('pageerror', e => errs.push(e.message));
    await p3.goto(BASE);
    await p3.waitForSelector('[data-jeu-carte="iv"]');
    if (await p3.locator('.side:visible,.tabbar:visible').count()) fails.push(name + ' hub : menu visible avant le choix du jeu');
    await p3.locator('[data-jeu-carte="aom"]').click();
    await p3.waitForSelector('#view h1:has-text("Codex Mythology")');
    const s3 = p3.locator('[data-search] input:visible');
    await s3.fill('minotore'); await p3.waitForSelector('.results .hit');
    if (!(await p3.locator('.results .hit').first().innerText()).includes('Minotaure')) fails.push(name + ' Mythology : recherche avec faute');
    await s3.press('Escape');
    await p3.goto(BASE + '#/aom/dieu/zeus'); await p3.locator('[data-aom-pin="zeus"]').click();
    await p3.goto(BASE + '#/aom'); await p3.waitForSelector('.mchead[href="#/aom/dieu/zeus"]');
    if (await p3.evaluate(() => localStorage.getItem('codex.maCiv'))) fails.push(name + ' Mythology touche au profil AoE IV');
    /* le logo : d'abord l'accueil du jeu, puis le choix des jeux */
    for (const [page, home] of [['#/civs', '#/'], ['#/aom/dieux', '#/aom'], ['#/aoe1/civs', '#/aoe1'], ['#/aoe2/histoire/francs', '#/aoe2'], ['#/aoe3/civs', '#/aoe3']]) {
      await p3.goto(BASE + page); await p3.locator(`.brand[href="${home}"]:visible`).waitFor();
      await p3.locator('.brand:visible').click(); await p3.locator('.brand[href="#/jeux"]:visible').waitFor();
      if (new URL(p3.url()).hash !== home) fails.push(`${name} logo depuis ${page} : arrivé sur ${p3.url()}`);
      await p3.locator('.brand:visible').click(); await p3.waitForSelector('[data-jeu-carte="iv"]');
    }
    await p3.goto(BASE + '#/jeux'); await p3.locator('[data-jeu-carte="iv"]').click();
    await p3.waitForSelector('#view h1:has-text("Codex AoE IV")');
    if (await p3.locator('.tabbar a[href^="#/aom"],.side a[href^="#/aom"]').count()) fails.push(name + ' menu AoE IV mélangé avec Mythology');
    await p3.goto(BASE + '#/jeux'); await p3.locator('[data-jeu-carte="aoe1"]').click();
    await p3.waitForSelector('#view h1:has-text("Codex AoE I")');
    const s1 = p3.locator('[data-search] input:visible');
    await s1.fill('hoplitte'); await p3.waitForSelector('.results .hit');
    if (!(await p3.locator('.results .hit').first().innerText()).includes('Hoplite')) fails.push(name + ' AoE I : recherche avec faute');
    await s1.press('Escape');
    await p3.goto(BASE + '#/aoe1/civ/grecs'); await p3.locator('[data-aoe1-pin="grecs"]').click();
    await p3.goto(BASE + '#/aoe1'); await p3.waitForSelector('#view a[href="#/aoe1/civ/grecs"]');
    if (await p3.evaluate(() => localStorage.getItem('codex.maCiv') || !(localStorage.getItem('codex.aoe1.civs') || '').includes('grecs'))) fails.push(name + ' AoE I : civ épinglée mal rangée');
    if (await p3.locator('.tabbar a[href^="#/aom"],.side a[href^="#/aom"]').count()) fails.push(name + ' menu AoE I mélangé avec Mythology');
    await p3.goto(BASE + '#/jeux'); await p3.locator('[data-jeu-carte="aoe2"]').click();
    await p3.waitForSelector('#view h1:has-text("Codex AoE II")');
    const s2 = p3.locator('[data-search] input:visible');
    await s2.fill('hallebardié'); await p3.waitForSelector('.results .hit');
    if (!(await p3.locator('.results .hit').first().innerText()).includes('Hallebardier')) fails.push(name + ' AoE II : recherche avec faute');
    await s2.press('Escape');
    await p3.goto(BASE + '#/aoe2/civ/francs'); await p3.locator('[data-aoe2-pin="francs"]').click();
    await p3.goto(BASE + '#/aoe2'); await p3.waitForSelector('.mchead[href="#/aoe2/civ/francs"]');
    if (await p3.evaluate(() => localStorage.getItem('codex.maCiv') || (localStorage.getItem('codex.aoe1.civs') || '').includes('francs'))) fails.push(name + ' AoE II : civ épinglée mal rangée');
    await p3.goto(BASE + '#/jeux'); await p3.locator('[data-jeu-carte="aoe3"]').click();
    await p3.waitForSelector('#view h1:has-text("Codex AoE III")');
    /* le comptoir : changer de métropole, passer en liste et revenir, entrer par un bâtiment */
    /* les villages d'AoE II : changer de civ, passer en liste et revenir, entrer par un bâtiment */
    await p3.goto(BASE + '#/aoe2/civs'); await p3.waitForSelector('.reg2');
    if (await p3.locator('.cpt2, .gcard').count()) fails.push(name + ' AoE II : des civs affichées avant le choix du continent');
    await p3.click('.reg2[href="#/aoe2/civs/asie"]');
    await p3.click('.cpt-s [data-aoe2-village="mongols"]');
    await p3.waitForSelector('.hud-c h2:has-text("Mongols")');
    await p3.click('[data-aoe2-vue="liste"]');
    await p3.waitForSelector('.gallery .gcard');
    await p3.click('[data-aoe2-vue="village"]');
    await p3.click('.lieu2[href="#/aoe2/civ/mongols"]');
    await p3.waitForSelector('.lieu2.on[href="#/aoe2/civ/mongols"]');
    await p3.goto(BASE + '#/aoe3/civs');
    await p3.click('.cpt-s [data-aoe3-ville="japonais"]');
    await p3.waitForSelector('.cpt-n h2:has-text("Japonais")');
    await p3.click('[data-aoe3-vue="liste"]');
    await p3.waitForSelector('.gallery .gcard');
    await p3.click('[data-aoe3-vue="ville"]');
    await p3.click('.lieu3[href="#/aoe3/civ/japonais"]');
    await p3.waitForSelector('.lieu3.on[href="#/aoe3/civ/japonais"]');
    await p3.goto(BASE + '#/aoe3');
    await p3.waitForSelector('#view h1:has-text("Codex AoE III")');
    const s4 = p3.locator('[data-search] input:visible');
    await s4.fill('mousquetere'); await p3.waitForSelector('.results .hit');
    if (!(await p3.locator('.results .hit').first().innerText()).includes('Mousquetaire')) fails.push(name + ' AoE III : recherche avec faute');
    await s4.press('Escape');
    await p3.goto(BASE + '#/aoe3/civ/japonais'); await p3.locator('[data-aoe3-pin="japonais"]').click();
    await p3.goto(BASE + '#/aoe3'); await p3.waitForSelector('.mchead[href="#/aoe3/civ/japonais"]');
    await p3.goto(BASE + '#/aoe3/contres'); await p3.locator('[data-aoe3ct="a"]').selectOption('francais'); await p3.waitForURL(/contres\/3\/depense\/francais\/toutes/);
    if (await p3.evaluate(() => localStorage.getItem('codex.maCiv') || (localStorage.getItem('codex.aoe2.civs') || '').includes('japonais'))) fails.push(name + ' AoE III : civ épinglée mal rangée');
    if (errs.length) fails.push(name + ' hub : ' + errs.join(' ; '));
    await p3.close();
  }
  // Le lien du build exact survit au rechargement ; le mode entraînement conserve les données.
  await page.goto(BASE + '#/bo/francais/build/deux-forums');
  await page.waitForSelector('#bo-deux-forums[open]');
  await page.reload();
  await page.waitForSelector('#bo-deux-forums[open]');
  await page.locator('#bo-deux-forums a[href$="/entrainement"]').click();
  await page.waitForSelector('[data-bo-train]');
  await page.locator('[data-bo-action="next"]').click();
  if (!(await page.locator('[data-bo-count]').innerText()).startsWith('Étape 2 ')) fails.push(name + ' entraînement : étape suivante');
  await page.locator('[data-bo-action="prev"]').click();
  if (!(await page.locator('[data-bo-count]').innerText()).startsWith('Étape 1 ')) fails.push(name + ' entraînement : étape précédente');
  await page.locator('[data-bo-action="timer"]').click();
  await page.waitForTimeout(1200);
  if (await page.locator('[data-bo-clock]').innerText() === '00:00') fails.push(name + ' entraînement : chronomètre');
  await page.locator('[data-bo-action="reset"]').click();
  if (await page.locator('[data-bo-clock]').innerText() !== '00:00') fails.push(name + ' entraînement : réinitialisation');
  await page.locator('.bo-train-modes a').click();
  await page.waitForSelector('#bo-deux-forums[open]');
  await page.goto(BASE + '#/');
  await page.waitForSelector('.home-recent');
  if (!(await page.locator('.home-recent a[href$="/entrainement"]').count())) fails.push(name + ' accueil : dernière consultation absente');
  const search = page.locator('[data-search] input:visible');
  await search.fill('lansier');
  await page.waitForSelector('.results .hit');
  if (!(await page.locator('.results .hit').first().innerText()).includes('Lancier')) fails.push(name+' recherche : correction de faute');
  await search.press('ArrowDown');
  await search.press('Enter');
  await page.waitForURL('**/#/e/unites/spearman/**');
  await page.waitForSelector('#view h1:has-text("Lancier")');
  await search.fill('lancire');
  await page.waitForSelector('.results .hit');
  await search.press('Escape');
  if (await page.locator('.results').count()) fails.push(name+' recherche : fermeture');
  await search.fill('lancier');
  await page.waitForSelector('.results .hit');
  await search.press('Enter');
  await page.waitForSelector('.search-categories');
  await page.locator('[data-goto="search-kind-unite"]').click();
  // Profil : API simulée (aucune requête réelle), résultats connus, débrief et conservation.
  const profile = {profile_id:12345,name:'Joueur test',modes:{rm_solo:{rating:1000,games_count:10,win_rate:40}}};
  const allCivs = JSON.parse(fs.readFileSync(new URL('../data/civs.json', import.meta.url))).civs;
  const ci = slug => allCivs.find(c=>c.slug===slug).a4w;
  const player = (id,civ,result) => ({player:{profile_id:id,name:'Test '+id,civilization:ci(civ),result,rating:1000}});
  const fixture = Array.from({length:8},(_,i)=>({game_id:900+i,kind:'rm_1v1',duration:600,map:'Dry Arabia',teams:[[player(12345,'japonais',i===4?'win':i===5?'unknown':'loss')],[player(23456,'francais','win')]]}));
  fixture[6].teams[1].push(player(34567,'anglais','win'));
  fixture[7].teams[0][0].player.civilization=ci('anglais');
  await ctx.route('https://aoe4world.com/api/v0/players/12345**', async r => {
    await r.fulfill({json:r.request().url().includes('/games?')?{games:fixture}:profile,headers:{'access-control-allow-origin':'*'}});
  });
  await page.evaluate(()=>localStorage.setItem('codex.joueur',JSON.stringify({id:12345})));
  await page.goto(BASE+'#/profil');
  await page.waitForSelector('[data-debrief="900"]', {state:'attached'});
  if (!(await page.locator('#view h1').innerText()).includes('Ma progression')) fails.push(name+' titre progression');
  if (await page.locator('[data-debrief="904"],[data-debrief="905"]').count()) fails.push(name+' débrief sur victoire ou inconnu');
  if (await page.locator('.hardmu a[href="#/matchups/japonais/francais"]').count() !== 1) fails.push(name+' matchup réel absent');
  await page.locator('details.debrief:has([data-debrief="900"]) summary').click();
  const form=page.locator('[data-debrief="900"]');
  await form.locator('[value="contres"]').check();
  await form.locator('textarea').fill('Pique <test>');
  await form.locator('button[type="submit"]').first().click();
  await page.waitForSelector('[data-debrief-links] a[href="#/contres/japonais/francais"]');
  if (!(await page.locator('[data-debrief-patterns]').innerText()).includes('1 débrief')) fails.push(name+' journal non actualisé');
  if (await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)) fails.push(name+' débrief déborde');
  await page.reload();
  await page.waitForSelector('[data-debrief="900"]',{state:'attached'});
  await page.locator('details.debrief:has([data-debrief="900"]) summary').click();
  if (!(await form.locator('[value="contres"]').isChecked()) || await form.locator('textarea').inputValue()!=='Pique <test>') fails.push(name+' débrief non conservé');
  await form.locator('button[name="clear"]').click();
  if (await form.locator('[value="contres"]').isChecked() || await form.locator('textarea').inputValue()!=='') fails.push(name+' débrief non effacé');
  if (await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('codex.debrief.12345')||'{}')).length)) fails.push(name+' débrief subsiste');
  // Détail et analyse d'une partie : défaite (chiffres recopiés compris), victoire, résultat inconnu, partie absente.
  await page.locator('a[href="#/profil/partie/900/analyse"]').click();
  await page.waitForSelector('.pt-verdict.l');
  if (!(await page.locator('.pt-prio').count())) fails.push(name+' analyse : priorité absente sur une défaite');
  await page.locator('.pt-ch summary').click();
  await page.locator('[name="a2.me"]').fill('7:30');
  await page.locator('[name="a2.opp"]').fill('99:00');
  await page.locator('[data-chiffres] button').click();
  if (!(await page.locator('[data-chiffres-status]').innerText()).startsWith('À corriger')) fails.push(name+' analyse : temps impossible accepté');
  await page.locator('[name="a2.opp"]').fill('5:00');
  await page.locator('[data-chiffres] button').click();
  if (!(await page.locator('.pt-verdict').innerText()).includes('retard à l’Âge II')) fails.push(name+' analyse : chiffres non pris en compte');
  if (await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)) fails.push(name+' analyse déborde');
  await page.reload();
  await page.waitForSelector('.pt-verdict.l');
  if (await page.locator('[name="a2.me"]').inputValue()!=='7:30') fails.push(name+' analyse : chiffres non conservés');
  await page.goto(BASE+'#/profil/partie/904');
  await page.locator('[data-analyser]').click();
  await page.waitForSelector('.pt-verdict.w');
  if (await page.locator('.pt-prio').count()) fails.push(name+' analyse : priorité affichée sur une victoire');
  for (const [id, sel] of [['905','.pt-t'],['906','[data-analyser]'],['999','h1:has-text("introuvable")']]) {
    await page.goto(BASE+'#/profil/partie/'+id);
    await page.waitForSelector('#view '+sel);
  }
  await page.locator('[data-back]').first().click();
  if (errs.length) fails.push(name+' erreurs progression : '+errs.join('; '));
  await ctx.close();
}));
await browser.close();
const n = ROUTES.length * VIEWPORTS.length;
console.log(fails.length ? `ÉCHEC (${fails.length}) :\n` + fails.join('\n') : `OK : ${n} pages et 20 retours testés, aucune erreur`);
process.exit(fails.length ? 1 : 0);
