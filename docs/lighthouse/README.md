# Rapports Lighthouse : accessibilité

Mesures de l'issue #54. Objectif : un score d'accessibilité d'au moins **95** sur chaque page demandée.

> **Le score ne remplace pas le test clavier.** Lighthouse vérifie automatiquement une partie des règles : noms accessibles, contrastes, attributs ARIA valides, `lang`, ordre des titres, `alt` des images… Il ne vérifie ni l'ordre de tabulation, ni l'endroit où va le focus après une action, ni le sens de ce que lit un lecteur d'écran. Ces points sont testés à la main : voir [`docs/accessibilite.md`](../accessibilite.md).

## Conditions de mesure

|             |                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------- |
| Date        | 16/12/2026                                                                                                          |
| Outil       | Lighthouse 13.8.0 (API Node, « user flow » piloté par puppeteer-core)                                               |
| Navigateur  | Chrome 158 sans interface (headless)                                                                                |
| Appareil    | **Mobile** (émulation par défaut de Lighthouse)                                                                     |
| Mode        | **Navigation** (chargement complet de la page) ; mode **snapshot** pour les étapes 4 et 5 du tunnel (voir plus bas) |
| Site mesuré | build de production local (`npm run build` puis `node .output/server/index.mjs`)                                    |
| Catégorie   | accessibilité seulement                                                                                             |

Les valeurs exactes de chaque mesure (date, version, navigateur, score, audits en échec) sont dans [`scores.json`](scores.json), écrit par le script.

## Scores

| #   | Page                                  | URL                             | Mode       | Score   | Rapport                                                                        |
| --- | ------------------------------------- | ------------------------------- | ---------- | ------- | ------------------------------------------------------------------------------ |
| 1   | Accueil                               | `/`                             | navigation | **100** | [01-accueil.html](01-accueil.html)                                             |
| 2   | Catalogue                             | `/produits`                     | navigation | **100** | [02-catalogue.html](02-catalogue.html)                                         |
| 3   | Fiche produit (avis et histogramme)   | `/produits/1`                   | navigation | **100** | [03-fiche-produit.html](03-fiche-produit.html)                                 |
| 4   | Comparateur (3 produits)              | `/comparer?ids=1,2,3`           | navigation | **100** | [04-comparateur.html](04-comparateur.html)                                     |
| 5   | Panier (invité, 2 lignes)             | `/panier`                       | navigation | **100** | [05-panier.html](05-panier.html)                                               |
| 6   | Tunnel : connexion (invité)           | `/connexion?redirect=/commande` | navigation | **100** | [06-connexion.html](06-connexion.html)                                         |
| 7   | Tunnel 1 : panier                     | `/commande?etape=1`             | navigation | **100** | [07-commande-1-panier.html](07-commande-1-panier.html)                         |
| 8   | Tunnel 2 : connexion                  | `/commande?etape=2`             | navigation | **100** | [08-commande-2-connexion.html](08-commande-2-connexion.html)                   |
| 9   | Tunnel 3 : coordonnées                | `/commande?etape=3`             | navigation | **100** | [09-commande-3-coordonnees.html](09-commande-3-coordonnees.html)               |
| 10  | Tunnel 4 : livraison et paiement      | atteint depuis l'étape 3        | snapshot   | **100** | [10-commande-4-livraison-paiement.html](10-commande-4-livraison-paiement.html) |
| 11  | Tunnel 5 : confirmation (avant envoi) | atteint depuis l'étape 4        | snapshot   | **100** | [11-commande-5-confirmation.html](11-commande-5-confirmation.html)             |
| 12  | Tunnel 5 : commande confirmée         | après « Confirmer la commande » | snapshot   | **100** | [12-commande-confirmee.html](12-commande-confirmee.html)                       |

Code mesuré : la branche de la PR #78 au 16/12/2026. La seule modification de `develop` arrivée ensuite (#79) change la couleur de l'anneau de focus, ce que Lighthouse ne mesure pas : les scores restent valables. Le job Lighthouse CI remesure les pages publiques à chaque PR.

Pour ouvrir un rapport : télécharger le fichier `.html` et l'ouvrir dans un navigateur (GitHub affiche le code source, pas la page).

## Méthode pour les pages du tunnel

Le tunnel `/commande` demande un panier et une session. Le script [`scripts/lighthouse/run.mjs`](../../scripts/lighthouse/run.mjs) enchaîne toutes les mesures dans un seul « user flow » Lighthouse, dans le même navigateur :

