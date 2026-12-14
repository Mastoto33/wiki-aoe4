# Codex AoE IV

Le compagnon de partie tiré du **Wiki AoE4** : une web app installable pour avoir la fiche d'une civ en deux secondes, suivre un build order étape par étape pendant la partie, préparer un matchup et consulter toutes les unités et tous les bâtiments du jeu. Tout le contenu est dans l'app, sans renvoi vers Notion.

## Ce que fait l'app

- **Civilisations** : les 25 civs (14 principales, 11 variantes), filtrables par origine, difficulté officielle et type. Les civs avec une **fiche** ont tout dans l'app (forces/faiblesses, unités, bonus, landmarks, stratégie par âge, matchups, pro tips, histoire complète avec frise des âges) ; les autres affichent le résumé et les bonus officiels du jeu, le style de jeu et comment les affronter.
- **Base de données** : unités, bâtiments et technologies des 25 civs avec noms officiels FR, coûts, PV, armures, armes et bonus par âge, producteurs.
- **Build orders** : des builds *pas à pas* (étapes, population, répartition des villageois Nourriture/Bois/Or/Pierre) et des *plans de jeu* par âge.
- **Mode partie** : plein écran, une étape à la fois, en gros. Espace ou → pour avancer, ← pour revenir, C pour le chrono, Échap pour quitter. Sur mobile, gros boutons et écran qui reste allumé.
- **Matchups** : « je joue X contre Y » → le conseil de ta fiche + le plan adverse, la menace, quoi jouer et comment.
- **Bien jouer** : les réflexes macro, apprendre un build, repères de timings, erreurs fréquentes, triangle des unités.
- **Ma civ** épinglée, recherche rapide (touche `/` sur PC), thème sombre ou clair, fonctionne hors ligne une fois ouverte.

Vue PC : barre latérale, fiche + colonne « en bref » à droite. Vue mobile : barre d'onglets en bas.

## Organisation

```
index.html            styles + squelette
app.js                routeur et vues (aucune dépendance)
data/civs.json        liste des civs (métadonnées tirées des bases Notion)
data/fiches/*.json    fiches complètes (une par civ)
data/histoire/*.md    histoire et focus historiques (Markdown simple, blocs :::frise et :::info)
data/db/*.json        base de données du jeu, générée par tools/build_db.py depuis aoe4world/data
img/db/*.webp         planches d'icônes (une par civ)
data/matchups.json    fiche « Quoi jouer contre qui ? »
data/guides.json      section « Bien jouer »
tools/check.mjs       vérifie les données (node tools/check.mjs)
sw.js                 hors ligne
```

## Ajouter une civ

1. Créer `data/fiches/<slug>.json` sur le modèle de `francais.json`.
2. Mettre `"fiche": true` sur la civ dans `data/civs.json`.
3. Ajouter le fichier à la liste `CORE` de `sw.js` et monter la version `V`.
4. `node tools/check.mjs`.

## Format d'un build order pas à pas

```json
{ "age": 1, "pop": 13, "t": "≈ 3:00", "vils": [8, 2, 3, 0], "txt": "…", "cle": true }
```

`vils` = villageois sur Nourriture, Bois, Or, Pierre. `cle` surligne une étape clé (passage d'âge). `t` est optionnel.

Voir [SETUP.md](SETUP.md) pour la mise en ligne.

---

_Age of Empires IV © Microsoft Corporation. Les drapeaux (img/flags, repris d'[AoE4 World Explorer](https://github.com/aoe4world/explorer)), les icônes et les données de jeu (img/db, data/db, tirées d'[aoe4world/data](https://github.com/aoe4world/data), licence MIT) sont utilisés selon les [Game Content Usage Rules](https://www.xbox.com/en-US/developers/rules) de Microsoft. Projet non commercial, non affilié à Microsoft._
