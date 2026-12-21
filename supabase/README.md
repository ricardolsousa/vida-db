# Vida · Database (Supabase / Postgres 15+)

Schema in migrations, tested on Postgres 16 and 17 (45 checks, including RLS isolation between users and the sign-up language).

## Applying

From the repository root (step by step and common problems in the root `README.md`):

```bash
supabase link --project-ref wfikpxjwlyccsuddgxev   # once per machine; project in the EU region
supabase migration list --linked                   # what is still to apply
supabase db push --linked                          # applies supabase/migrations/*
supabase gen types typescript --linked > web/src/lib/database.types.ts
```
Local (Docker): `supabase start && supabase db reset` (applies migrations and `seed.sql`).

## Migrations

| File | Contents |
|---|---|
| 0001_core | types, profiles, households, members, invites, entities, `is_member()` |
| 0002_finance | accounts, categories, transactions, recurring items, budgets, savings, debts, `create_transfer()` |
| 0003_tasks_notes | lists, tasks (repeating, shopping), habits, notes, vault |
| 0004_life | reminders, refuels, measurements, medication, health, documents, Storage |
| 0005_views_rls | notifications, views, search, sign-up, invites, RLS, privileges |
| 20261221000001_locale_aware_signup | `profiles.locale` defaults to `en` (only `en`/`pt-PT`); sign-up creates the household name and default categories in the sign-up language; English error messages in `create_transfer` and `accept_invite` |

The applied migrations above keep their original Portuguese comments: applied migrations are never edited. New migrations are written in English.

## Model

```mermaid
erDiagram
  households ||--o{ household_members : has
  households ||--o{ entities : has
  households ||--o{ accounts : has
  households ||--o{ categories : has
  accounts ||--o{ transactions : moves
  categories ||--o{ transactions : classifies
  entities ||--o{ transactions : "linked to"
  recurring_items ||--o{ transactions : generates
  categories ||--o{ budgets : limits
  savings_goals ||--o{ goal_contributions : receives
  debts ||--o{ debt_payments : pays
  households ||--o{ task_lists : has
  task_lists ||--o{ tasks : contains
  tasks ||--o{ tasks : subtasks
  entities ||--o{ reminders : has
  entities ||--o{ vehicle_fuel_logs : refuels
  entities ||--o{ measurements : measures
  entities ||--o{ medications : takes
  entities ||--o{ health_events : history
  entities ||--o{ documents : attaches
  households ||--o{ notes : has
  users ||--o{ habits : has
  habits ||--o{ habit_logs : logs
  users ||--o{ vault_items : encrypts
```

## Decisions

- **Household instead of user.** Each person gets a household on sign-up (trigger on `auth.users`, with default categories in the language they signed up in: `raw_user_meta_data.locale`). Others are invited by email (`household_invites` + `accept_invite(token)`). Roles: `owner > admin > member > viewer`.
- **Strong isolation.** Every FK between shared tables is composite `(column, household_id)`, so it is impossible to point at another household's data, even with the right UUID. RLS on every table; `anon` has no access.
- **Money**: `numeric(14,2)`; `transactions.amount` is signed (expense < 0, income > 0), enforced by a `check`. Transfers = two legs with the same `transfer_id` (`create_transfer`). Balances are never stored; they come from `v_account_balances`.
- **Generic entities** (home, car, pet, person, appliance, trip) with `attributes jsonb`. Reminders, documents, expenses, tasks and notes link to an entity, which gives each thing its own page.
- **Personal vs shared**: habits, vault and notifications are per user; notes are `private` or `household`.
- **Zero-knowledge vault**: the client encrypts (AES-GCM, key derived from the PIN); the server only stores ciphertext. Losing the PIN = losing the vault.
- **Automation in SQL**: next occurrence of repeating tasks and reminders, automatic reminder when a vaccine is logged with a next date, `habit_streak()`.
- **Views** (`security_invoker`): balances, current-month budgets, goals, debts, L/100 km consumption, `v_today_alerts` (feeds "Needs attention").
- **Storage**: private buckets `documents` and `photos`; paths start with `<household_id>/`.

## Things to keep in mind

- `current_date` in the database is UTC. For the daily digest and "today", compute the date in the profile's time zone (`profiles.timezone`) in the app/cron.
- The cron (Vercel) uses the service role: it creates transactions from `recurring_items.auto_post`, advances `next_due_on` and writes to `notification_log` (unique per day, prevents duplicates).
- Deleting a user who is the only `owner` deletes the household and everything in it. Add a confirmation / export screen first.
- Debts: `v_debt_balance` ignores interest (principal minus payments only).
- Tests: `supabase/tests/run.sh` (needs Postgres; uses a minimal Supabase stub in `00_supabase_stub.sql`).