1. **Panier déjà rempli** : avant la première mesure, le script pose le cookie `champashop_cart` (2 lignes : produits 1 et 6), au même format que le store. Toutes les navigations gardent les cookies (`disableStorageReset`).
2. **Pages publiques**, en mode navigation, dont `/connexion?redirect=/commande` : c'est l'écran qu'un invité voit à l'étape « connexion » du tunnel.
3. **Connexion** : le script remplit le formulaire de `/connexion` comme un visiteur (compte de démo DummyJSON passé par les variables `LH_USERNAME` et `LH_PASSWORD`, jamais écrit dans le dépôt). La fusion du panier se fait comme en vrai, puis le site revient sur `/commande`.
4. **Étapes 1 à 3**, en mode navigation : ces étapes sont accessibles directement par l'URL une fois connecté avec un panier.
5. **Étapes 4 et 5**, en mode **snapshot** : les coordonnées et le choix de livraison sont gardés en mémoire (store Pinia), pas dans l'URL. Recharger `/commande?etape=4` renvoie donc à l'étape 3, ce qui est voulu. Le script remplit l'étape 3 avec des coordonnées françaises valides (le profil de démo, avec son adresse américaine et son téléphone en +81, est refusé par la validation) puis la valide. Les valeurs sont écrites directement dans les champs, suivies de l'événement `input` qu'écoute `v-model`, et relues avant l'envoi : en émulation mobile, les frappes clavier simulées n'étaient pas toutes prises en compte sur cette page (défaut de l'outil de mesure, pas du site), mesure l'état de la page à l'étape 4, choisit la livraison, valide, puis mesure la confirmation avant et après l'envoi de la commande (`POST /carts/add`, simulé par DummyJSON : rien n'est enregistré). Le mode snapshot lance les mêmes audits d'accessibilité sur la page telle qu'elle est affichée.

### Refaire les mesures

```bash
npm run build
node .output/server/index.mjs           # dans un premier terminal
LH_USERNAME=… LH_PASSWORD=… npm run lighthouse   # dans un second
```

Sans `LH_USERNAME` et `LH_PASSWORD`, seules les pages 1 à 6 sont mesurées. Les entrées du tunnel déjà présentes dans `scores.json` (et leurs rapports) sont alors gardées telles quelles, chacune avec sa date de mesure. Le script réécrit les rapports, `scores.json`, et sort en erreur si une page est sous 95. Chrome est cherché à son emplacement habituel ; sinon, indiquer son chemin dans `CHROME_PATH`.

## Lighthouse CI (bonus)

Le workflow [`.github/workflows/lighthouse.yml`](../../.github/workflows/lighthouse.yml) tourne sur chaque PR et chaque push vers `develop` et `main`. Il construit le site, le lance, puis exécute `@lhci/cli autorun` avec [`lighthouserc.json`](../../lighthouserc.json) :

- les 6 pages publiques ci-dessus. **Ce ne sont pas exactement les mêmes pages que les rapports du dossier** : la CI ne pose pas de cookie, donc `/panier` y est mesuré vide (et la barre du comparateur absente), alors que le script local les mesure avec un panier de 2 lignes. Le tunnel connecté n'est pas mesuré en CI (pas de compte) ;
- même version de Lighthouse qu'en local : `@lhci/cli` 0.17.0 embarque Lighthouse **13.8.0**, comme le script. Il faut garder les deux alignés quand on met l'un à jour ;
- **3 exécutions par page**, assertion `categories:accessibility` ≥ 0,95 sur l'exécution **médiane** (`aggregationMethod: median-run`), pour qu'une mesure isolée ne fasse pas échouer la CI au hasard ;
- les rapports sont joints au run GitHub (artefact `lighthouse`, 14 jours).

**Preuve que le seuil bloque** : sur un build volontairement dégradé (attribut `lang` retiré et `alt` retiré des images des cartes produit), `lhci autorun` sort en erreur :

```text
1 result(s) for http://localhost:3000/produits :
  ×  categories.accessibility failure for minScore assertion
        expected: >=0.95
           found: 0.92
Assertion failed. Exiting with status code 1.
```

Avec `lang` seul retiré, le score reste à 0,96 et la CI passe : Lighthouse pèse chaque audit, un seul défaut léger ne suffit pas toujours à passer sous le seuil.
