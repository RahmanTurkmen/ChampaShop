# Accessibilité de ChampaShop

Compte rendu de l'audit de la semaine 3 (issue #53). Ce document sépare ce qui a été **mesuré par un script**, ce qui a été **testé à la main** et ce qui **reste à faire**. Les cases non cochées ne sont pas des oublis cachés : elles sont à réaliser avant la release.

## Méthode

| Contrôle | Outil | État |
|---|---|---|
| `lang`, titre unique, `<h1>` unique, hiérarchie des titres, `alt`, `<main>`, lien d'évitement, taille des cibles, contraste | Script Playwright (hors dépôt) sur le build de production, pages `/`, `/produits`, `/produits/1`, `/panier`, `/comparer`, `/connexion`, en thème clair **et** sombre | Fait |
| Tunnel de commande : focus sur le `<h1>` de chaque étape, remplissage au clavier seul, récapitulatif d'erreurs avec focus, message d'erreur de connexion | Test e2e `tests/e2e/checkout.spec.ts` (CI), sélecteurs `getByRole` / `getByLabel` uniquement | Fait pour le **parcours réussi** et les erreurs de formulaire ; l'**échec de l'envoi** de la commande n'est pas encore couvert par le test e2e (voir problème n°2) |
| Parcours clavier à la main de toutes les pages (ordre de tabulation, pas de piège, focus visible) | Navigateur + clavier | **À faire** |
| Lecteur d'écran (NVDA ou VoiceOver) : étapes, erreurs, fusion du panier, graphique d'avis, « Comparateur plein » | NVDA sous Windows | **À faire** |

**Le parcours clavier et le test NVDA se font à la main, par l'équipe, jamais par un script.** Un humain parcourt chaque page au clavier seul (souris débranchée ou ignorée) et écoute NVDA ; les résultats sont reportés dans les tableaux ci-dessous au fur et à mesure, avec le nom de la personne et la date. Tant qu'une ligne est vide, ce test n'est pas fait.

Ce que le script ne peut pas dire : si l'ordre de tabulation est **logique**, si les annonces sont **compréhensibles**, si le focus visible se voit sur tous les fonds. Un score Lighthouse de 100 ne le prouve pas non plus : l'outil vérifie des règles mécaniques (un `alt` existe) et non leur pertinence (le texte est-il utile ?) ni le parcours réel d'un utilisateur au clavier.

## Résultats mesurés

| Point | Résultat |
|---|---|
| `lang="fr"` | Présent sur toutes les pages |
| Titres de page | Uniques (« Accueil », « Catalogue », nom du produit, « Panier », « Comparer des produits », « Connexion » + « · ChampaShop ») ; le tunnel ajoute « Étape n sur 5 » |
| Titres | Un seul `<h1>` par page, aucun saut de niveau |
| Images | Aucune `<img>` sans attribut `alt` |
| Lien d'évitement | Premier élément focusable de toutes les pages testées, visible au focus, amène sur `#contenu` |
| `prefers-reduced-motion` | La seule animation du site (squelette de chargement) est désactivée |
| Contraste du texte | Conforme (4,5:1) en clair et en sombre, sauf les étoiles ci-dessous |

## Problèmes trouvés → corrections

| # | Problème | Correction |
|---|---|---|
| 1 | Le lien du logo « ChampaShop » faisait 144 × **34 px** : sous la cible de 44 px demandée par le sujet, sur toutes les pages | `min-height: 44px` et `inline-flex` sur `.logo` (`app/layouts/default.vue`). Mesure après correction : plus aucune cible de moins de 44 px sur les 6 pages, en clair et en sombre |
| 2 | Étape 5 : après une erreur d'envoi de la commande, le focus tombait sur `<body>` (le bouton « Confirmer » disparaissait, puis « Réessayer » passait en `disabled`) : l'utilisateur au clavier devait repartir du haut de la page. Trouvé par Théo au clavier en relisant la PR #73 | Un seul bouton qui reste dans la page (« Confirmer », « Envoi en cours… », « Réessayer ») avec `aria-disabled` au lieu de `disabled`, garde contre le double envoi dans `submitOrder()`. Corrigé dans la PR #73 (commit `bc31fb8`) ; vérifié sur le build : focus conservé après chaque échec, un seul envoi avec trois Entrée |

