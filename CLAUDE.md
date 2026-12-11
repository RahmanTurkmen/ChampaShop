# ChampaShop : consignes pour l'assistant IA

Ce fichier est lu par l'assistant IA de chaque membre du groupe (Rahman, Théo, Adam). Il résume les règles du projet. En cas de doute, suivre le sujet et demander à l'utilisateur.

## Avant CHAQUE pull request : détecter les conflits (obligatoire)

Trois personnes travaillent en parallèle sur les mêmes fichiers (tout ce qui touche les avis, le panier, le tunnel de commande, `useProductsApi`, les stores, le layout). **Quand l'utilisateur a fini une tâche et avant d'ouvrir ou de mettre à jour une PR, l'assistant fait ce contrôle sans qu'on le lui demande, puis rend un rapport.** Il ne corrige rien tant que l'utilisateur ne le demande pas.

### 1. Détecter (lecture seule, rien n'est modifié)

```bash
git fetch origin
# a) Conflit avec la base (develop) : un code retour ≠ 0 ou des lignes « CONFLICT » = conflit
git merge-tree --write-tree HEAD origin/develop
# b) PR ouvertes avec auteur, branche et fichiers (à lire dans le JSON ; commande valable aussi sous PowerShell)
gh pr list --state open --json number,title,author,headRefName,files
# c) Pour chaque PR qui partage au moins un fichier avec la branche courante : vrai conflit de lignes ou simple fichier commun ?
git merge-tree --write-tree HEAD origin/<branche-de-la-PR>
```

Les branches qui n'ont pas encore de PR (issues en cours) se repèrent avec `git branch -r` : regarder aussi `git diff --name-only origin/develop...origin/<branche>`.

### 2. Rapporter à l'utilisateur (toujours, même s'il n'y a rien)

Un court rapport en français :

- **Aucun conflit** : le dire en une phrase (« Aucun conflit avec `develop` ni avec les PR ouvertes »).
- **Conflit** : pour chacun, donner
  1. **avec quoi** : `develop`, ou la PR `#n°` de **qui** (login GitHub, ex. `adamchmiti`), et sa branche ;
  2. **où** : fichiers, et si possible les lignes ou fonctions en jeu ;
  3. **de quel type** : conflit réel de lignes (Git ne peut pas fusionner), ou chevauchement sans conflit Git mais risque fonctionnel (même fonction modifiée, type ou signature changé, même composant) ;
  4. **comment le régler** : la proposition de résolution (garder quoi de chaque côté) et **l'ordre de merge conseillé** (laquelle des deux PR passe en premier) ;
  5. s'il faut **prévenir la personne** concernée (message prêt à envoyer).

Puis demander : « Veux-tu que je règle ? »

### 3. Régler (seulement sur demande de l'utilisateur)

- Sur **sa propre branche** uniquement : `git merge origin/develop` (ou `git merge origin/<autre-branche>` si l'autre PR doit passer avant), résoudre en **gardant la logique des deux côtés**, jamais en supprimant le code d'un collègue sans le signaler.
- **Ne jamais pousser sur la branche d'un collègue** ni modifier sa PR : lui expliquer ce qu'il doit changer.
- Après résolution : `npm run lint`, `npm run typecheck`, `npm run test:coverage`, `npm run build`, puis pousser et relancer le contrôle ci-dessus.
- Mentionner dans la description de la PR les fichiers partagés modifiés (ex. : « touche `useProductsApi.ts` »).

## Workflow Git

- GitFlow : `main` et `develop` protégées, aucun commit direct. Une issue = une branche `feature/<n°>-description` créée depuis `develop` à jour = une PR vers `develop` avec `Closes #<n°>`.
- PR : 1 approbation, check « Lint, typecheck, tests, build » vert (ne jamais le renommer), branche à jour avec la base. Merge en « Create a merge commit », jamais Squash ni Rebase. **C'est l'auteur de la PR qui merge, après l'approbation et la CI verte** (jamais le relecteur à sa place).
- Commits : Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`), petits et ciblés. Vérifier `git status` puis `git show --stat` avant de pousser.
- Ne jamais lancer `prettier --write` ni un reformatage sur des fichiers non écrits par soi (retours de la semaine 2).
- Un tag publié n'est jamais déplacé. Le tag se pose après le merge et l'approbation.
- **Aucune mention d'IA ni ligne `Co-Authored-By` dans les commits, les descriptions de PR, les commentaires de review et les notes de release** (l'outil les ajoute par défaut : les retirer avant de valider ou de publier). Seul le journal `docs/ai-usage/<prenom>.md` documente l'usage de l'IA.
- Ne pas cliquer sur « Request » à côté de Copilot dans les reviewers.

## Code

- Nuxt 4, Vue 3, TypeScript strict, Pinia, Vitest. Aucun `any` (utiliser `unknown` et le narrowing). `defineProps<…>()` et `defineEmits<…>()` typés, types de retour explicites des stores et composables.
- Logique métier dans `app/utils/` en fonctions pures, testées. Couverture de `utils/promotions.ts` ≥ 90 % (lignes, branches, fonctions).
- Les appels à l'API passent par `useProductsApi`. Types DummyJSON dans `app/types/dummyjson.ts`.
- Accessibilité : labels associés, focus visible, navigation clavier, `prefers-reduced-motion`. Ne cocher « testé au clavier » que si c'est vrai.
- RGPD : jamais d'adresse e-mail d'auteur d'avis dans le HTML ni dans `__NUXT_DATA__`.
- Avant de pousser : `npm run lint`, `npm run typecheck`, `npm run test:coverage`, `npm run build`.

## Journal IA

Chaque membre complète `docs/ai-usage/<prenom>.md` (date, outil, demande, gardé / modifié / rejeté et pourquoi). C'est ce fichier, et non un `AI_USAGE.md`. Chacun doit savoir expliquer son code à l'oral.

## Semaine 3 (milestone « Semaine 3 »)

Issues #42 à #56. La release s'appelle `v1.0.0` (le sujet impose ce numéro : branche `release/v1.0.0`, tag `v1.0.0`).
