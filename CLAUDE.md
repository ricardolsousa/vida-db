# Vida

Personal mobile-first app (finance, tasks, notes, home, cars, pets, health, documents). Next.js 15 (App Router, TS, Tailwind CSS v4 + shadcn/ui) + Supabase (Postgres, Auth, Storage) + Vercel. Online only.

## Language
- **English** is the official language: code (names, comments), docs, skills, branches, commits and pull requests.
- UI: English by default, with a European Portuguese (pt-PT) translation, via next-intl. Every user-facing string lives in `web/messages/en.json` **and** `web/messages/pt-PT.json` (never hard-coded); `npm run messages` checks both have the same keys and runs before `dev` and `build`. See `vida-base` → Translations.
- Applied migrations keep their original Portuguese comments (rule 2); new migrations are in English.

## Structure
- `supabase/migrations/` schema (source of truth) · `supabase/tests/run.sh` tests migrations + RLS
- `web/` Next.js app · `.claude/skills/` skills per module
- `web/src/types/` shared types (database names derived from the generated `lib/database.types.ts`, `ActionState`, per-domain shapes); see `vida-base` → Types
- `README.md` setup guide (new machine, commands and what they do, common problems): keep it up to date when steps or commands change

## Skills: load the one that matches the task
- Any task → `vida-base` first (cross-cutting rules)
- Screens, components, styles, shadcn/ui → `vida-components`
- Money, accounts, budgets, debts → `vida-finance`
- Tasks, shopping, habits, notes, vault → `vida-tasks-notes`
- Home, cars, pets, health, documents, trips → `vida-life`
- Today screen, alerts, search, push, cron, invites → `vida-today-alerts`

## Commands
`supabase …` runs from the repository root (with `--linked` for the remote project); `npm …` runs inside `web/`.
```bash
cd web && npm run dev            # development (component catalogue at /dev/ui)
cd web && npm run tokens         # regenerate tokens.css from design/tokens.json
cd web && npm run messages       # check en.json and pt-PT.json have the same keys and placeholders
cd web && npx shadcn@latest add <component>
cd web && npx tsc --noEmit && npm run build
supabase migration list --linked # compare local and remote migrations
supabase db push --linked        # apply migrations
supabase gen types typescript --linked > web/src/lib/database.types.ts
supabase db reset                # local (Docker): migrations + seed.sql (demo@vida.pt)
supabase/tests/run.sh            # needs a local Postgres (PGHOST/PGPORT/PGUSER)
```

## Git
- Branch names: `feat/...`, `fix/...`, `chore/...`, `docs/...` (e.g. `feat/accounts-screen`).
- Small commits, one topic each, in Conventional Commits format `type(scope): description`; the project must compile at every commit.
- Never work directly on `master`: branch → pull request → review → merge.
- Every pull request runs CI (`.github/workflows/ci.yml`: translations, `tsc`, build, migrations + RLS tests; see README → Continuous integration). Only merge when it is green.

## Rules that are never broken
1. Data belongs to a household (`household_id`); RLS on every table, no exceptions.
2. The schema only changes through a new migration (never edit applied ones), with a test in `rls_test.sql`.
3. Service role only in cron routes; never in the browser or with a `NEXT_PUBLIC_` prefix.
4. `auth.getUser()` on the server, never `getSession()`.
5. Money in `numeric(14,2)`, expenses negative; transfers only via `create_transfer`.
6. Vault encrypted on the client; the server never sees plain text. Health data never in logs.
7. UI: reuse components from `src/components`, colours by token name (never hex), one primary button per screen.
8. Before finishing: `tsc`, `build`, screen checked at 375px.
