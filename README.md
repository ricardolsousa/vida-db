# Vida

Personal mobile-first app (finance, tasks, notes, home, cars, pets, health, documents).
Next.js 15 + Supabase (Postgres, Auth, Storage) + Vercel. UI in English, with a European Portuguese translation.

This file is the guide for anyone working on the project: what to install, how to get it running on a new machine,
and which commands to use day to day, with what each one does.

| Folder | Contents |
|---|---|
| `supabase/migrations/` | Database schema (source of truth). See `supabase/README.md`. |
| `supabase/seed.sql` | Demo data (user `demo@vida.pt`). Development only. |
| `supabase/tests/` | Migration and RLS tests. |
| `.github/workflows/` | CI pipeline (see section 5). |
| `web/` | Next.js app. See `web/README.md`. UI texts in `web/messages/` (English and pt-PT). |
| `.claude/skills/` | Rules and conventions per module (used by Claude, useful for people too). |
| `CLAUDE.md` | Summary of the rules that are never broken. |

> **Golden rule:** `supabase …` commands run **from the repository root** (where the `supabase/` folder is).
> `npm …` commands run **inside `web/`**.

---

## Conventions

- **English** is the official language of the project: code, comments, docs, branches, commits and pull requests.
  The UI is in English by default and translated into European Portuguese (pt-PT).