Honnêteté : l'audit automatique n'a trouvé qu'**un seul** défaut réel de l'application (n°1) ; le n°2 a été trouvé à la main par un relecteur, ce qui montre ce que le script ne voit pas. Les formulaires, les étapes du tunnel et le lien d'évitement avaient déjà été corrigés pendant les revues des PR #65, #67, #68 et #71 (`role="group"`, `aria-current="step"`, focus sur le titre). Le parcours à la main et NVDA, une fois faits, trouveront probablement davantage : le tableau sera à compléter.

**Note sur un défaut de test** (hors tableau, qui ne liste que des défauts du site) : en écrivant le test e2e des coordonnées vides, `getByLabel(/^Nom/)` visait encore « Nom d'utilisateur » de la page de connexion, car l'URL change avant que la page du tunnel soit affichée. Corrigé en attendant le titre de l'étape (`tests/e2e/checkout.spec.ts`). À retenir : un changement d'URL ne signifie pas que la page est prête.

## Parcours clavier à la main

À remplir pendant le test : Tab / Maj+Tab / Entrée / Espace / flèches seulement. « Ordre » = l'ordre de tabulation suit l'ordre visuel ; « Piège » = on peut toujours quitter chaque élément ; « Focus visible » = anneau bien visible sur chaque élément.

| Page | Ordre | Piège | Focus visible | Testé par / date | Remarques |
|---|---|---|---|---|---|
| Accueil | | | | | |
| Catalogue (recherche, filtres, pagination) | | | | | |
| Fiche produit (galerie, avis, histogramme) | | | | | |
| Panier | | | | | |
| Comparateur | | | | | |
| Tunnel de commande (étapes 1 à 5, succès et échec d'envoi) | | | | | |

## Test NVDA à la main

Matériel et logiciels : _à renseigner (navigateur, version de NVDA, Windows)_.

| Ce qui doit être annoncé | Annoncé correctement ? | Testé par / date | Remarques |
|---|---|---|---|
| Étapes du tunnel (« Étape n sur 5 », étape en cours) | | | |
| Erreurs du formulaire de coordonnées | | | |
| Message de fusion du panier | | | |
| Graphique d'avis | | | |
| Message « Comparateur plein » | | | |

## Limites connues

- **Étoiles de notation** : l'étoile pleine (≈ 3,1:1) et surtout l'étoile vide (≈ 1,5:1 en clair, ≈ 1,7:1 en sombre) sont peu contrastées. Elles sont masquées aux technologies d'assistance (`aria-hidden`) et la note est répétée en texte (« 4,2/5 » et « Note : 4,2 sur 5 »), donc l'information n'est pas perdue ; mais un utilisateur malvoyant ne distingue pas bien les étoiles vides. Pas corrigé : à décider avec l'équipe (changer la couleur de `.rating__empty`).
- **Stock** : la quantité maximale vient de la page chargée ; elle est revérifiée au moment de commander (voir la PR #73), pas pendant la saisie.
- Aucun test automatique de contraste n'est lancé en CI.
- Le test e2e ne couvre pas l'échec de l'envoi au clavier (focus sur « Réessayer ») : à ajouter dans la PR #74.

## À faire avant la release

- [ ] Parcours clavier à la main : accueil, catalogue (recherche, filtres, pagination), fiche produit (galerie, avis, histogramme), panier, comparateur, tunnel complet ; noter ordre de tabulation et focus visible
- [ ] Test NVDA : annonce des étapes du tunnel, erreurs de formulaire, message de fusion du panier, graphique d'avis, « Comparateur plein »
- [ ] Compléter le tableau des problèmes avec ce qui est trouvé, avec la PR ou le commit de chaque correction
- [ ] Matériel et logiciels utilisés (navigateur, version de NVDA) : à renseigner ici une fois les tests faits
