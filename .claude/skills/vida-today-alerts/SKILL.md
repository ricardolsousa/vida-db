---
name: vida-today-alerts
description: Vida's Today screen, the "Needs attention" block, global search, push notifications, cron jobs (recurring items, daily digest) and household invites. Use when changing the home screen, v_today_alerts, search_all, push or scheduled jobs.
---

# Vida · Today, alerts, search, notifications

Read `vida-base` first. Views and functions in `references/0005_views_rls.sql`.

## Today screen (`src/app/(app)/page.tsx`)
Greeting → summary card (total balance from `v_account_balances`, budget bar from `v_budget_progress`) → "Needs attention" (`v_today_alerts`, 5 most urgent) → today's tasks → today's habits. Shortcuts to the other tabs. Everything in `Promise.all`; the screen is `force-dynamic`. Empty states with a positive message ("All caught up.").

## `v_today_alerts`
Columns: `source (reminder|recurring|document)`, `source_id`, `household_id`, `entity_id`, `title`, `due_on`, `days_left` (negative = overdue). Combines open reminders, recurring items coming due and documents expiring within `remind_days_before`. For a new alert type, add a `union all` in a new migration (keeping the same columns). Colours: overdue `coral`, upcoming `amber`.
Actions on an alert: complete/snooze a reminder (`snoozed_until`), mark a bill as paid (creates the transaction + advances `next_due_on`), open the `entity_id` page.

## Global search
`supabase.rpc("search_all", {q, lim})` → `{kind, id, household_id, title, snippet}` for notes, tasks, entities, documents and transactions; respects RLS (other people's private notes never show up). Minimum 2 characters; 250 ms debounce; navigate by `kind`.

## Invites
An admin inserts into `household_invites` (email, role ≠ owner); the invitee, signed in with that email, calls `rpc("accept_invite", {p_token})` (token from the `/invite/<token>` link). User-facing errors: "Invalid or expired invite", "This invite is for a different email".

## Push notifications
- Tables: `push_subscriptions` (per device), `notification_settings` (digest time `daily_digest_time`, quiet hours, categories), `notification_log` (de-duplication: unique per user + type + reference + day; only the service role writes).
- Client: minimal PWA (manifest + service worker for push only), `Notification.requestPermission()` on a user gesture; on iOS it only works with the app installed on the home screen.
- Sending: the `web-push` library with VAPID keys in environment variables, in a Route Handler called by the cron.

## Cron (Vercel, `vercel.json`)
Authenticate with `Authorization: Bearer ${CRON_SECRET}`; use the **service role** client (only here). Jobs:
1. Daily: create transactions from `recurring_items` with `auto_post` and `next_due_on <= today` (insert + `next_due_on = add_period(...)`, idempotent per date).
2. Morning digest: per user, at the local `daily_digest_time` (use `profiles.timezone`; run hourly and filter), compile `v_today_alerts` + tasks + budgets at or above `warn_at_pct`; insert into `notification_log` before sending (conflict = already sent).
3. Clean-up: delete subscriptions that return 404/410.
The Hobby plan limits crons to once a day: hourly runs need Pro.

## Pitfalls
- `current_date` in the DB is UTC; compute "today" in the profile's time zone in the app.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` with the `NEXT_PUBLIC_` prefix.
- Don't send duplicate notifications: `notification_log` is the source of truth.
