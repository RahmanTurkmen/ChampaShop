# Accessibilité de ChampaShop

Compte rendu de l'audit de la semaine 3 (issue #53). Ce document sépare ce qui a été **mesuré par un script**, ce qui a été **testé à la main** et ce qui **reste à faire**. Les cases non cochées ne sont pas des oublis cachés : elles sont à réaliser avant la release.

## Méthode

| Contrôle | Outil | État |
|---|---|---|
| `lang`, titre unique, `<h1>` unique, hiérarchie des titres, `alt`, `<main>`, lien d'évitement, taille des cibles, contraste | Script Playwright (hors dépôt) sur le build de production, pages `/`, `/produits`, `/produits/1`, `/panier`, `/comparer`, `/connexion`, en thème clair **et** sombre | Fait |
| Tunnel de commande : focus sur le `<h1>` de chaque étape, remplissage au clavier seul, récapitulatif d'erreurs avec focus, message d'erreur de connexion | Test e2e `tests/e2e/checkout.spec.ts` (CI), sélecteurs `getByRole` / `getByLabel` uniquement | Fait pour le **parcours réussi**, les erreurs de formulaire et l'**échec de l'envoi** de la commande (focus sur « Réessayer », voir problème n°2 ; test ajouté dans le commit `19fa1ea`) |
| Parcours clavier de toutes les pages : ordre de tabulation, pas de piège, focus visible (existence du style et contraste) | Script Playwright qui envoie de **vraies touches** Tab dans Chromium (Windows 11, Chromium 1255) sur le build de production, 9 écrans, panier et comparateur remplis | Fait (voir tableau) |
| Parcours clavier de tout le site avec de vraies touches, dans Chrome, thème sombre, build de production de `develop` (22/12) : ordre, pièges, annonces `aria-live`, tunnel complet | **Assistant IA** qui pilote Chrome (pas une personne à la main) | **Fait**, voir « Parcours clavier dans Chrome » |
| Parcours clavier **par une personne**, à la main : est-ce que l'ordre est naturel, le focus bien visible à l'œil sur chaque fond ? | Navigateur + clavier, souris ignorée | **À faire** |
| Lecteur d'écran : étapes, erreurs, fusion du panier, graphique d'avis, « Comparateur plein » (22/12) | NVDA 2026.3.3, Chrome, Windows 11, build de production de `release/v1.0.0`. NVDA **sans voix**, journal en mode debug lu par un **assistant IA** qui pilotait Chrome : ce que NVDA dirait, pas ce qu'une personne entend | **Fait**, puis refait avec la voix par Adam (26/12), voir « Test NVDA » |
| Écoute de NVDA **par une personne**, avec la voix, sur les 5 points | NVDA avec la voix, au clavier (Adam, 26/12) | **Fait** : les 5 points sont OK |
| Raccourcis de NVDA propres au mode navigation (touche H, listes de liens et de titres) | NVDA avec la voix | **À faire** : non testés |

**Ce qui est fait par script et ce qui est fait à la main.** Le parcours de Tab ci-dessous a été fait par script avec de vraies touches clavier : il prouve qu'aucune page ne piège le clavier et que chaque élément a un style de focus ; il ne remplace pas le test humain au clavier, qui reste **à faire à la main** par l'équipe (voir « À faire avant la release »). Le test NVDA du 22/12 a été fait par un assistant IA qui lisait le journal de NVDA, sans que personne n'écoute ; Adam l'a ensuite refait lui-même avec la voix (26/12).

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

## Parcours clavier (script, touches Tab réelles)

Pages ouvertes avec un panier de 3 articles et 2 produits dans le comparateur, utilisateur connecté. Aucune page ne piège le clavier (la séquence se termine au pied de page), aucun élément focusable invisible, aucun `tabindex` positif, et le lien d'évitement est le premier arrêt partout.

| Page | Éléments atteints | Ordre | Piège | Style de focus |
|---|---|---|---|---|
| Accueil | 13 | Logique : en-tête, contenu, offres, barre du comparateur, pied de page | Non | Oui (voir problème n°3) |
| Catalogue (pages 1 et 2) | 45 et 47 | Recherche, filtres, tri, puis carte après carte (lien du produit puis « Comparer ») | Non | Oui |
| Fiche produit | 21 | Fil d'Ariane, « Ajouter au panier », comparer, histogramme (un bouton par note), tri des avis | Non | Oui |
| Panier | 22 | Chaque ligne (retirer, quantité, ajouter, supprimer), « Vider », code promo | Non | Oui |
| Comparateur | 10 | Logique | Non | Oui |
| Connexion | 10 | Logique (connecté : « Se déconnecter ») | Non | Oui |
| Tunnel étape 1 | 22 | Panier puis « Continuer » | Non | Oui |
| Tunnel étape 3 | 16 | Champs dans l'ordre visuel, puis « Retour », « Continuer » | Non | Oui |

