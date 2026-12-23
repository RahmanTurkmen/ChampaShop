# ChampaShop

Vitrine en ligne de la boutique fictive **ChampaShop**, construite avec Nuxt 4, Vue 3 (`<script setup>`), TypeScript strict, Pinia, Zod, Vitest et Playwright. Les données viennent de l'API [DummyJSON](https://dummyjson.com).

- **Site en ligne** : https://champashop-psi.vercel.app (branche `main`, mise à jour à chaque release)
- **Version** : v1.0.0 (semaine 3). L'historique des versions est dans [Conventions Git](#conventions-git) et dans les [GitHub Releases](https://github.com/RahmanTurkmen/ChampaShop/releases).
- **Accessibilité** : [`docs/accessibilite.md`](docs/accessibilite.md) (audit) et [`docs/lighthouse/`](docs/lighthouse/README.md) (12 rapports Lighthouse, tous à 100)

## Sommaire

1. [Installation](#installation)
2. [Scripts](#scripts)
3. [Déploiement](#déploiement)
4. [Fonctionnalités](#fonctionnalités)
5. [Architecture](#architecture)
6. [Choix techniques](#choix-techniques)
7. [Accessibilité et rapports Lighthouse](#accessibilité-et-rapports-lighthouse)
8. [Conventions Git](#conventions-git)
9. [Répartition des rôles](#répartition-des-rôles)
10. [Usage de l'IA](#usage-de-lia)

## Installation

Prérequis : **Node.js ≥ 22.22** (Node 24 LTS recommandé) et npm.

```bash
git clone https://github.com/RahmanTurkmen/ChampaShop.git
cd ChampaShop
npm install
npm run dev        # http://localhost:3000
```

Pour lancer les tests de bout en bout, il faut en plus télécharger le navigateur de Playwright une fois (`npx playwright install chromium`) : voir [Tests de bout en bout](#tests-de-bout-en-bout-playwright). Les mesures Lighthouse ont besoin de Chrome installé sur la machine : voir [`docs/lighthouse/README.md`](docs/lighthouse/README.md).

Variables d'environnement facultatives (fichier `.env`, jamais commité) :

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `NUXT_PUBLIC_API_BASE` | `https://dummyjson.com` | URL de l'API |
| `NUXT_PUBLIC_SITE_URL` | `http://localhost:3000` | URL publique (sitemap, Open Graph) |
| `NUXT_PUBLIC_AUTH_EXPIRES_IN_MINS` | `30` | Durée du token. Mettre `1` pour tester le refresh |

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run preview` | Prévisualise le build |
| `npm run lint` | ESLint (`no-explicit-any` en erreur) |
| `npm run lint:fix` | Corrige automatiquement ce qui peut l'être |
| `npm run format` | Formate le code avec Prettier |
| `npm run typecheck` | Vérification TypeScript stricte (`nuxt typecheck`) |
| `npm run test` | Tests unitaires Vitest |
| `npm run test:e2e` | Tests de bout en bout Playwright sur le build de production (voir ci-dessous) |
| `npm run lighthouse` | Mesure l'accessibilité de 12 pages avec Lighthouse et écrit les rapports dans `docs/lighthouse/` (voir [Accessibilité et rapports Lighthouse](#accessibilité-et-rapports-lighthouse)) |
| `npm run test:coverage` | Tests + couverture de `app/utils/` (échec si `utils/promotions.ts` passe sous 90 % en lignes, branches ou fonctions) |

La CI GitHub Actions lance sur chaque Pull Request trois jobs :

- `Lint, typecheck, tests, build` (`.github/workflows/ci.yml` : `install → lint → typecheck → test:coverage → build`), **la seule vérification obligatoire des branches protégées** ;
- `Tests de bout en bout (Playwright)` (`ci.yml`, voir ci-dessous) ;
- `Lighthouse accessibilité ≥ 95` (`.github/workflows/lighthouse.yml`, voir [Accessibilité et rapports Lighthouse](#accessibilité-et-rapports-lighthouse)).

### Tests de bout en bout (Playwright)

Les tests de `tests/e2e/` pilotent un vrai navigateur (Chromium) sur le **build de production**, pas sur `nuxt dev` : c'est ce qui est déployé (rendu serveur, bundles minifiés, cookies).

```bash
npm ci
npx playwright install chromium   # une seule fois : télécharge le navigateur
npm run build
npm run test:e2e
```

- `playwright.config.ts` : un seul navigateur (CI plus rapide), serveur lancé par `webServer` (`node .output/server/index.mjs` sur le port 3100, ou `E2E_PORT`), traces et captures conservées seulement à l'échec. En local, un serveur déjà lancé sur ce port est réutilisé ; en CI, le serveur est toujours neuf.
- Il faut refaire `npm run build` après chaque modification du code : les tests ne voient pas les changements autrement.
- Les tests ont besoin d'Internet : le serveur Nuxt appelle l'API DummyJSON pendant le rendu. **`page.route()` ne peut intercepter que les requêtes du navigateur**, pas celles du serveur Nuxt : c'est pourquoi la fusion du panier à la connexion est faite côté navigateur (issue #45).
- Les tests ouvrent les pages avec `gotoHydrated()` (`tests/e2e/helpers.ts`) : le HTML du serveur est visible avant que Vue soit hydraté, et agir à ce moment-là (envoyer un formulaire, cliquer) donne un résultat qui dépend de la vitesse de la machine. Sans cette attente, deux tests échouaient au premier lancement.
- En CI, le navigateur est mis en cache et, en cas d'échec, le rapport (`playwright-report/`) est publié en artefact du job.
- Les jobs Playwright et Lighthouse ne sont pas des vérifications obligatoires des branches protégées : ce réglage appartient au propriétaire du dépôt. Une PR dont l'un d'eux échoue ne devrait pas être mergée.
- Ce qui est testé : `tests/e2e/smoke.spec.ts` (pages principales) et `tests/e2e/checkout.spec.ts` (parcours complet invité → connexion → fusion du panier → commande confirmée, au clavier seul, plus les erreurs : identifiants invalides, coordonnées vides, échec de l'envoi avec retour du focus sur « Réessayer »).

## Déploiement

Le site est hébergé sur **Vercel**, relié au dépôt GitHub :

- **Production** : chaque merge dans `main` (donc à chaque release) met à jour https://champashop-psi.vercel.app.
- **Previews** : chaque branche poussée obtient son propre déploiement. Le bot Vercel poste le lien en commentaire de la PR, ce qui permet de tester une fonctionnalité pendant la review. Ces previews sont protégées : il faut être connecté avec un compte Vercel membre du projet.
- **Variables d'environnement** : à définir dans les réglages du projet Vercel (mêmes noms que dans le tableau [Installation](#installation)). `NUXT_PUBLIC_SITE_URL` doit valoir l'URL de production, sinon le sitemap et les balises Open Graph pointent vers `http://localhost:3000`.

## Fonctionnalités

| # | Fonctionnalité | Route / fichier |
| --- | --- | --- |
| F1 | Catalogue paginé (12/page), recherche avec debounce 300 ms, filtres catégorie/prix, tri | `/produits` |
| F2 | Fiche produit : galerie, stock, garantie, livraison, SEO, vraie 404 | `/produits/[id]` |
| F3 | Panier Pinia persisté en cookie, contrôle du stock | `/panier` |
| F4 | Moteur de promotions (fonction pure, 8 scénarios testés) | `app/utils/promotions.ts` |
| F5 | Authentification DummyJSON, page protégée, refresh « single-flight » | `/connexion`, `/compte`, `/commande` |
| F6 | Comparateur : bouton « Comparer » (3 produits maximum, annoncé en `aria-live`), barre « Comparer (n/3) », page partageable, tableau comparatif accessible | `/comparer?ids=…`, `app/utils/compare.ts`, `app/utils/compareTable.ts` |
| F7 | Produits vus récemment (10 maximum, sans doublon), rendus côté serveur, bouton « Effacer l'historique » | accueil, `/produits/[id]`, `app/utils/recentlyViewed.ts` |
| F8 | Avis clients sur la fiche produit : tri (date, note), filtre par note, histogramme des notes en SVG qui sert aussi de filtre, état dans l'URL, e-mail des auteurs jamais envoyé au navigateur | `/produits/[id]`, `app/utils/reviews.ts`, `ReviewList.vue`, `ReviewHistogram.vue` |
| F9a, F9b | Fusion des paniers : à la connexion, le panier du visiteur (cookie) et celui du compte (`GET /carts/user/{id}`) sont fusionnés, quantité plafonnée au stock, message annoncé | `/connexion`, `app/utils/cart.ts` (`mergeCarts`), `app/stores/cart.ts` |
| F9c | Tunnel de commande en 5 étapes (panier, connexion, coordonnées, livraison et paiement, confirmation), étape dans l'URL (`?etape=`), focus sur le titre de chaque étape | `/commande`, `app/utils/checkout.ts` |
| F9d | Coordonnées de livraison validées avec Zod, récapitulatif des erreurs accessible, pré-remplissage depuis le profil | `app/utils/shipping.ts`, `ShippingForm.vue` |
| F9e | Commande : livraison standard (tarif du moteur de promotions), paiement fictif (carte ou virement, aucun numéro demandé), confirmation avec numéro de commande. **`POST /carts/add` est simulé par DummyJSON : rien n'est enregistré** et le panier n'est vidé qu'après la réponse | `/commande` |

## Architecture

```
app/
├── assets/css/main.css      # Design tokens, mode sombre, styles communs
├── components/              # Composants d'affichage (props/emits typés)
│   └── checkout/            # Étapes du tunnel : StepCustomer, StepDelivery, StepConfirmation,
│                            # ShippingForm, StepIndicator, OrderRecap
├── composables/             # useProductsApi (accès API), useDebouncedCallback, useRecentlyViewed
├── layouts/default.vue      # En-tête, navigation, lien d'évitement, barre du comparateur
├── middleware/auth.ts       # Protège /compte et /commande
├── pages/                   # Routage par fichiers
├── plugins/auth.ts          # Charge l'utilisateur pendant le rendu serveur
├── stores/                  # Pinia : cart, auth, compare, recentlyViewed, checkout
├── types/                   # dummyjson.ts (réponses de l'API), shipping.ts (coordonnées)
└── utils/                   # Logique métier pure (testée) : promotions, catalogue, panier
                             # (mergeCarts), reviews, checkout, shipping (Zod), order, compare,
                             # compareTable, recentlyViewed, category, ids…
server/routes/sitemap.xml.ts # Sitemap dynamique
tests/unit/                  # Tests Vitest (fonctions pures)
tests/e2e/                   # Tests Playwright sur le build de production
scripts/lighthouse/run.mjs   # Mesure Lighthouse des 12 pages (npm run lighthouse)
docs/                        # accessibilite.md, lighthouse/ (rapports), ai-usage/ (journaux IA)
.github/workflows/           # ci.yml (qualité + e2e), lighthouse.yml (seuil d'accessibilité)
```

**Principes SOLID appliqués**

- **S** (responsabilité unique) : les calculs sont dans `utils/` (fonctions pures), l'accès réseau dans `useProductsApi`, l'état dans les stores, l'affichage dans les composants.
- **O** (ouvert/fermé) : chaque règle de promotion est une fonction séparée (`computeBeautyDiscount`, `evaluatePromoCode`, `computeShipping`). On ajoute une règle sans réécrire les autres.
- **L** (substitution) : les composants reçoivent des types minimaux (`ProductSummary`, `CartProduct`), donc on peut leur passer n'importe quel objet qui respecte ce contrat, y compris un `Product` complet.
- **I** (ségrégation des interfaces) : `ProductSummary` et `CartProduct` ne contiennent que les champs utiles, au lieu du `Product` complet.
- **D** (inversion des dépendances) : pages et stores dépendent de l'interface `ProductsApi`, pas de `$fetch` ni de l'URL de l'API.

## Choix techniques

### L'URL est la source de vérité (F1)

Tout l'état du catalogue (`page`, `q`, `category`, `sortBy`, `order`, `minPrice`, `maxPrice`) est lu depuis `route.query` par `parseCatalogQuery` et réécrit par `toRouteQuery`. Rechargement, bouton retour et lien partagé donnent donc la même vue, rendue côté serveur. Le formulaire de filtres est un vrai `<form method="get">` : il fonctionne même sans JavaScript. Une page hors limites (`?page=999` alors qu'il n'y a que 3 pages, cas d'un lien obsolète) est redirigée vers la dernière page valide (`clampPage`).

### Une réponse ancienne n'écrase jamais une réponse récente

La clé `useAsyncData` dépend des filtres (`catalog:{"q":"pho"}`, `catalog:{"q":"phone"}`…). Une réponse lente d'une ancienne recherche est rangée sous **son** ancienne clé et ne peut pas remplacer l'affichage courant. De plus, le `signal` fourni par Nuxt annule la requête HTTP devenue inutile. La saisie est « debouncée » de 300 ms (`useDebouncedCallback`).

### Stratégie du filtre prix min/max

DummyJSON ne sait pas filtrer par prix, ni combiner recherche **et** catégorie. Deux cas :

1. **Sans filtre prix** (cas le plus fréquent) : on délègue tout à l'API (`limit=12`, `skip`, `sortBy`, `order`, `select`). Un seul appel qui ne transfère que 12 produits.
2. **Avec filtre prix** (ou recherche + catégorie) : **un seul** appel avec `limit=0` (tous les produits correspondants) et `select=title,price,rating,…` (7 champs au lieu d'une trentaine), puis filtre, tri et pagination dans `utils/catalog.ts`, pendant le rendu serveur.

Justification :

- **Appels** : toujours un seul appel par affichage. Paginer côté API puis filtrer donnerait des pages incomplètes (3 produits au lieu de 12) et un total faux.
- **Performance** : le catalogue compte 194 produits. Mesures sur DummyJSON (réponses compressées en gzip, 07/10/2026) :

  | Appel | Taille |
  | --- | --- |
  | Page normale : 12 produits avec `select` | 0,7 Ko |
  | Filtre prix : 194 produits avec `select` | 7,2 Ko |
  | 194 produits sans `select` (non retenu) | 46,3 Ko |

  Le mode « local » transfère donc environ 10 fois plus qu'une page normale, mais reste très léger grâce à `select` (6 fois moins que sans), et le filtrage de 194 éléments est instantané. Si le catalogue devenait très gros, il faudrait un filtre côté serveur (API ou route Nitro avec cache).
- **Pagination** : elle est calculée après le filtre, donc le nombre de pages et le total sont exacts.

### Comparateur (F6)

- **Sélection** : le cookie `compare` ne contient que des identifiants (30 jours, `sameSite: lax`). Il est lu comme `unknown` puis validé par `parseCompareIds` (doublons, ordre, 3 maximum, valeurs invalides ignorées). `toggleCompare` est pure et renvoie `rejected: true` au 4ᵉ produit : rien n'est ajouté et le message « Comparateur plein » est annoncé (`aria-live`). Le bouton bascule porte `aria-pressed`, et la barre est dans le layout, donc visible pendant toute la navigation.
- **Page `/comparer?ids=3,17,42`** : l'URL est la source de vérité, rendue côté serveur : un lien partagé affiche les mêmes produits chez tout le monde, même sans JavaScript. Une URL invalide (non numérique, doublon, plus de 3 ids, produit inexistant) est normalisée par `navigateTo(…, { replace: true })`, jamais une erreur 500. Si la sélection du cookie diffère de l'URL, on affiche l'URL et on propose « Remplacer ma sélection par celle-ci » : la sélection du visiteur n'est jamais écrasée sans son accord. Les produits sont chargés en parallèle avec `Promise.allSettled` : l'échec d'un produit n'empêche pas l'affichage des autres. « Copier le lien » utilise la Clipboard API, avec un champ texte sélectionnable en repli.
- **Tableau** : un vrai `<table>` avec `<caption>`, `<th scope="col">` pour les produits et `<th scope="row">` pour les caractéristiques. La meilleure valeur (prix le plus bas, note la plus haute, stock le plus élevé) est signalée par un libellé texte, pas seulement par une couleur. L'option « Afficher uniquement les différences » masque les lignes identiques. Sur mobile (≤ 640 px) le conteneur défile horizontalement et la première colonne reste figée. La logique (`buildCompareRows`, `bestIndexes`, `isIdentical`) est pure et testée.
- **Libellé de catégorie** : `categoryLabel` transforme le slug (« home-decoration ») en libellé lisible (« Home Decoration ») dans le fil d'Ariane, le panier et le tableau (correctif de l'issue #29).

### Produits vus récemment (F7)

Le cookie `recently_viewed` (identifiants uniquement, 30 jours, `sameSite: lax`) est lu côté serveur : la liste est donc dans le HTML initial, sans flash ni erreur d'hydratation. L'ajout se fait seulement après le chargement réussi d'une fiche (jamais sur une 404). Le cookie est géré par un store Pinia et non par un simple composable : `useCookie()` appelé séparément depuis la page et depuis le composant d'affichage créerait deux instances qui s'écraseraient en SSR. Un cookie corrompu ou modifié à la main est ignoré et réécrit proprement : la page ne plante jamais.

**Stratégie de chargement** : DummyJSON n'a pas d'appel multi-identifiants. On fait donc au maximum 10 appels légers en parallèle sur `/products/{id}` avec `select` (titre, prix, miniature), regroupés par `Promise.allSettled` : un produit qui échoue disparaît de la liste sans casser les autres.

### Panier en cookie (F3)

Le cookie `champashop_cart` ne contient que `[{ id, qty }]`, soit environ 20 octets par produit, et au maximum 50 lignes : très en dessous de la limite de 4 Ko. Titre, prix, catégorie et stock sont rechargés depuis l'API (`select`). Le contenu du cookie est traité comme `unknown` et validé (`parseCartCookie`).

### Promotions (F4)

`computeCart(lines, promoCode)` est une fonction pure : tous les montants sont en centimes entiers, avec un arrondi commercial calculé en entiers. **En production, ce calcul devrait être refait côté serveur**, car un calcul côté client peut être contourné.

### Authentification (F5)

- `accessToken` et `refreshToken` sont stockés en cookies. Le plugin `auth` appelle `GET /auth/me` pendant le rendu serveur, ce qui évite le « flash » de l'état déconnecté.
- **Refresh single-flight** : `createSingleFlight` fait partager une même promesse à tous les appels simultanés. Si 3 requêtes reçoivent une 401, un seul `POST /auth/refresh` part, puis les 3 sont rejouées. La fonction est créée dans le store, donc une instance par requête côté serveur (pas de mélange entre visiteurs). La logique « 401 → refresh → rejeu » est extraite dans `utils/authFetch.ts` (`authFetchWithRetry`) pour être testée sans Nuxt.
- **Tester** : lancer `NUXT_PUBLIC_AUTH_EXPIRES_IN_MINS=1 npm run dev`, se connecter, attendre 1 minute, puis cliquer sur « Tester 3 requêtes simultanées » dans `/compte` (bouton affiché uniquement en mode développement). Le résultat affiche « 1 appel à /auth/refresh ».
- Le paramètre `?redirect=` n'accepte que des chemins internes (`safeRedirectPath`) pour éviter les redirections ouvertes.

### Avis clients (F8)

- **Tri et filtre dans l'URL, sans appel réseau** : les avis arrivent avec le produit (`product.reviews`). L'état est dans `?avis_tri=note_desc&avis_notes=4,5` (préfixe `avis_` pour ne pas entrer en collision avec un autre paramètre) et la liste affichée est calculée dans le navigateur par `sortReviews` et `filterReviews` (fonctions pures qui renvoient une copie : le tableau d'origine, partagé avec le reste de la page, n'est jamais modifié). Un lien partagé donne donc la même vue.
- **RGPD : l'e-mail est retiré avant le rendu** : `toPublicReview` recopie les seuls champs voulus (note, commentaire, date, nom). Si l'API ajoutait un champ personnel un jour, il ne partirait pas non plus au navigateur. L'adresse n'apparaît ni dans le HTML ni dans `__NUXT_DATA__`.
- **Pourcentages de l'histogramme : méthode du plus fort reste** : arrondir chaque pourcentage séparément ne garantit pas un total de 100 % (trois notes à 1 avis donnent 33 + 33 + 33 = 99 %). On arrondit à l'entier inférieur, puis on distribue les points manquants aux plus grandes parties décimales. Les cinq barres totalisent toujours 100 %.
- **Histogramme en SVG fait main** : pas de bibliothèque de graphiques pour cinq barres. Chaque barre est un bouton (`aria-pressed`) qui active le filtre de la note, et ses valeurs sont écrites en texte (« 19 avis, 37 % »), pas seulement portées par la longueur de la barre.

### Fusion du panier à la connexion (F9a, F9b)

- `mergeCarts` est une fonction pure. Un produit présent des deux côtés garde la **plus grande** des deux quantités, pas la somme : les deux paniers expriment souvent la même intention (commencé connecté, repris en invité) et additionner les doublerait à chaque connexion. Toute quantité est plafonnée au stock.
- Si le stock d'un produit n'a pas pu être chargé (échec réseau), la fusion n'a pas lieu et le panier du visiteur reste tel quel : mieux vaut ne rien fusionner que perdre des articles. Un produit disparu de l'API (404) est ignoré sans bloquer les autres. La connexion réussit toujours, et le résultat est annoncé à l'écran.
- **La fusion se fait dans le navigateur**, juste après la connexion, et non pendant le rendu serveur : un rechargement ne refusionne pas, et Playwright peut simuler le panier du compte avec `page.route()` (qui ne voit que les requêtes du navigateur).

### Tunnel de commande (F9c à F9e)

- **L'étape est dans l'URL** (`/commande?etape=3`), mais on ne peut jamais afficher une étape sans avoir les données qu'elle suppose : `highestAllowedStep` renvoie l'étape la plus avancée permise (panier vide → 1, pas connecté → 2, pas de coordonnées → 3…) et `resolveStep` y ramène toute URL trop optimiste. `?etape=4` après un rechargement renvoie donc à l'étape 3, ce qui est voulu.
- **Données personnelles hors cookie** : adresse et téléphone restent dans le store Pinia `checkout`, en mémoire. Un cookie est envoyé au serveur à chaque requête, ce qu'on ne veut pas pour des coordonnées. Le panier, lui, ne contient que `{ id, qty }`.
- **Zod pour les coordonnées** : `validateShipping` accepte `unknown`, nettoie les espaces, normalise le téléphone français (« +33 6 12… » → `0612…`) et renvoie un seul message en français par champ, jamais d'exception. Le récapitulatif des erreurs liste les champs dans l'ordre du formulaire, pour que l'ordre de lecture et l'ordre de tabulation soient les mêmes.
- **Focus et titres** : à chaque changement d'étape le focus va sur le `<h1>` de l'étape et le titre de la page devient « Étape n sur 5 ». Après une erreur d'envoi, le focus reste sur le bouton « Réessayer », et il va sur le titre de confirmation après un succès.
- **Commande fictive** : le stock est revérifié juste avant l'envoi (`findStockProblems`) et le panier affiché est mis à jour si une quantité dépasse. `POST /carts/add` est simulé par DummyJSON : rien n'est enregistré. Aucun numéro de carte n'est demandé ni envoyé.

### Stratégie de test

- **Vitest** pour la logique : toute la logique métier est dans `app/utils/` en fonctions pures, sans Vue ni Nuxt, donc testée seule (plus de 300 tests). La couverture de `utils/promotions.ts` doit rester d'au moins 90 % (lignes, branches, fonctions), sinon la CI échoue.
- **Playwright** pour le parcours : ce que les tests unitaires ne voient pas (rendu serveur, hydratation, cookies, focus, enchaînement connexion → fusion → commande). Il tourne sur le **build de production**, car c'est ce qui est déployé.
- **Lighthouse** pour l'accessibilité mécanique, **à la main** pour le reste (clavier, lecteur d'écran) : voir la section suivante.

### Référencement

`useSeoMeta` sur chaque page (titre, description, Open Graph avec image sur la fiche produit), `lang="fr"`, sitemap dynamique (`/sitemap.xml`), `robots.txt`, pages privées en `noindex`, vraies 404.

### Accessibilité

Lien d'évitement, focus visible, libellés sur tous les champs, `aria-live` pour les résultats et messages, cibles de 44 px minimum, respect de `prefers-reduced-motion`, mode sombre automatique. Le détail de l'audit est dans la section suivante.

## Accessibilité et rapports Lighthouse

- **[`docs/accessibilite.md`](docs/accessibilite.md)** : l'audit de la semaine 3. Il sépare ce qui est mesuré par script (propriétés des pages, parcours de la touche Tab sur 9 écrans, contrastes), ce qui est testé à la main (parcours clavier, NVDA) et ce qui reste à faire, avec les problèmes trouvés et la correction de chacun (cible du logo trop petite, focus perdu après une erreur d'envoi, contraste de l'anneau de focus).
- **[`docs/lighthouse/`](docs/lighthouse/README.md)** : un rapport `.html` par page et `scores.json`. Les 12 pages mesurées sont à **100** (objectif : 95) : 6 pages publiques (accueil, catalogue, fiche produit, comparateur, panier, connexion) et les 6 écrans du tunnel connecté (étapes 1 à 5, plus la commande confirmée). Les mesures se refont avec `npm run lighthouse` (identifiants du compte de démo dans `LH_USERNAME` et `LH_PASSWORD` pour le tunnel).
- **Lighthouse CI** : le job `Lighthouse accessibilité ≥ 95` remesure les 6 pages publiques sur chaque PR (3 exécutions, médiane) et échoue sous 0,95.
- **Un score ne suffit pas** : Lighthouse ne dit rien de l'ordre de tabulation, de l'endroit où va le focus après une action ni de ce que dit un lecteur d'écran. Le parcours clavier et le test NVDA se font à la main, et `docs/accessibilite.md` indique ce qui a été fait ou non.

## Conventions Git

Nous suivons **GitFlow** :

| Branche | Créée depuis | Mergée dans | Règle |
| --- | --- | --- | --- |
| `main` | — | — | Production. Merge uniquement depuis `release/*` ou `hotfix/*` |
| `develop` | `main` | — | Intégration. Merge uniquement par PR approuvée |
| `feature/<n°>-<desc>` | `develop` | `develop` | Une issue = une branche = une PR |
| `release/vX.Y.Z` | `develop` | `main` + `develop` | Gel des fonctionnalités, tag annoté sur `main` |
| `hotfix/<desc>` | `main` | `main` + `develop` | Correction urgente, incrémente le patch |

- **Commits** : [Conventional Commits](https://www.conventionalcommits.org/fr/) : `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`.
- **Pull Requests** : template rempli, `Closes #<n°>`, CI verte, au moins une review argumentée d'un coéquipier, merge en « Create a merge commit » (`--no-ff`), branche supprimée après merge.
- **Protection** : `main` et `develop` sont protégées sur GitHub : PR obligatoire, 1 approbation, check « Lint, typecheck, tests, build » obligatoire et à jour avec la branche cible, aucun contournement (même pour le propriétaire), pas de force-push ni de suppression.

**Démarrer une fonctionnalité :**

```bash
git checkout develop
git pull
git checkout -b feature/<n°>-<desc>
# ... code, puis vérifications locales :
npm run lint && npm run typecheck && npm run test && npm run build
git status                  # vérifier ce qui a changé
git add <fichiers modifiés> # jamais git add . à l'aveugle
git commit -m "feat: ..."
git push -u origin feature/<n°>-<desc>
# puis ouvrir la PR vers develop sur GitHub et demander une review
```

**Ordre des branches (semaine 1)** : installation des modules → CI/qualité → promotions (F4) → catalogue (F1) → fiche produit (F2) → panier (F3) → authentification (F5) → README → release v0.1.0. Une branche ne démarre que lorsque la précédente est mergée dans `develop` : la fiche produit réutilise des briques du catalogue (`RatingStars`, `utils/stock.ts`, le layout), et le store du panier appelle `computeCart` (F4).

**Ordre des branches (semaine 2)** : sélection du comparateur (F6) → vus récemment (F7) → page `/comparer` → tableau comparatif → release v0.2.0. La page `/comparer` réutilise les fonctions de sélection de la première branche, et le tableau s'ajoute à la page. Le hotfix de l'issue #29 s'est intercalé à la fin, à partir du tag `v0.1.0`.

**Ordre des branches (semaine 3)** : les fonctions pures d'abord (avis F8a, fusion F9a), puis les écrans qui s'appuient dessus (avis F8b et F8c, connexion F9b, tunnel F9c à F9e, où chaque étape reprend la précédente), puis ce qui vérifie l'ensemble (couverture T1, Playwright T2 et T3, audit d'accessibilité A1, Lighthouse L1), enfin le README et la release `release/v1.0.0`. La release se fait en dernier : une fois tout mergé dans `develop`, on crée la branche, on passe la version à 1.0.0, on écrit le CHANGELOG, la PR vers `main` est relue, puis on pose le tag `v1.0.0` et on publie la GitHub Release.

**Hotfix et versions**

| Version | Contenu |
| --- | --- |
| `v0.1.0` | Semaine 1 : catalogue, fiche produit, panier, promotions, authentification |
| `v0.1.1` | Hotfix #29 (libellé de catégorie) dans le fil d'Ariane et le panier. Le tag pointe sur le commit fait avant la review : il contient encore un reformatage Prettier sans effet sur l'affichage (mais avec 2 avertissements ESLint) et n'a pas la correction du tableau du comparateur, qui n'existe pas en v0.1.0 |
| `v0.2.0` | Semaine 2 : comparateur (F6) et produits vus récemment (F7) |
| `v0.2.1` | Version complète du correctif #29 (fil d'Ariane, panier et tableau du comparateur), lien du site corrigé |
| `v1.0.0` | Semaine 3 : avis clients (F8), tunnel de commande et fusion des paniers (F9), tests Playwright, audit d'accessibilité et rapports Lighthouse. Publiée depuis `release/v1.0.0` |

Le hotfix part du tag `v0.1.0` (et non de `develop`) pour que le travail en cours n'arrive pas en production. Un tag publié n'est jamais déplacé : quand il manquait une partie du correctif, nous avons publié une nouvelle version.

## Répartition des rôles

| Membre | Domaine | Issues (semaine 1) | Issues (semaine 2) | Issues (semaine 3) |
| --- | --- | --- | --- | --- |
| Rahman | Socle technique et sécurité : installation, qualité et CI, déploiement, authentification (F5), tests de bout en bout, accessibilité | Modules, CI/qualité, F5 | Vus récemment (F7), hotfix #29, release v0.2.1 | #47 tunnel (F9c), #49 Playwright en CI, #51 livraison, paiement et confirmation (F9e), #52 parcours e2e, #53 audit d'accessibilité, #55 README final |
| Théo | Parcours produit : catalogue (F1), fiche produit et référencement (F2), avis, documentation | F1, F2, README | Page `/comparer` et tableau comparatif (F6) | #42 fonctions pures des avis (F8a), #44 section d'avis (F8b), #46 histogramme (F8c), #50 coordonnées avec Zod (F9d) |
| Adam | Achat : moteur de promotions (F4), panier (F3), fusion des paniers, qualité, releases | F4, F3, release v0.1.0 | Sélection du comparateur (F6), release v0.2.0 | #43 fusion des paniers (F9a), #45 panier du compte (F9b), #48 seuils de couverture (T1), #54 rapports Lighthouse (L1), #56 release v1.0.0 |

Chaque PR est relue par un autre membre de l'équipe.

## Usage de l'IA

Chaque membre tient son journal dans `docs/ai-usage/<prenom>.md`.
