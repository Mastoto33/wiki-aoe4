# Codex Age of Empires

L'adresse nue ouvre l'écran « À quoi tu joues ? ». Chaque jeu garde ensuite la même mise en page :

- **Age of Empires IV** : `#/…` (toutes les adresses existantes sont inchangées) ;
- **Age of Mythology: Retold** : `#/aom/…` ;
- **Age of Empires I** (version Return of Rome, dans AoE II: DE) : `#/aoe1/…` ;
- **Age of Empires II: Definitive Edition** (56 civs, hors mode Chronicles) : `#/aoe2/…` ;
- **Age of Empires III: Definitive Edition** (24 civs) : `#/aoe3/…`.

Le registre des jeux est dans `js/jeux.js` (menu, recherche, pied de page de chaque jeu), la partie Mythology dans `js/aom.js`, la partie AoE I dans `js/aoe1.js`, la partie AoE II dans `js/aoe2.js`, la partie AoE III dans `js/aoe3.js`, leurs styles dans `hub.css`. Les réglages d'AoE IV (`codex.*` dans le navigateur) ne sont pas touchés ; Mythology utilise `codex.aom.dieux`, AoE I `codex.aoe1.civs`, AoE II `codex.aoe2.civs`, AoE III `codex.aoe3.civs`, et `codex.jeu` retient le dernier jeu ouvert.

### Données Mythology

- `data/aom/base.json`, `data/aom/db.json`, `img/aom/` : générés par `python3 -I tools/build_aom.py <copie de github.com/12sg3/aom_tech_tree>` (licence MIT, jointe dans `tools/aom/`), données du jeu 19.16313 avec l'équilibrage 19.18883 ajouté dans le script.
- `tools/aom/*.txt` et `dieux.json` : noms et textes français, **traduction maison** (le nom anglais officiel est affiché partout).
- `data/aom/meta.json` : patch et taux de victoire (relevé aomstats.io daté). `data/aom/bo.json` : builds tirés de guides publiés, avec auteur, lien et date. Un dieu sans source reste vide.
- `data/aom/histoire/<panthéon>.md` : récit du panthéon et mythe de chacun de ses dieux (accroche, texte, lien avec le jeu, sources).
- `data/aom/histoire/cles/<panthéon>.json` : guide de lecture du panthéon, au même format que `data/histoire/cles` (carte dessinée par `tools/build_cartes.mjs`).
- `node tools/check-aom.mjs` vérifie le tout.

### Données Age of Empires I

- `data/aoe1/base.json`, `data/aoe1/db.json`, `img/aoe1/` : générés par `python3 -I tools/build_aoe1.py <copie de github.com/SiegeEngineers/aoe2techtree>` (licence MIT, jointe dans `tools/aoe1/`), dossier `ror`, mise à jour 162286. Noms français officiels du jeu.
- `tools/aoe1/civs.json` : textes des 17 civs (bonus, forces, faiblesses, plan de jeu), écrits à la main.
- `data/aoe1/bo.json` : builds tirés de guides publiés, avec auteur, lien et date. Aucun taux de victoire : il n'existe pas de relevé fiable pour ce mode.
- `data/aoe1/histoire/<civ>.md` et `data/aoe1/histoire/cles/<civ>.json` : récit et guide de lecture, au même format que les civs du IV (cartes par `tools/build_cartes.mjs`).
- `node tools/check-aoe1.mjs` vérifie le tout.

### Données Age of Empires II

