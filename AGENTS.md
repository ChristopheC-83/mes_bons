# Mes Bons

## Produit

Mes Bons est un portefeuille mobile privé, partagé par deux personnes.
Les bons d’achat Giftéo sont importés automatiquement depuis les e-mails
de livraison. Chaque PDF correspond à un bon. En caisse, l’utilisateur
ouvre la carte pour présenter son code-barres d’origine.

## Conventions techniques

- Utiliser Next.js App Router, TypeScript, Tailwind et Prisma avec PostgreSQL sur Neon.
- Commandes usuelles : `npm run dev`, `npm run dev:phone`, `npm run lint`,
  `npm test`, `npm run build`, `npm run prisma:generate` et `npm run db:migrate`.
- Garder l’import des PDF indépendant de leur mode de réception afin de
  réutiliser le même traitement depuis un fichier local ou un e-mail.
- Stocker les montants en centimes entiers et les numéros de bons comme chaînes.
- Garantir en base l’unicité du numéro de bon par enseigne et par portefeuille.
  Un réimport doit préserver le solde et l’historique existants.
- Traiter les numéros de bons et les PIN comme des chaînes afin de conserver
  leurs éventuels zéros initiaux.

## Règles métier

- Distinguer la valeur faciale, le prix payé et le solde disponible.
- Pour un ancien bon importé sans solde connu, afficher « Solde à vérifier ».
- Un bon à 0 € quitte le portefeuille actif et reste dans l’historique.
  Une erreur de saisie ou un solde accidentel doit pouvoir être corrigé.
- Utiliser le solde de l’enseigne lorsqu’une consultation automatisée fiable
  est disponible. Conserver la saisie manuelle pour les autres cas.
- Préserver le dernier solde connu si une actualisation échoue.

## Données privées

- Garder l’accès aux bons limité aux membres du portefeuille.
- Ne jamais versionner de vrais bons, de PIN ni de secrets de connexion.
- Garder les numéros complets, les PIN et les codes-barres hors des logs.
- Fournir un `.env.example` avec des valeurs fictives.
- Utiliser exclusivement des données fictives dans les fichiers de test versionnés.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
