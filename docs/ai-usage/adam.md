# Usage de l'IA : Adam

Format : date · outil · ce que j'ai demandé · ce que j'ai gardé / modifié / rejeté, et pourquoi.

> ✏️ À relire et compléter avec mes propres mots avant chaque rendu. Ce qui compte : ce que j'ai vérifié, compris et corrigé.

| Date | Outil | Ce que j'ai demandé | Ce que j'ai gardé / modifié / rejeté, et pourquoi |
| --- | --- | --- | --- |
| 24/09 | Claude | Vérifier que les étapes 1 à 5 de la mise en place (dépôt, init Nuxt, modules, scripts) étaient faites | Constat de l'IA : modules et scripts sur une branche non mergée, `vitest.config.ts` manquant, `typescript.strict` non activé. _À compléter : ce que j'ai vérifié moi-même._ |
| 24/09 | Claude | Écrire la CI GitHub Actions et le template de PR | _À compléter : ce que j'ai vérifié (étapes de la CI, version de Node)._ |
| 24/09 | Claude | Écrire le moteur de promotions et ses tests | _À compléter : j'ai recalculé les 8 scénarios à la main, par ex. le n° 2 (plafond 25 % de 59,97 € = 14,99 €, donc code réduit à 8,99 €)._ |
| 24/09 | Claude | Catalogue, fiche produit, panier, authentification | _À compléter : ce que j'ai relu, compris, modifié ou rejeté._ |
| 16/10 | Claude Code | Issue #19 : sélection du comparateur (`utils/compare.ts`, store, `CompareToggle`, `CompareBar`) | Gardé les fonctions pures testées et le store sur le modèle du panier. Corrigé un bug de `useAsyncData` dans `CompareBar`. Testé moi-même au clavier. |
| 09/12 | Claude | Relecture des PR #24 et #26, préparation de la release v0.2.0 | J'ai choisi moi-même les commentaires publiés, après avoir vérifié les critères du sujet. |
| 11/12 | Claude Code | Issue #43 (F9a) : `mergeCarts` et `describeMerge` avec leurs tests | Gardé la plus grande quantité plutôt que la somme (sinon chaque connexion doublerait le panier) et le plafond au stock. |
| 12/12 | Claude Code | Corriger ma PR #62 après la review de Théo | Gardé ses 3 remarques, vérifiées sur ses exemples, avec un test pour chacune. |
| 14/12 | Claude Code | Issue #45 (F9b) : fusion du panier du compte à la connexion | Gardé la logique en fonctions pures testées. En cas d'échec, la fusion est annulée et le panier du visiteur est gardé. Vérifié dans le navigateur. |
| 14/12 | Claude Code | Corriger ma PR #67 après la review de Rahman | Gardé sa remarque : le focus revient sur le contenu à la fermeture du message de fusion. Testé au clavier. |
| 14/12 | Claude Code | Issue #48 (T1) : seuils de couverture et tests de non-régression des promotions | Gardé les seuils et les tests. Vérifié qu'un test faux fait bien échouer la CI. |
| 14/12 | Claude Code | Appliquer la suggestion de Rahman sur ma PR #70 | Gardé : tous les fichiers apparaissent dans le rapport de couverture du terminal. |
| 14/12 | Claude Code | Issue #54 (L1) : rapports Lighthouse et Lighthouse CI | Gardé le script et le workflow séparé. Corrigé l'URL du comparateur, mesurée d'abord sans produits. |
| 16/12 | Claude Code | Corriger ma PR #78 après la review de Rahman | Gardé sa remarque : relancer le script ne supprime plus les scores du tunnel. |
| 16/12 | Claude Code | Relire ma PR #78 et mesurer le tunnel connecté | Corrigé la saisie de l'étape 3, qui bloquait la mesure. J'ai lancé moi-même le script avec le compte de démo : 12 pages à 100. |
| 22/12 | Claude Code | Issue #53 : parcours clavier du site, puis correction de 2 défauts de focus (cartes du catalogue, suppression d'une ligne du panier) | Parcours fait par l'IA dans Chrome, NVDA non testé. Gardé les 2 corrections, vérifiées au clavier. Pagination non corrigée. |
| 22/12 | Claude Code | Appliquer la remarque de Rahman sur ma PR #81 | Gardé : le focus se calcule sur les lignes affichées du panier. |
| 22/12 | Claude Code | Test NVDA de la #53 | NVDA sans voix, journal lu par l'IA qui pilotait Chrome : 5 points OK, 3 remarques mineures. Ensuite j'ai refait moi-même les 5 points avec la voix : tout OK. |
| 23/12 | Claude Code | Release v1.0.0 (#56) : version, CHANGELOG, tag et GitHub Release | Gardé : CHANGELOG relu et approuvé par Rahman, site Vercel vérifié après le déploiement. |
