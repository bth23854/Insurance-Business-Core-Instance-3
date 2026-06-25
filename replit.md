# InsuranceCore Cameroun

Plateforme multi-tenant d'assurance professionnelle pour le Cameroun — 6 profils utilisateurs, tableaux de bord dédiés, forums, chat communautaire, blog, podcasts, newsletters, promotions et notifications temps réel.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000 / 8080 in dev)
- `pnpm --filter @workspace/insurance-core run dev` — run the frontend (port 24685)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (port 8080, prefix `/api`)
- DB: PostgreSQL + Drizzle ORM (16 tables)
- Auth: JWT (SESSION_SECRET) + bcryptjs, middleware in `artifacts/api-server/src/middlewares/auth.ts`
- Validation: Zod (`zod/v4`), `drizzle-zod`
- Frontend: React 19 + Vite + TanStack Query + Wouter + framer-motion + shadcn/ui
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/` — 16 Drizzle ORM table definitions (users, brokers, companies, formations, podcasts, blog_posts, forums, chat, promotions, notifications, etc.)
- `artifacts/api-server/src/routes/` — 17 Express route files
- `artifacts/insurance-core/src/pages/` — 20 frontend pages
- `artifacts/insurance-core/src/pages/dashboard/` — 6 role-specific dashboards (admin, client, compagnie, ecole, bloggueur, journaliste)
- `artifacts/insurance-core/src/components/layout.tsx` — main nav with ÉDUCATION dropdown group
- `lib/api-client-react/src/generated/` — Orval-generated React Query hooks
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contract)

## Architecture decisions

- JWT-based stateless auth — tokens stored in `localStorage` key `insurancecore_token`, 7-day expiry
- Admin cannot read private chats — enforced at route level in `chat.ts` (no admin override on DMs)
- 6 profile types: `client`, `bloggueur`, `journaliste`, `ecole`, `compagnie`, `professionnel` — each has a dedicated dashboard at `/tableau-de-bord`
- Forum moderation is decentralized — forum creators moderate their own topics
- ÉDUCATION nav group (Blog + Podcast + Forum + Newsletter) in both desktop dropdown and mobile accordion

## Product

- **Accueil** : Portail de recherche d'assurances, courtiers agréés MINFI, promotions et stats secteur
- **6 Dashboards** : Vues dédiées par profil avec onglet Historique et modales de confirmation de suppression
- **ÉDUCATION** : Blog, Podcasts (lecteur audio intégré), Forums modérés, Newsletters
- **Chat** : Salons communautaires avec polling temps réel + timestamps
- **Inscriptions** : Sélecteur de profil avec téléversement de justificatifs (CNI, Carte de presse, Accréditation)
- **Notifications** : Polling 15s avec badge de compteur non-lus

## User preferences

- Langue : Français (fr-CM)
- Couleurs : Bleu marine profond (#0E3A6E primaire) + orange accent (#F5A623)
- Ne pas casser les fonctionnalités préexistantes lors des améliorations

## Demo Accounts (password: demo1234)

| Email | Profil |
|---|---|
| admin@insurancecore.cm | Administrateur |
| client@demo.cm | Client |
| bloggueur@demo.cm | Bloggueur |
| journaliste@demo.cm | Journaliste |
| ecole@demo.cm | École |
| compagnie@demo.cm | Compagnie |
| professionnel@demo.cm | Professionnel |

## Gotchas

- Toujours relancer le workflow `api-server` après `pnpm --filter @workspace/db run push`
- Le frontend lit `import.meta.env.BASE_URL` pour préfixer les routes (ne pas hardcoder `/`)
- `bcryptjs` v3 est utilisé (API synchrone compatible avec le bundler ESM)
- Éviter d'utiliser `console.log` dans le code serveur — utiliser `req.log` ou `logger`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