- Branch names: `feat/...` (feature), `fix/...` (bug fix), `chore/...` (maintenance), `docs/...` (documentation). E.g. `feat/accounts-screen`.
- Commits in [Conventional Commits](https://www.conventionalcommits.org) format: `feat(finance): add accounts screen`. One topic per commit; the project compiles at every commit.
- Nothing goes straight to `master`: branch → pull request → review → merge.

## 1. What to install

| Tool | What it's for | How to install (macOS) |
|---|---|---|
| Node.js 20+ and npm | Running the Next.js app | `brew install node` |
| Supabase CLI | Linking to the project, applying migrations, generating types | `brew install supabase/tap/supabase` |
| Git | Code | comes with the Xcode Command Line Tools |
| GitHub CLI *(optional)* | Pull requests from the terminal | `brew install gh` |
| Docker Desktop *(optional)* | Full Supabase on your machine (`supabase start`) | docker.com |
| PostgreSQL 16+ *(optional)* | Running `supabase/tests/run.sh` and `psql` | `brew install postgresql@17` (or `brew install libpq` for the client only) |

Access you need:
- **Supabase**: membership of the organisation that owns the `life-planner` project (EU region), its **project ref** (the id in the dashboard URL `supabase.com/dashboard/project/<project-ref>`, or Project Settings → General → Project ID) and the database password (Project Settings → Database; it can be reset there).
- **GitHub**: `ricardolsousa/vida-db`.
- **Vercel**: access to the project, for deploys and environment variables.

---

## 2. First time on a new machine

Do this once, in this order.

```bash
# 1. Code
git clone https://github.com/ricardolsousa/vida-db.git
cd vida-db

# 2. App dependencies
cd web && npm install && cd ..

# 3. App environment variables
cp web/.env.example web/.env.local
#    Fill in with the values from Supabase → Project Settings → API:
#    NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
#    SUPABASE_SERVICE_ROLE_KEY is only needed to test the cron (never use it in the browser).

# 4. Supabase CLI session (opens the browser)
supabase login

# 5. Link this folder to the remote project (from the root!)
supabase link --project-ref <project-ref>
#    Asks for the database password. Creates supabase/.temp/ (ignored by git).

# 6. Check everything is fine
supabase migration list --linked     # local and remote migrations should match
cd web && npm run dev                # opens http://localhost:3000
```

What each step solves:
- **`npm install`**: installs Next.js, the Supabase client, Tailwind, etc. `node_modules` is machine-specific; never copy it between machines.
- **`.env.local`**: tells the app which Supabase project to use. It doesn't go into git (it holds keys).
- **`supabase login`**: stores a token for your Supabase account on this machine. Without it, `--linked` commands fail.
- **`supabase link`**: associates the folder with the remote project. It is stored in `supabase/.temp/`, so it has to be done on every machine.

---

## 3. Day to day (app)

Inside `web/`:

| Command | What it's for |
|---|---|
| `npm run dev` | Development server at `localhost:3000`. Component catalogue at `/dev/ui`. |
| `npx tsc --noEmit` | Type-checks the TypeScript. Must pass before anything is considered done. |
| `npm run build` | Production build (the same one Vercel runs). Must pass before anything is considered done. |
| `npm run tokens` | Regenerates `src/app/tokens.css` from `design/tokens.json`. Runs automatically before `dev` and `build`; never edit `tokens.css` by hand. |
| `npm run messages` | Checks that `messages/en.json` and `messages/pt-PT.json` have the same keys and placeholders. Runs automatically before `dev` and `build`. |
| `npx shadcn@latest add <component>` | Adds a shadcn/ui component to `src/components/ui`. Review the generated file (see the `vida-components` skill). |

Check screens at 375px wide (DevTools → device mode), in both languages, before finishing. Every user-facing text goes in both `messages/` files.

---

## 4. Database

Everything from the **root** of the repository.

### Changing the schema

The schema only changes through a **new migration**. Never edit migrations that have already been applied.

```bash
supabase migration new change_name         # creates supabase/migrations/<timestamp>_change_name.sql
# write the SQL; a new table = RLS + policies + an index on household_id
# add cases to supabase/tests/rls_test.sql
supabase/tests/run.sh                      # tests on a clean DB (see below)
supabase migration list --linked           # see what still needs applying on the remote
supabase db push --linked                  # applies the missing migrations on the remote project
supabase gen types typescript --linked > web/src/lib/database.types.ts
cd web && npx tsc --noEmit                 # did the new types break anything?
```

| Command | What it's for |
|---|---|
| `supabase migration new <name>` | Creates an empty migration file with the right timestamp. |
| `supabase migration list --linked` | Compares local migrations with the ones applied on the remote. Use before `db push` and `gen types`. |
| `supabase db push --linked` | Applies the migrations the remote doesn't have yet. **Affects real data.** |
| `supabase gen types typescript --linked > web/src/lib/database.types.ts` | Generates TypeScript types from the remote schema. Run after every `db push`. Optional: `npx oxfmt web/src/lib/database.types.ts` to format it. |
| `supabase/tests/run.sh` | Creates the `vida_test` DB on a local Postgres, applies a Supabase stub, the migrations and the RLS tests. Needs `psql` and `PGHOST`/`PGPORT`/`PGUSER` (e.g. `PGHOST=localhost PGUSER=$USER supabase/tests/run.sh`). |

### Demo data on the remote project

To try the app with realistic data (user `demo@vida.pt`, password `vida-demo-2026`), run the seed from the root:

```bash
psql "$(cat supabase/.temp/pooler-url)" -v ON_ERROR_STOP=1 -f supabase/seed.sql
```

It asks for the database password. The seed is idempotent (running it twice does nothing the second time).
To remove it: Supabase → Authentication → Users → delete `demo@vida.pt` (its household and data go with it).
To refresh it (e.g. after the seed changes), delete the user as above and run the command again.

### Local Supabase with demo data (optional, needs Docker)

Useful for experimenting without touching the real project.

```bash
supabase init        # first time only: creates supabase/config.toml (doesn't exist yet: see "To do")
supabase start       # starts Postgres, Auth, Storage and Studio in Docker
supabase db reset    # clean local DB: applies the migrations and runs supabase/seed.sql
supabase status      # shows the local API URL and anon key
```

To point the app at the local Supabase, put the `API URL` and `anon key` shown by `supabase status` in `web/.env.local`.
Sign in with **demo@vida.pt** / **vida-demo-2026**. `supabase stop` to shut it down.

> Never run `seed.sql` in production (it creates a user with a known password).
> So don't use `supabase db push --include-seed` on a production project.

---

## 5. Continuous integration (GitHub Actions)

Every pull request to `master` and every push to `master` runs the **CI** workflow (`.github/workflows/ci.yml`).
Its result shows on the pull request as ✓ or ✗. Only merge when it is green.

### When it runs

| Event | Runs? | Why |
|---|---|---|
| Pull request to `master` (opened, and every push to its branch) | Yes, all jobs | Checks the change before it is merged. |
| Push to `master` (e.g. a merge) | Yes, all jobs | Checks the result after merging. |
| Push to a branch without a pull request | No | Avoids running everything twice; it runs once the PR is opened. |
| Manual ("Run workflow" in the Actions tab) | Yes, all jobs | To re-run without a new commit. |

All jobs run every time, even for docs-only changes: they are quick and free for public repositories.
If a new commit is pushed while a run for the same pull request is still going, the old run is cancelled.
The workflow only has read access to the repository and uses no secrets.

### Jobs and steps

The two jobs run in parallel on `ubuntu-latest`.

**`web` · Web (translations, types, build)**, in `web/`, with Node 22:

| Step | What it does | Fails when |
|---|---|---|
| Checkout + set up Node | Gets the code and Node 22, with the npm cache. | — |
| `npm ci` | Installs exactly what `package-lock.json` says. | `package.json` and `package-lock.json` disagree. |
| `npm run messages` | Compares `messages/en.json` and `messages/pt-PT.json`. | A key or `{placeholder}` exists in one language and not the other. |
| `npx tsc --noEmit` | Type-checks the whole app, including translation keys and Supabase types. | Any TypeScript error. |
| `npm run build` | Regenerates `tokens.css` and runs the production build (with Next.js lint). Uses placeholder Supabase values: the build doesn't connect to the database. | The app doesn't build. |

**`database` · Database (migrations, RLS tests)**, with a throwaway Postgres 17 container (same major version as the remote project):

| Step | What it does | Fails when |
|---|---|---|
| Checkout | Gets the code. | — |
| `supabase/tests/run.sh` | Creates the `vida_test` database, applies the Supabase stub (`00_supabase_stub.sql`), every migration in order, then `rls_test.sql`, and prints `passed` / `failed`. | A migration fails, `rls_test.sql` stops with an error, or any test fails. |

### When it fails

Open the pull request's **Checks** tab (or the Actions tab), then the failing job and step: the log shows the error.
To reproduce locally, run the same commands: `cd web && npm ci && npm run messages && npx tsc --noEmit && npm run build`,
or `supabase/tests/run.sh` with a local Postgres (see section 4).

The checks are not required yet: a red ✗ warns but doesn't block the merge. To make them required later:
GitHub → Settings → Rules → Rulesets → new branch ruleset for `master` → "Require status checks to pass" → add
`Web (translations, types, build)` and `Database (migrations, RLS tests)`.

---

## 6. Deploy

Vercel, from the `web/` folder (Root Directory = `web`). Environment variables: only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

**Analytics**: `<Analytics />` from `@vercel/analytics` in `web/src/app/layout.tsx` counts page views (no cookies). It only collects once Web Analytics is turned on for the project in Vercel (project → Analytics → Enable); outside Vercel it does nothing.

**Region**: `web/vercel.json` runs the server functions in `dub1` (Dublin), next to the Supabase project (`eu-west-1`, see the host in `supabase/.temp/pooler-url`). Every page makes a few requests to the database one after another, so the two must stay in the same region; if the Supabase project ever moves, change `regions` to the nearest [Vercel region](https://vercel.com/docs/edge-network/regions).
In Supabase: Authentication → URL Configuration → add `<domain>/auth/callback` to the redirect URLs.

**Before the first deploy**, go through the checklist in [docs/security.md](docs/security.md) (delete the demo user, sign-ups, email confirmation, preview protection…). After every `supabase db push --linked`, run `supabase/security_check.sql` in the Supabase SQL editor: it must return no rows.

---

## 7. Common problems

| Symptom | Cause | Fix |
|---|---|---|
| `Target: local stack (127.0.0.1:54322)` … `ECONNREFUSED` | You ran the command outside the root (e.g. in `web/`) or without `--linked`, and the CLI tried the local Supabase in Docker. | `cd` to the root and add `--linked`. |
| `Cannot find project ref. Have you run supabase link?` | This machine isn't linked to the project yet. | `supabase link --project-ref <project-ref>` from the root (see section 1 for where to find it). |
| Permission error / `Unauthorized` on `--linked` commands | No session, or a session with an account that can't access the organisation. | `supabase login` with the right account. |
| Asks for the database password | Normal for `link`, `migration list`, `db push` and `psql`. | Project Settings → Database (it can be reset). |
| `tsc` fails after generating types | The remote doesn't have every migration, or a migration changed columns the code uses. | `supabase migration list --linked`; `db push` if any is missing; fix the code. |
| `npm run build` fails downloading `@next/swc-…` | `node_modules` copied from another machine/OS. | Delete `web/node_modules` and run `npm install`. |
| `command not found: psql` | The Postgres client isn't installed. | `brew install libpq` and add `/opt/homebrew/opt/libpq/bin` to your `PATH`. |

---

## 8. Secrets

- `web/.env.local` and `supabase/.temp/` are in `.gitignore`. Don't commit them.
- `SUPABASE_SERVICE_ROLE_KEY` only in cron routes, never with a `NEXT_PUBLIC_` prefix or in browser code.
- On a new machine, keys come from the Supabase dashboard (Project Settings → API), not from copied files.
- Security model, audit results and pre-deploy settings: [docs/security.md](docs/security.md).

---

## 9. To do

Postponed decisions, so they don't get lost. When one is resolved, remove it from here and update the relevant section.

- [ ] **Create and commit `supabase/config.toml`** (`supabase init` from the root). Without it `supabase start` doesn't work and everyone would create their own. When creating it: check that `[db.seed]` points to `./seed.sql`, set `[auth] site_url` and the redirect URLs (`http://localhost:3000/auth/callback`) and the Postgres version (`major_version = 17`, same as the remote project). Then drop the "first time only" note in section 4.
- [ ] **Upgrade to Next.js 16** in its own pull request (major version with breaking changes; 15.5.x is patched for now).
