# Changelog

Toutes les évolutions notables de ChampaShop. Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versions en [SemVer](https://semver.org/lang/fr/).

## [1.0.0] - Semaine 3

### Ajouté

- F8 Avis produits sur la fiche : tri (date, note) et filtre par notes multiples synchronisés dans l'URL sans nouvel appel réseau, histogramme de répartition en SVG fait main, cliquable au clavier (`aria-pressed`), nombre d'avis affichés annoncé. Fonctions pures dans `utils/reviews.ts`. RGPD : aucune adresse e-mail d'auteur dans le HTML ni dans `__NUXT_DATA__` (#42, #44, #46).
- F9 Fusion du panier à la connexion : le panier du compte (`GET /carts/user/{id}`) est fusionné avec celui du visiteur (plus grande quantité, plafonnée au stock), le résultat est annoncé et un échec garde le panier du visiteur (#43, #45).
- F9 Tunnel de commande `/commande` en 5 étapes (panier, connexion, coordonnées, livraison et paiement, confirmation) : focus et titre « Étape n sur 5 » à chaque étape, `aria-current="step"`, formulaire validé avec Zod et récapitulatif d'erreurs focalisé, paiement fictif, commande simulée par `POST /carts/add` (#47, #50, #51).
- Tests : seuils de couverture ≥ 90 % (lignes, branches, fonctions) sur `utils/promotions.ts`, tests de non-régression des promotions, Playwright exécuté en CI sur le build de production avec le parcours « invité → connexion → fusion → commande » (#48, #49, #52).
- Accessibilité : audit et compte rendu dans `docs/accessibilite.md`, rapports Lighthouse (12 pages, accessibilité à 100) dans `docs/lighthouse/`, Lighthouse CI avec un seuil de 95 (#53, #54).
- README final : installation, architecture, choix techniques, rôles et liens (#55).

### Corrigé

- Accessibilité : cible du logo portée à 44 px, contraste de l'anneau de focus en thème clair, focus visible sur les cartes du catalogue, focus conservé à la suppression d'une ligne du panier, changement de page du catalogue annoncé (#53).
- Tests e2e : attente de l'hydratation de la page avant d'agir, pour supprimer des échecs aléatoires.

## [0.2.1] - Correctif

### Corrigé

- La catégorie s'affiche avec son libellé lisible (« Home Decoration ») et non plus avec son slug technique (« home-decoration ») dans le fil d'Ariane de la fiche produit, les lignes du panier et le tableau du comparateur (#29). Cette version regroupe tout le correctif : le tag `v0.1.1` ne contient pas la correction du tableau du comparateur, qui n'existe pas en v0.1.0.

## [0.2.0] - Semaine 2

### Ajouté

- F6 Comparateur : bouton bascule « Comparer » (aria-pressed) sur les cartes et la fiche produit, 3 produits maximum avec message annoncé au 4e, sélection persistée dans le cookie `compare` (SSR), barre « Comparer (n/3) » visible pendant la navigation.
- F6 Page `/comparer?ids=…` : l'URL est la source de vérité (rendu serveur), proposition « Remplacer ma sélection par celle-ci », URL invalide normalisée sans erreur, chargement parallèle tolérant aux échecs, bouton « Copier le lien » avec solution de repli.
- F6 Tableau comparatif accessible (caption, en-têtes scope col/row) : meilleures valeurs signalées par un libellé texte, option « Afficher uniquement les différences », première colonne figée sur mobile.
- F7 Produits vus récemment : cookie `recently_viewed` (10 produits, 30 jours, SSR sans flash), affichés sur l'accueil et la fiche produit, bouton « Effacer l'historique », cookie corrompu toléré.

## [0.1.1] - Correctif

### Corrigé

- Le fil d'Ariane de la fiche produit et les lignes du panier affichaient le slug technique de la catégorie (« home-decoration ») au lieu du libellé lisible (« Home Decoration ») utilisé par le filtre du catalogue. Ajout de `categoryLabel` dans `utils/category.ts`, avec un test de non-régression (#29). Le tableau du comparateur (introduit en 0.2.0) utilise le même libellé.

## [0.1.0] - Semaine 1

### Ajouté

- Mise en place : Nuxt 4, TypeScript strict, Pinia, ESLint (`no-explicit-any` en erreur), Prettier, Vitest, CI GitHub Actions (lint, typecheck, tests avec couverture, build), template de PR.
- F1 Catalogue `/produits` : 12 produits par page, recherche avec debounce de 300 ms, filtres catégorie et prix min/max, tri par prix, note ou titre. Tout l'état est dans l'URL et rendu côté serveur. Squelettes de chargement, état vide, erreur avec « Réessayer ».
- F2 Fiche produit `/produits/[id]` : galerie, marque, note, stock (« Plus que X en stock », « Rupture de stock »), garantie, livraison, avis, SEO Open Graph, vraie 404.
- F3 Panier `/panier` : store Pinia persisté en cookie (moins de 4 Ko), contrôle du stock, code promo, détail des remises.
- F4 Moteur de promotions `computeCart` : remise beauté, code TROYES10, plafond de 25 %, livraison. 8 scénarios testés, couverture ≥ 90 % imposée en CI.
- F5 Authentification DummyJSON : `/connexion`, `/compte` protégée par middleware, utilisateur chargé côté serveur, rafraîchissement du token en single-flight, déconnexion.
- Référencement : `useSeoMeta`, sitemap dynamique, robots.txt.