- `data/aoe2/base.json`, `data/aoe2/db.json`, `img/aoe2/` : générés par `python3 -I tools/build_aoe2.py <copie de github.com/SiegeEngineers/aoe2techtree> [dossier Natural Earth]` (licence MIT, jointe dans `tools/aoe2/`), mise à jour 188329 du 27 octobre 2026. Quelques textes officiels français faux ou obscurs y sont réécrits (voir `DESC`).
- `tools/aoe2/civs.json` : textes des 56 civs (style, forces, faiblesses, plan de jeu), écrits à la main.
- `data/aoe2/bo.json` : 28 builds résumés et traduits de guides publiés, avec auteur et lien. Les pages d'origine ne sont pas datées, le site l'affiche.
- `data/aoe2/meta.json` : taux de victoire et duels relevés à la main sur AoE2Ladder. À refaire de temps en temps ; les duels sont partiels.
- `img/aoe2/village-<civ>.svg` : les 56 villages vus en biais (page Civilisations et haut des fiches), dessinés par `node tools/aoe2/villages.mjs [civ…]`. Les sept bâtiments sont toujours à la même place : si tu en déplaces un, change aussi `LIEUX2` dans `js/aoe2.js`. `img/aoe2/monde.svg` est la mini-carte (`node tools/aoe2/villages.mjs monde <ne_50m_land.geojson>`).
- `data/aoe2/histoire/<civ>.md` et `data/aoe2/histoire/cles/<civ>.json` : même format que les autres jeux, avec en plus `retenir`.
- `tools/atlas.py` : illustrations « carte ancienne » communes à AoE I, AoE II et AoE III.
- `img/aoe{1,2,3}/couverture.webp` : images de l'écran de choix, et `entete.webp` (un par jeu, IV dans `img/covers/`, Mythology dans `img/aom/`) : bandeaux d'accueil, recadrés depuis les illustrations officielles des Definitive Edition sur Steam (© Microsoft, Game Content Usage Rules).
- `node tools/check-aoe2.mjs` vérifie le tout.

### Données Age of Empires III

- `data/aoe3/base.json`, `data/aoe3/db.json`, `img/aoe3/art-*.webp` : générés par `python3 -I tools/build_aoe3.py <copie de github.com/ikaros-ch/aoe3-de-skill> [dossier Natural Earth]` (licence MIT, jointe dans `tools/aoe3/`), données du jeu 19.17293. Les statistiques modifiées par la mise à jour 19.18806 du 11 novembre 2026 sont reportées dans le script (`maj()`), pas toutes les cartes.
- `tools/aoe3/*.txt` et `civs.json` : noms et textes français, **traduction maison** (le nom anglais officiel est affiché partout).
- Aucune image du jeu, sauf la couverture : pictogrammes dessinés dans `js/aoe3.js`, médaillons des civs par `node tools/aoe3/drapeaux.mjs`, villes (`img/aoe3/ville-<civ>.svg`) par `node tools/aoe3/villes.mjs`. Les sept bâtiments d'une ville sont toujours à la même place : si tu en déplaces un (`X`), déplace aussi son lien (`LIEUX3` dans `js/aoe3.js`).
- `data/aoe3/bo.json` : 13 builds résumés et traduits de guides de joueurs, avec auteur et lien. Une civ sans source reste vide.
- `data/aoe3/meta.json` : taux de victoire relevés à la main sur AoE Scout. Pas de duels : aucune source publique trouvée.
- `data/aoe3/histoire/<civ>.md` et `data/aoe3/histoire/cles/<civ>.json` : même format que pour AoE II.
- `node tools/check-aoe3.mjs` vérifie le tout.

## Codex AoE IV

Le compagnon de partie tiré du **Wiki AoE4** : une web app installable pour avoir la fiche d'une civ en deux secondes, suivre un build order étape par étape pendant la partie, préparer un matchup et consulter toutes les unités et tous les bâtiments du jeu. Tout le contenu est dans l'app, sans renvoi vers Notion.

## Ce que fait l'app

