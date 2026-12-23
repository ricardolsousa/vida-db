# Security

How Vida keeps each person's data private, what the pre-deploy audit (December 2026) checked, and what must be configured by hand in Supabase and Vercel before going live.

## Model

- **Everything is reached with the user's own session.** The browser and the server use the public anon key plus the user's session cookie; Postgres row level security (RLS) decides what each request can see or change. The service role key is never used by the app (only future cron routes may use it, server-side).
- **Household data** (accounts, transactions, tasks, notes, entities, documents…) has a `household_id`. Members can read; `member` and above can write; `viewer` is read-only; only `admin`/`owner` manage the household and invites.
- **Personal data** (habits, vault, push subscriptions, notification settings) has a `user_id` and is visible to that user only.
- **Links between rows stay inside a household**: every foreign key to household data includes `household_id`, so a row cannot point at another household's account, category or entity.
- **People join a household only through an invite** they accept with the invited email (`accept_invite`), or by creating it (they become owner).
- **Notes**: shared notes can be edited by members; only the author can make a note private or shared, and the author never changes.
- **Signed-out requests (`anon`)** can use nothing in the `public` schema.
- **Files** (buckets `documents`, `photos`) are private; the first folder of a path is the household id, and storage policies check membership.
- **The vault** is encrypted in the browser; the database only stores ciphertext.

## What the audit checked

| Area | Result |
|---|---|
| RLS enabled on every table | ✅ all 31 tables |
| A policy for each operation (select/insert/update/delete) | ✅ |
| Views apply the caller's RLS (`security_invoker`) | ✅ all 6 |
| Foreign keys cannot cross households | ✅ all composite |
| `security definer` functions: fixed `search_path`, check the caller | ✅ |
| Cross-household access (direct queries, RPCs, search) | ✅ blocked, covered by tests |
| Admin could add any user to a household / repoint a membership and read their profile | 🔧 fixed (migration `20261222000002`) |
| A member could take over another member's shared note | 🔧 fixed |
| Ids and ownership columns writable through the API | 🔧 fixed (column-level update grants) |
| `anon` could execute some helper and trigger functions | 🔧 fixed (harmless, but now nothing) |
| Login required on every page except `/login` and `/auth/*` | 🔧 tightened (whole path segments only) |
| Security headers (clickjacking, sniffing, referrer, HSTS) | 🔧 added in `next.config.ts` |
| `getUser()` on the server, never `getSession()` | ✅ (the middleware validates the session with `getUser()`; pages read the household with `current_context()`, whose token PostgREST validates on the same request) |
| No service role key in the app, no secret with `NEXT_PUBLIC_` | ✅ |
| Secrets in git history | ✅ none (only `.env.example` with placeholders) |
| Dependencies (`npm audit`) | ✅ 0 vulnerabilities; Next.js 15.5.31 includes the December 2026 security release |

Tests: `supabase/tests/run.sh` (63 tests). The test stub now mirrors Supabase's default privileges, so a new function or table that is accidentally open to `anon` shows up in CI.

## Check the remote database

After `supabase db push --linked`, run `supabase/security_check.sql` in the Supabase SQL editor. **It must return no rows.**

## Before deploying: settings to change by hand

These live in dashboards, not in the code.

### Supabase (Authentication)

- [ ] **Delete the demo user** `demo@vida.pt` (its password is in this repository). Authentication → Users.
- [ ] **Sign-ups**: Vida is a personal app. After creating the accounts you need, turn off *Allow new users to sign up* (Authentication → Sign In / Providers → Email). Anyone who finds the URL could otherwise create an account (they would only see their own empty household, but there is no reason to allow it).
- [ ] **Confirm email** on (same page), so nobody can register with an address they do not own. Invites rely on the email.
- [ ] **Leaked password protection** on and minimum password length ≥ 8 (Authentication → Policies / Password security, where the plan allows it).
- [ ] **URL configuration**: Site URL = the production domain; redirect URLs = `<domain>/auth/callback` (plus `http://localhost:3000/auth/callback` for development). Remove anything else.
- [ ] Optional: custom SMTP (the built-in sender has a low hourly limit) and MFA for your account.

### Supabase (project)

- [ ] Database password: strong and stored in a password manager.
- [ ] Backups: check what the plan includes (Database → Backups).

### Vercel

- [ ] Environment variables: only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. **Do not add the service role key** until a cron route needs it, and then never with `NEXT_PUBLIC_`.
- [ ] Deployment protection on for preview deployments (Settings → Deployment Protection), so only you can open branch previews.
- [ ] Root Directory = `web`.

## When adding things later

- New table → RLS + four policies (or one `for all` for personal tables) + composite foreign keys + tests in `rls_test.sql`.
- New function → `set search_path = ''`; `security invoker` unless it truly needs more; `revoke … from public, anon` and `grant … to authenticated` only if the app calls it.
- New route that needs the service role → server only, check a secret (e.g. `CRON_SECRET`) before doing anything.
- Run `supabase/security_check.sql` again after each `db push`.