Le script signale des « retours en arrière » dans le catalogue : ce sont des faux positifs (passage à la ligne suivante de la grille).

## Parcours clavier dans Chrome (assistant IA, 22/12)

Ce parcours a été fait par un **assistant IA qui pilote Chrome avec de vraies touches**, pas par une personne à la main. Contexte : build de production de `develop`, thème sombre, 22/12. **NVDA n'a pas été testé.**

OK partout :
- lien d'évitement en premier, ordre de tabulation logique, aucun piège clavier ;
- annonces `aria-live` : ajout au panier, « Comparateur plein », retrait du comparateur, filtre d'avis ;
- histogramme des avis entièrement utilisable au clavier ;
- tunnel complet : focus sur le titre « Étape n sur 5 » à chaque étape, récapitulatif d'erreurs focalisé avec des liens vers les champs, `aria-invalid`, choix du paiement aux flèches, focus sur « Commande n° … confirmée ».

Défauts trouvés : n°4, n°5 et n°6 du tableau ci-dessous. Remarques mineures, **non corrigées** :
- « + » et « − » du panier ne sont pas annoncés ;
- les messages du comparateur restent affichés d'une page à l'autre ;
- à la confirmation, « votre commande est enregistrée » contredit l'encadré « rien n'est réellement enregistré ».

## Test NVDA (assistant IA, 22/12)

**Méthode, honnêtement.** NVDA 2026.3.3 sous Windows 11 avec Chrome, sur le build de production de `release/v1.0.0`. NVDA tournait **sans voix**, avec le journal en mode debug. Un **assistant IA a piloté Chrome et lu dans le journal ce que NVDA aurait dit**. **Personne n'a écouté.** Les raccourcis propres à NVDA (mode navigation, touche H, listes de liens et de titres) n'ont **pas** été testés. **Mise à jour du 26/12 :** Adam a refait lui-même les 5 points avec la voix de NVDA, tout est OK. Les raccourcis du mode navigation restent non testés. Seule la connexion du test de fusion du panier a été faite à la main.

| Point | Ce que NVDA a annoncé (journal) | Résultat |
|---|---|---|
| Tunnel de commande | « Étape n sur 5 » et le titre à chaque étape ; boutons radio du paiement « 1 sur 2 » | OK |
| Erreurs de formulaire | « 1 champ est à corriger » ; le lien du récapitulatif mène au champ, annoncé « entrée invalide » avec son message | OK |
| Fusion du panier | « 12 articles de votre compte ont été ajoutés à votre panier. » | OK |
| Histogramme des avis | « 5 étoiles : 1 avis, 34 %, bouton bascule, non enfoncé », puis « 1 avis affiché sur 3. » | OK |
| Comparateur plein | « Comparateur plein : retirez un produit pour en ajouter un autre » | OK |

Remarques mineures, **non corrigées** (à traiter dans une version suivante) :
- il manque un espace dans le texte masqué : « Comparer« Essence… » et « 5 étoiles:1 avis » sont lus collés ;
- retirer le filtre d'avis n'annonce que « non enfoncé », sans dire que la liste a changé ;
- la consigne de l'histogramme dit « Cliquez sur une note », alors qu'elle s'utilise aussi au clavier.

## Problèmes trouvés → corrections

| # | Problème | Correction |
|---|---|---|
| 1 | Le lien du logo « ChampaShop » faisait 144 × **34 px** : sous la cible de 44 px demandée par le sujet, sur toutes les pages | `min-height: 44px` et `inline-flex` sur `.logo` (`app/layouts/default.vue`). Mesure après correction : plus aucune cible de moins de 44 px sur les 6 pages, en clair et en sombre |
| 2 | Étape 5 : après une erreur d'envoi de la commande, le focus tombait sur `<body>` (le bouton « Confirmer » disparaissait, puis « Réessayer » passait en `disabled`) : l'utilisateur au clavier devait repartir du haut de la page. Trouvé par Théo au clavier en relisant la PR #73 | Un seul bouton qui reste dans la page (« Confirmer », « Envoi en cours… », « Réessayer ») avec `aria-disabled` au lieu de `disabled`, garde contre le double envoi dans `submitOrder()`. Corrigé dans la PR #73 (commit `bc31fb8`) ; vérifié sur le build : focus conservé après chaque échec, un seul envoi avec trois Entrée |
| 3 | **Contraste du focus insuffisant en thème clair** : l'anneau ambre `#f59e0b` ne faisait que 2,05 à 2,15:1 sur les fonds `#f8fafc` / `#ffffff` / `#f1f5f9`, sous les 3:1 demandés pour un indicateur de focus (WCAG 1.4.11). Invisible pour un script qui vérifie seulement qu'un style existe : trouvé en calculant le contraste de l'anneau | `--focus-ring` passe à `#b45309` (4,6 à 5:1 sur ces fonds) en thème clair ; le thème sombre garde `#f59e0b` (6,8 à 8,8:1). `app/assets/css/main.css`, vérifié dans les deux thèmes avec le style calculé de l'élément focalisé |
| 4 | Catalogue : le focus des cartes était invisible, `overflow: hidden` coupait l'anneau dessiné à l'extérieur du lien. Trouvé au parcours clavier dans Chrome (22/12) | L'anneau est dessiné sur la carte entière avec `.product:has(.product__link:focus-visible)` (`ProductCard.vue`). Corrigé dans la PR #81 |
| 5 | Panier et étape 1 du tunnel : « Supprimer », « − » à 1 et « Vider le panier » faisaient disparaître le bouton activé et le focus tombait sur `<body>`. Trouvé au même parcours | `focusAfterRemoval` (fonction pure, testée) et `useCartRemovalFocus` : le focus va sur le lien de la ligne suivante, ou sur le titre si le panier est vide, seulement s'il a été perdu. Corrigé dans les PR #81 puis #82 (l'index du focus est calculé sur les lignes affichées, `displayLines`) |
| 6 | Pagination du catalogue : après « Suivant », le focus reste sur le bouton et le changement de page n'est pas annoncé | La zone `role="status"` annonce « n produits, page x sur N » (`catalogStatus`), et le focus revient sur le titre seulement s'il est perdu. Corrigé dans la PR #83 |