- **Civilisations** : les 25 civs (14 principales, 11 variantes), filtrables par origine, difficulté officielle et extension. Chaque civ a une fiche complète : forces et faiblesses, unités clés, mécaniques uniques, landmarks, stratégie par âge, matchups, pro tips, histoire.
- **Histoire** (un onglet par civ) : l'essentiel en une minute, carte des lieux, dates clés avec leurs conséquences, événements au même moment chez les autres civs, clés de compréhension, personnages, récit et landmarks, traces actuelles.
- **Build orders** : 3 ou 4 builds *pas à pas* par civ (étapes, population, villageois par ressource, icônes des unités), filtrables par objectif. Chaque build possède une adresse partageable (`#/bo/<civ>/build/<id>`) et un mode entraînement avec une étape à la fois, le chronomètre indépendant et les raccourcis clavier ←/→. Une partie est recalée sur les builds les mieux notés d'aoe4guides, source affichée.
- **Préparer un matchup** (3 onglets) : plan de jeu « je joue X contre Y » (verdict, plan adverse, menace, quoi jouer, build conseillé) ; contres d'unités, qui bat qui à un âge donné, calculé depuis les stats officielles (modèle simplifié : sans forge, technos ni micro) ; les deux civs côte à côte.
- **Comparateur d'unités** : deux unités côte à côte, duel à ressources égales.
- **Base de données** : unités, bâtiments et technologies des 25 civs avec noms officiels FR, coûts, PV, armures, armes et bonus par âge, producteurs.
- **Encyclopédie** : une page par unité, bâtiment, technologie et landmark (`#/e/<type>/<id>/<civ>`) : civs qui l'ont, stats âge par âge, conseil de la fiche pour un landmark, et pour une unité ses bonus, ses points faibles et ses duels contre les unités de base.
- **Apprendre** : un parcours débutant et un parcours intermédiaire (6 leçons chacun, un exercice mesurable par leçon, progression cochée et gardée dans le navigateur), données dans `data/apprendre/parcours.json`.
- **Bien jouer** et **Savoir** : réflexes macro, timings, erreurs fréquentes, triangle des unités ; glossaire, focus sur les mécaniques historiques, chronologie, index des landmarks.
- **Accueil et méta** : patch en cours, taux de victoire en direct (API publique AoE4 World), stratégies du moment.
- **Analyse d'une partie** (`#/profil/partie/<id>`) : détail d'une partie du compte lié (joueurs, civs, niveaux, points) et bouton « Analyser cette partie », pour les victoires comme pour les défaites. Voir plus bas ce que l'analyse sait et ne sait pas.
- **Mon profil** : 1 à 3 civs préférées, compte AoE4 World lié (classement, analyse des dernières parties), quiz « quelle civ pour toi ».
- **Recherche universelle** (touche `/` sur PC) : civs, unités, bâtiments, technologies, landmarks, build orders, glossaire et pages, avec une page de résultats complète (`#/recherche/<texte>`). Thème clair ou sombre, installable. Hors ligne : les fiches, histoires et pages Apprendre sont disponibles une fois l'app ouverte ; le bouton « Tout télécharger pour le hors ligne » (Mon profil) ajoute la base de données, les icônes et les illustrations des 25 civs (≈ 12 Mo). Données et images sont servies depuis le cache (instantané), le code depuis le réseau avec 3 s maximum.

