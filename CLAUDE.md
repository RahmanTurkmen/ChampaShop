# ChampaShop : consignes pour l'assistant IA

Ce fichier est lu par l'assistant IA de chaque membre du groupe (Rahman, Théo, Adam). Il résume les règles du projet. En cas de doute, suivre le sujet et demander à l'utilisateur.

## Avant CHAQUE pull request : vérifier les conflits (obligatoire)

Trois personnes travaillent en parallèle sur les mêmes fichiers (layout, fiche produit, panier, `useProductsApi`, stores). Avant d'ouvrir ou de mettre à jour une PR :

1. `git fetch origin`
2. **Conflit avec la base** : `git merge --no-commit --no-ff origin/develop`, puis `git merge --abort`. S'il y a des conflits, **le dire à l'utilisateur** (fichiers concernés) puis les régler : `git merge origin/develop` dans la branche, résolution en gardant la logique des deux côtés, puis relancer `npm run lint`, `npm run typecheck`, `npm run test:coverage`, `npm run build`.
3. **Conflit avec les autres PR ouvertes** : `gh pr list --state open`, puis pour chacune `gh pr diff <n°> --name-only`. Si une autre PR modifie les mêmes fichiers, **prévenir l'utilisateur** (numéro de la PR, fichiers, risque) avant de continuer, et proposer l'ordre de merge le plus sûr.
4. Ne jamais résoudre un conflit en supprimant le code de quelqu'un d'autre sans le signaler.
5. Mentionner dans la description de la PR les fichiers partagés modifiés (ex. : « touche `useProductsApi.ts` »).

## Workflow Git

- GitFlow : `main` et `develop` protégées, aucun commit direct. Une issue = une branche `feature/<n°>-description` créée depuis `develop` à jour = une PR vers `develop` avec `Closes #<n°>`.
- PR : 1 approbation, check « Lint, typecheck, tests, build » vert (ne jamais le renommer), branche à jour avec la base. Merge en « Create a merge commit », jamais Squash ni Rebase.
- Commits : Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`), petits et ciblés. Vérifier `git status` puis `git show --stat` avant de pousser.
- Ne jamais lancer `prettier --write` ni un reformatage sur des fichiers non écrits par soi (retours de la semaine 2).
- Un tag publié n'est jamais déplacé. Le tag se pose après le merge et l'approbation.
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

Issues #42 à #56, release `v1.0.0` (le sujet impose ce numéro). La PR de refonte de l'interface (#59, issue #57) touche le layout, l'accueil, le catalogue, la fiche produit, le panier, le comparateur, la connexion et le compte : vérifier qu'elle est mergée (ou savoir où elle en est) avant de modifier ces fichiers.
