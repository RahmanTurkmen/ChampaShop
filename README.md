# ChampaShop

Vitrine en ligne de la boutique fictive **ChampaShop**, construite avec Nuxt 4, Vue 3 (`<script setup>`), TypeScript strict, Pinia et Vitest. Les données viennent de l'API [DummyJSON](https://dummyjson.com).

- **Site en ligne** : https://champashop-psi.vercel.app (branche `main`, mise à jour à chaque release)
- **Version actuelle** : v0.2.1 (semaine 2)

## Sommaire

1. [Installation](#installation)
2. [Scripts](#scripts)
3. [Déploiement](#déploiement)
4. [Fonctionnalités](#fonctionnalités)
5. [Architecture](#architecture)
6. [Choix techniques](#choix-techniques)
7. [Conventions Git](#conventions-git)
8. [Répartition des rôles](#répartition-des-rôles)
9. [Usage de l'IA](#usage-de-lia)

## Installation

Prérequis : **Node.js ≥ 22.22** (Node 24 LTS recommandé) et npm.

```bash
git clone https://github.com/RahmanTurkmen/ChampaShop.git
cd ChampaShop
npm install
npm run dev        # http://localhost:3000
```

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
| `npm run test:coverage` | Tests + couverture de `app/utils/` (échec si `utils/promotions.ts` passe sous 90 % en lignes, branches ou fonctions) |

La CI GitHub Actions (`.github/workflows/ci.yml`) lance sur chaque Pull Request deux jobs : `Lint, typecheck, tests, build` (`install → lint → typecheck → test:coverage → build`, vérification obligatoire des branches protégées) et `Tests de bout en bout (Playwright)` (voir ci-dessous).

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
- Le job `e2e` n'est pas encore une vérification obligatoire des branches protégées : cette décision est prise en fin de semaine 3, après le test du parcours complet (T3).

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
| F5 | Authentification DummyJSON, page protégée, refresh « single-flight » | `/connexion`, `/compte` |
| F6 | Comparateur : bouton « Comparer » (3 produits maximum, annoncé en `aria-live`), barre « Comparer (n/3) », page partageable, tableau comparatif accessible | `/comparer?ids=…`, `app/utils/compare.ts`, `app/utils/compareTable.ts` |
| F7 | Produits vus récemment (10 maximum, sans doublon), rendus côté serveur, bouton « Effacer l'historique » | accueil, `/produits/[id]`, `app/utils/recentlyViewed.ts` |
| F9e | Commande : livraison standard (tarif du moteur de promotions), paiement fictif (carte ou virement, aucun numéro demandé), confirmation avec numéro de commande. **`POST /carts/add` est simulé par DummyJSON : rien n'est enregistré** et le panier n'est vidé qu'après la réponse | `/commande` |

## Architecture

```
app/
├── assets/css/main.css      # Design tokens, mode sombre, styles communs
├── components/              # Composants d'affichage (props/emits typés)
├── composables/             # useProductsApi (accès API), useDebouncedCallback, useRecentlyViewed
├── layouts/default.vue      # En-tête, navigation, lien d'évitement, barre du comparateur
├── middleware/auth.ts       # Protège /compte
├── pages/                   # Routage par fichiers
├── plugins/auth.ts          # Charge l'utilisateur pendant le rendu serveur
├── stores/                  # Pinia : cart, auth, compare, recentlyViewed
├── types/dummyjson.ts       # Types des réponses DummyJSON
└── utils/                   # Logique métier pure (testée) : promotions, catalogue, panier,
                             # compare, compareTable, recentlyViewed, category, ids…
server/routes/sitemap.xml.ts # Sitemap dynamique
tests/unit/                  # Tests Vitest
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

### Référencement

`useSeoMeta` sur chaque page (titre, description, Open Graph avec image sur la fiche produit), `lang="fr"`, sitemap dynamique (`/sitemap.xml`), `robots.txt`, pages privées en `noindex`, vraies 404.

### Accessibilité

Lien d'évitement, focus visible, libellés sur tous les champs, `aria-live` pour les résultats et messages, cibles de 44 px minimum, respect de `prefers-reduced-motion`, mode sombre automatique.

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

**Hotfix et versions**

| Version | Contenu |
| --- | --- |
| `v0.1.0` | Semaine 1 : catalogue, fiche produit, panier, promotions, authentification |
| `v0.1.1` | Hotfix #29 (libellé de catégorie) dans le fil d'Ariane et le panier. Le tag pointe sur le commit fait avant la review : il contient encore un reformatage Prettier sans effet sur l'affichage (mais avec 2 avertissements ESLint) et n'a pas la correction du tableau du comparateur, qui n'existe pas en v0.1.0 |
| `v0.2.0` | Semaine 2 : comparateur (F6) et produits vus récemment (F7) |
| `v0.2.1` | Version complète du correctif #29 (fil d'Ariane, panier et tableau du comparateur), lien du site corrigé |

Le hotfix part du tag `v0.1.0` (et non de `develop`) pour que le travail en cours n'arrive pas en production. Un tag publié n'est jamais déplacé : quand il manquait une partie du correctif, nous avons publié une nouvelle version.

## Répartition des rôles

| Membre | Domaine | Issues (semaine 1) | Issues (semaine 2) |
| --- | --- | --- | --- |
| Rahman | Socle technique et sécurité : installation, qualité et CI, déploiement, authentification (F5), historique | Modules, CI/qualité, F5 | Vus récemment (F7), hotfix #29, release v0.2.1 |
| Théo | Parcours produit : catalogue (F1), fiche produit et référencement (F2), documentation, comparaison | F1, F2, README | Page `/comparer` et tableau comparatif (F6) |
| Adam | Achat : moteur de promotions (F4), panier (F3), sélection du comparateur, releases | F4, F3, release v0.1.0 | Sélection du comparateur (F6), release v0.2.0 |

Chaque PR est relue par un autre membre de l'équipe.

## Usage de l'IA

Chaque membre tient son journal dans `docs/ai-usage/<prenom>.md`.