Honnêteté : six défauts réels trouvés en tout, tous corrigés (PR #81, #82 et #83). Le n°1 et le n°3 l'ont été par des mesures, le n°2 à la main par un relecteur, les n°4 à n°6 par le parcours clavier de l'assistant IA, ce qui montre ce que le script ne voit pas. Les formulaires, les étapes du tunnel et le lien d'évitement avaient déjà été corrigés pendant les revues des PR #65, #67, #68 et #71 (`role="group"`, `aria-current="step"`, focus sur le titre). Le parcours à la main et NVDA, une fois faits, trouveront probablement davantage : le tableau sera à compléter.

**Note sur un défaut de test** (hors tableau, qui ne liste que des défauts du site) : en écrivant le test e2e des coordonnées vides, `getByLabel(/^Nom/)` visait encore « Nom d'utilisateur » de la page de connexion, car l'URL change avant que la page du tunnel soit affichée. Corrigé en attendant le titre de l'étape (`tests/e2e/checkout.spec.ts`). À retenir : un changement d'URL ne signifie pas que la page est prête.

## Limites connues

- **Focus visible jugé par un humain** : le contraste est calculé (anneau de 3 px contre le fond de page), mais personne n'a encore regardé l'anneau à l'œil sur chaque composant (boutons teal, cartes).
- **Étoiles de notation** : l'étoile pleine (≈ 3,1:1) et surtout l'étoile vide (≈ 1,5:1 en clair, ≈ 1,7:1 en sombre) sont peu contrastées. Elles sont masquées aux technologies d'assistance (`aria-hidden`) et la note est répétée en texte (« 4,2/5 » et « Note : 4,2 sur 5 »), donc l'information n'est pas perdue ; mais un utilisateur malvoyant ne distingue pas bien les étoiles vides. Pas corrigé : à décider avec l'équipe (changer la couleur de `.rating__empty`).
- **Stock** : la quantité maximale vient de la page chargée ; elle est revérifiée au moment de commander (voir la PR #73), pas pendant la saisie.
- Aucun test automatique de contraste n'est lancé en CI.

## À faire avant la release

- [ ] Parcours clavier **à la main par une personne** : accueil, catalogue (recherche, filtres, pagination), fiche produit (galerie, avis, histogramme), panier, comparateur, tunnel complet ; noter ordre de tabulation et focus visible, nom et date
- [x] Test NVDA par journal (22/12) : annonce des étapes du tunnel, erreurs de formulaire, message de fusion du panier, graphique d'avis, « Comparateur plein » : résultats ci-dessus. **Personne n'a écouté NVDA**
- [x] Écoute de NVDA **par une personne** avec la voix (Adam, 26/12) : tunnel, erreurs de formulaire, fusion du panier, histogramme des avis, comparateur plein, tout OK
- [ ] Raccourcis du mode navigation de NVDA (touche H, listes de liens et de titres) : **non testés**, personne ne les a essayés
- [x] Parcours clavier dans Chrome avec de vraies touches, mené par un assistant IA (22/12) : résultats ci-dessus. **Ce n'est pas le parcours à la main de la case précédente**
- [ ] Compléter le tableau des problèmes avec ce que l'écoute de NVDA et le parcours à la main trouveront (n°4 à n°6 ajoutés ; les six défauts trouvés sont corrigés par les PR #81, #82 et #83, toutes mergées)
- [ ] Matériel et logiciels utilisés : parcours IA dans Chrome (version non relevée), build de production de `develop`, thème sombre, 22/12. NVDA 2026.3.3, Chrome (version non relevée), Windows 11, build de production de `release/v1.0.0`, 22/12. Reste à renseigner : le matériel de l'écoute par une personne
