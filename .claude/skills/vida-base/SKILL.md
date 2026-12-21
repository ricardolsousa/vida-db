---
name: vida-base
description: Architecture, conventions and cross-cutting rules of the Vida app (Next.js 15 + Supabase + Vercel, mobile-first). Always use before working on any part of Vida - authentication, RLS, households, design system, folder structure, Server Action patterns.
---

# Vida · base

Personal mobile-first app (finance, tasks, notes, home, cars, pets, health, documents, trips). Online only for now.
Code, comments, docs and Git are in **English**. The UI is in English by default with a European Portuguese (pt-PT) translation (see Translations below).

## Which skill to use
- Components, styles, tokens and shadcn/ui → `vida-components`
- Money, accounts, budgets, subscriptions, debts, savings → `vida-finance`
- Tasks, lists, shopping, habits, notes, vault → `vida-tasks-notes`
- Home, car, pets, health, documents, trips, reminders → `vida-life`
- Today screen, "Needs attention", search, push, cron → `vida-today-alerts`

## Stack and folders
- `supabase/migrations/*.sql` (source of truth for the schema) and `supabase/tests/` (`run.sh` creates a clean DB and runs 45 RLS checks).
- `web/` Next.js App Router, TS, **Tailwind CSS v4 + shadcn/ui** (see `vida-components`). `src/lib/supabase/{server,client}.ts`, `src/middleware.ts`, routes under `src/app/(app)/...` and `/login`.
- Types: from the repository root, `supabase gen types typescript --linked > web/src/lib/database.types.ts`. Setup and commands are explained in the root `README.md`.

## Data model (summary)
- Data belongs to a **household** (`households`), not to the user. Sign-up creates a household plus default categories in the sign-up language (trigger `handle_new_user`, reading `raw_user_meta_data.locale`; `profiles.locale` is `en` or `pt-PT`). `profiles.default_household_id` is the active household.
- Roles `owner > admin > member > viewer`; read = member, write = `member` or above. `is_member(hid, min_role)`.
- Personal tables (by `user_id`): `habits`, `habit_logs`, `vault_*`, `push_subscriptions`, `notification_settings`.
- References between shared tables are **composite** FKs `(x_id, household_id)`: when inserting, `household_id` must match the referenced row.
- Full schema in `references/0001_core.sql` and `references/0005_views_rls.sql` (copies of applied migrations, so their comments stay in Portuguese).

## Rules
1. All data access goes through the Supabase client **with the user's session** (RLS does the rest). Service role only in cron routes, never in the browser or in components.
2. On the server use `supabase.auth.getUser()`, never `getSession()`, to decide permissions.
3. Writes: Server Actions (`"use server"`) that validate input, call Supabase and `revalidatePath`. Reads: Server Components, `Promise.all` for independent queries. Optimistic UI with `useOptimistic` for frequent actions (ticking a task or habit).
4. Always include `household_id` in inserts (from `profiles.default_household_id`). Never trust a client-supplied `household_id` without RLS validating it (RLS does).
5. Changing the schema = a new migration `supabase/migrations/<timestamp>_<name>.sql`; never edit applied ones. Run `supabase/tests/run.sh` and add cases to `rls_test.sql` for new tables (every new table needs RLS + policies + an index on `household_id`).
6. Money: `numeric(14,2)`; in JS use `Number` only for display, sum in the DB. Format with `money(n, locale)` / `signedMoney(n, locale)` from `src/lib/format.ts` (always EUR; separators follow the UI language). Dates `YYYY-MM-DD`; "today" in the profile's time zone (`profiles.timezone`), not UTC; display with `shortDate`/`monthName` (locale-aware).
7. UI copy: direct tone ("All caught up."). Errors without jargon. Never hard-code user-facing text: see Translations.

## Translations (next-intl)
- Languages: `en` (default) and `pt-PT`, defined in `src/i18n/locales.ts`. No locale in the URL.
- How the language is chosen (`src/i18n/request.ts`): the `NEXT_LOCALE` cookie (set at sign-in from `profiles.locale` and by the EN/PT switcher), then the browser's `Accept-Language`, then English. The switcher (`vida/locale-switcher`) calls `setLocale`, which updates the cookie and `profiles.locale`.
- Texts live in `web/messages/en.json` and `web/messages/pt-PT.json`, grouped by screen (`Today`, `Transactions`, `AddTransaction`...). Adding a string = add the key to **both** files. `npm run messages` fails the build if keys or `{placeholders}` differ; keys are typed (`src/global.d.ts`), so a missing key fails `tsc`.
- Server Components and Server Actions: `getTranslations("Namespace")`, `getLocale()`. Client Components: `useTranslations`, `useLocale`. Plurals and variables with ICU: `"{count, plural, =1 {# entry} other {# entries}}"`.
- Server Action errors are returned already translated (`getTranslations` in the action).
- User data (category names, merchants, notes) is not translated: it stays as the user typed it. Default categories are created in the language the person signed up in.
- Numbers typed on the keypad are stored with `.` internally; `Amount`/`Keypad` show the locale's decimal separator and currency position.

## Design system
Token source: `web/design/tokens.json` (copy of the Vida design system). `npm run tokens` generates `src/app/tokens.css` (runs automatically before `dev` and `build`); never edit `tokens.css`. Details and components: `vida-components`.
- Colours only by name (`bg-brand`, `text-ink-muted`, `bg-coral-tint`) or shadcn semantic names (`bg-primary`, `bg-card`, `text-muted-foreground`). Never hex values. Coral is `coral*`; shadcn's `accent` is only the menu highlight.
- Max width `max-w-md`, 20px gutter (`px-5`), white `rounded-2xl` cards on the background, summary card `Card variant="hero"`.
- Touch targets ≥ 44px (`min-h-tap-target`), fields and the primary button `h-control-height`, fixed bottom bar with 4 tabs, respect `safe-area-inset-*`.
- Warning `coral-tint`/`coral-ink`, attention `amber-tint`/`amber-ink`, OK `brand-tint`/`brand`. Colour is never the only signal.
- Light theme only (no `dark:`). Font Plus Jakarta Sans (`@fontsource-variable`, already in `globals.css`).

## Checklist before calling it done
`npx tsc --noEmit`, `npm run build`, `supabase/tests/run.sh` if SQL changed, screen checked at 375px wide.
