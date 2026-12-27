# Bored Dev Playground

Ce projet fait partie du Bored Dev Playground : https://ghermin.github.io/ (repo `Ghermin/Ghermin.github.io`, en local `../bored-dev-playground`).
Sa page GitHub (`index.html` + `src/` (la page est l'appli elle-même)) suit le kit commun du playground.

Avant de modifier la page ou le style, se demander si le changement est local ou global :

- **Global** (bandeau, cartes, boutons, puces, pied de page, couleurs neutres, comportement clair / sombre…) : ne pas le faire ici. `src/playground.css` est une copie de `kit/playground.css` du playground : modifier le kit là-bas, lancer `sh kit/sync.sh`, puis commiter dans chaque projet.
- **Local** (couleurs du projet) : le faire dans la page, en redéfinissant les variables `--pg-*` après le kit.
- Si le nom, la description, les tags, l'icône ou l'adresse du projet changent, mettre à jour sa carte dans `index.html` du playground.
- Icônes (favicons, icônes Android et Windows, logo de la page) : générées par le playground à partir de `brand/icons/no-noob-no-arnaque.svg` (`node build.js no-noob-no-arnaque` dans `brand/`). Ne pas les redessiner ici : modifier le SVG là-bas, relancer, puis commiter dans les deux repos.

À garder sur la page : le bandeau `pg-strip` qui ramène au playground, le thème clair / sombre automatique, le responsive (pas de défilement horizontal sur mobile), les 2 polices du playground et aucune autre (Bricolage Grotesque via `--pg-font` du kit, JetBrains Mono via `--pg-mono`), les couleurs du dégradé de son icône (`--pg-accent` / `--pg-accent-2`) sans autre couleur décorative.

L'écran affiché est dans l'adresse (`routeUrl` / `routeFromUrl` dans `src/store.ts` : `?page=vehicule&id=…`, `rapport`, `comparaison`, `diagnostic`, `direct`), pour revenir au même écran en rechargeant ou depuis un favori. Les identifiants sont tirés au hasard et n'existent que sur l'appareil : ouverte ailleurs, l'adresse ramène à l'accueil ; un diagnostic ou des données en direct, qui demandent une connexion en cours, ramènent à la fiche du véhicule. Jamais de plaque, de VIN ni de code défaut dans une adresse. Pas de `rel="canonical"` ni d'`og:url` sur cette page.