Le site est rangé en **5 piliers** : Accueil, Civilisations, Apprendre (builds, Bien jouer, focus, glossaire), Encyclopédie (base de données, landmarks, chronologie), Outils (Préparer un matchup, comparateur d'unités, quiz), plus **Moi** (profil). Toutes les anciennes adresses restent valables.

Vue PC : barre latérale groupée par pilier, fiche + colonne « en bref » à droite. Vue mobile : 5 onglets en bas (Accueil · Civs · Builds · Apprendre · Plus), profil et thème dans l'en-tête.

## Organisation

```
index.html            squelette (barre latérale, barre d'onglets mobile, icônes SVG)
styles.css            styles, thème clair et sombre
js/*.js               scripts sans dépendance, chargés dans l'ordre par index.html ; ceux des autres jeux (aom, aoe1, aoe2, aoe3) à la première ouverture du jeu :
                      core (utilitaires, données) · contenu (Markdown, mécaniques) · histoire (onglet Histoire) · db · icones
                      nav (menu, recherche) · vues · profil · combat · meta · savoir · piliers · encyclo · entrainement · app (routeur)
data/civs.json        liste des civs (métadonnées, période, difficulté, extension, identifiant AoE4 World a4w)
data/quiz.json        quiz « quelle civ pour toi » : questions, traits, profil de chaque civ
data/fiches/*.json    fiches complètes (une par civ)
data/histoire/*.md    histoire et focus historiques (Markdown simple, blocs :::frise et :::info)
data/histoire/cles/   guide de lecture de chaque page Histoire (essentiel, dates, clés, personnages, lieux) ; champ « carte » dessiné par tools/build_cartes.mjs
data/savoir/          glossaire, focus mécaniques (focus.json + *.md), repères de la chronologie
data/index.json       index de la recherche, généré par tools/build_index.mjs
data/db/*.json        base de données du jeu, générée par tools/build_db.py depuis aoe4world/data
img/db/*.webp         planches d'icônes (une par civ)
data/matchups.json    fiche « Quoi jouer contre qui ? »
data/guides.json      section « Bien jouer »
data/meta.json        patch en cours, notes et stratégies du moment
tools/build_index.mjs régénère data/index.json
tools/build_cartes.mjs redessine les cartes de l'onglet Histoire après un changement de lieu
tools/check.mjs       vérifie les données (node tools/check.mjs)
tools/parcours.mjs    ce que l'on garde en changeant de page, sur 4 formats et 2 thèmes
tools/check-horsligne.mjs chargement par jeu, hors ligne et mise à jour du cache
tools/check-liens.mjs suit tous les liens internes (--externes : teste aussi les adresses extérieures)
tools/smoke.mjs       tests de fumée : ouvre toutes les pages, PC et mobile (voir plus bas)
sw.js                 hors ligne : socle gardé à la première visite, chaque jeu gardé en entier à sa première ouverture
```

## Vérifier avant de publier

```
node tools/build_index.mjs    # après toute modification des fiches, de la base ou du glossaire
node tools/check-training.mjs # liens et mode entraînement : tous les builds (sans navigateur)
node tools/check.mjs          # cohérence des données (fichiers, noms d'unités et de landmarks, périodes, index à jour)
python3 -m http.server 8000   # dans un autre terminal
node tools/smoke.mjs          # toutes les routes, PC et mobile : zéro erreur JavaScript attendue
node tools/parcours.mjs       # parcours utilisateur, tablette et thème sombre compris
node tools/check-horsligne.mjs # hors ligne, avec son propre serveur
node tools/check-liens.mjs    # environ 10 000 pages, une minute
```

`smoke.mjs` utilise Playwright (`npm i -g playwright` puis `npx playwright install chromium` si besoin) ; l'adresse se change avec `BASE=http://localhost:8000/ node tools/smoke.mjs`.

## Ajouter une civ

1. Créer `data/fiches/<slug>.json` sur le modèle de `francais.json` : chaque unité et chaque landmark porte l'`id` de l'objet dans `data/db/<slug>.json`.
2. Mettre `"fiche": true` et l'identifiant AoE4 World (`a4w`) sur la civ dans `data/civs.json`, ajouter son profil dans `data/quiz.json`.
3. Ajouter le fichier à la liste `iv` de `sw.js` et monter la version `V`.
4. `node tools/build_index.mjs` puis `node tools/check.mjs`.

## Format d'un build order pas à pas

```json
{ "age": 1, "pop": 13, "t": "≈ 3:00", "vils": [8, 2, 3, 0], "txt": "…", "cle": true }
```

`vils` = villageois sur Nourriture, Bois, Or, Pierre. `cle` surligne une étape clé (passage d'âge). `t` est optionnel.

Chaque build porte aussi `"patch"` : le patch sur lequel il a été vérifié (`"17.1"`), ou `null` tant qu'il ne l'est pas. Un build repris d'aoe4guides garde sa `source` (`url`, `auteur`, `titre`, `saison`, `maj` = date de mise à jour de la source). L'app affiche « Vérifié patch 17.1 » quand `patch` vaut le patch en cours (data/meta.json), « Source 2024, à revérifier » quand la source a plus d'un an, « À vérifier » sinon. Un plan de jeu qui n'a pas d'équivalent publié porte `"controle": "17.1"` (noms, âges et technologies comparés à la base du patch) et s'affiche « Plan de jeu, sans source » : ses temps sont indicatifs. Une étape que la source ne chiffre pas garde `"pop": null, "vils": null` : ne jamais compléter à la main. Le champ `technos` de la fiche (technologies gratuites, à prix réduit, en argent…) s'ajoute aux conseils de tous les builds de la civ et à la priorité de l'analyse de partie. `check.mjs` en fait le compte. `notesPatch` (`{"patch": "17.1", "notes": […]}`) liste ce que le dernier patch change pour ce build ; un build est marqué vérifié quand sa source date de l'équilibrage du patch précédent ou plus récent et que les changements du patch en cours ont été relevés.

Voir [SETUP.md](SETUP.md) pour la mise en ligne.

---

_Age of Empires IV © Microsoft Corporation. Les drapeaux (img/flags, repris d'[AoE4 World Explorer](https://github.com/aoe4world/explorer)), les icônes et les données de jeu (img/db, data/db, tirées d'[aoe4world/data](https://github.com/aoe4world/data), licence MIT) sont utilisés selon les [Game Content Usage Rules](https://www.xbox.com/en-US/developers/rules) de Microsoft. Projet non commercial, non affilié à Microsoft._

### Itération UX — recherche, accueil et navigation

- Recherche : normalisation des accents, ponctuation et ligatures, correction limitée aux noms/alias (une faute, ou deux pour un mot d'au moins huit lettres), résultats exacts prioritaires. Entrée ouvre tous les résultats ; flèches puis Entrée ouvre la suggestion ; Échap ferme. Les catégories permettent de rejoindre directement les types de résultat.
- Navigation : accès direct aux contres et à la comparaison des civilisations, état actif distinct. L'accueil garde le dernier build exact dans le stockage local (`codex.lastBuild`), sans toucher aux favoris et sans reprendre le chronomètre. Le choix initial de civilisation est replié. La mise à jour des statistiques ne reconstruit plus l'accueil.
- Entraînement : chronomètre mis en évidence sur les petits écrans ; un garde-fou empêche une ancienne navigation asynchrone d'écraser la plus récente. Service worker v19.
- Vérification locale : `node tools/check-training.mjs` (77 builds) et `node tools/check-search.mjs` (index de 1176 entrées), puis `node --check` sur les scripts. Pour le navigateur, lancer `python3 -m http.server 8000`, installer Playwright et Chromium puis `node tools/smoke.mjs`. Un Chromium système peut être indiqué avec `CHROMIUM=/chemin/chromium`. Le Chromium local n'a pas démarré dans l'environnement de travail ; ne pas considérer la validation visuelle de cette branche comme acquise avant l'exécution des tests.

### Analyse d'une partie
- `js/partie.js` croise l'API publique d'AoE4 World : écart de MMR (formule Elo), taux de victoire du matchup, de la civ sur la carte et durée médiane, dans la tranche de niveau du joueur (ignorés sous 50 parties ou dans la marge d'erreur), plus l'historique récent du joueur.
- L'API ne fournit ni temps de passage d'âge, ni économie, ni pertes : la page de résumé d'AoE4 World n'est pas ouverte aux clients automatiques et le Codex ne cherche pas à la lire. Le joueur peut recopier ces chiffres dans un formulaire facultatif, gardé localement sous `codex.chiffres.<profile_id>`.
- Un constat est « mesuré » ou « piste à confirmer » : ne jamais présenter une déduction comme une cause certaine.
- Test : `node tools/check-partie.mjs` (règles d'analyse, sans navigateur).

### Ma progression (accompagnement léger)
- Le menu « Préparer une partie » regroupe les builds, matchups, contres et comparateurs. Le glossaire est rattaché à l’encyclopédie. Les anciennes URLs restent valides.
- `#/profil` affiche le compte public AoE4 World, les 15 dernières parties (sur un maximum demandé de 50), le bilan des résultats et les préférences existantes.
- Un débrief facultatif par défaite permet de cocher des difficultés et d’ajouter une note libre (500 caractères). Le journal et ses tendances reposent sur ces déclarations et non sur une analyse automatique des replays.
- Les notes sont stockées localement sous `codex.debrief.<profile_id>`, indépendamment de chaque compte, modifiables ou supprimables. Aucune note n’est envoyée à AoE4 World. Pas de programme hebdomadaire ni d’obligation.
- Les statistiques par matchup distinguent la civ réellement jouée, ignorent les résultats inconnus et réservent les comparaisons 1v1 aux parties à deux joueurs. Les tendances de durée et de carte ne prétendent pas identifier une cause de défaite.
- Tests navigateur : `tools/smoke.mjs` emploie une réponse AoE4 World simulée pour vérifier le débrief sur PC et mobile, la sauvegarde, le rechargement, la suppression et les liens de ressources sans interroger le service réel.
