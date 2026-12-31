---
name: vida-finance
description: Vida's Finance tab - accounts, transactions, categories, budgets, savings, subscriptions/recurring items, debts and transfers. Use when creating screens, queries, actions or migrations related to money.
---

# Vida · Finance

Read `vida-base` first. Full schema: `references/0002_finance.sql`.

## Screens (design) → suggested routes
Finance `/finance` · Payments `/finance/recurring` · Transactions `/finance/transactions` (`?type=expenses|income`, `?month=YYYY-MM`) · Add `/finance/add` (numeric keypad, FAB; `?type=income|transfer`) · Budgets `/finance/budgets` · Accounts `/finance/accounts` · Savings goals live in the Life tab: `/life/goals` · Subscriptions `/finance/subscriptions` · Debts `/finance/debts`.

## Tables
`accounts` · `categories` (subcategories via `parent_id`) · `transactions` · `recurring_items` · `budgets` · `savings_goals` + `goal_contributions` · `debts` + `debt_payments`.
Views: `v_account_balances`, `v_budget_progress` (current month, includes subcategories), `v_goal_progress`, `v_debt_balance` (ignores interest).

## Domain rules
- `transactions.amount` is **signed**: expense < 0, income > 0 (DB check). The UI shows the absolute value and the user picks the type; the Server Action applies the sign.
- **Transfer** = two rows with the same `transfer_id`; always use `supabase.rpc("create_transfer", {p_household, p_from, p_to, p_amount, p_on, p_note})`. Never insert `kind='transfer'` by hand. Transfers don't count as expense/income in totals and budgets.
- Balances are never stored: read `v_account_balances` (`opening_balance` + sum of transactions).
- Accounts with transactions can't be deleted (`on delete restrict`): archive with `archived_at`.
- `recurring_items.amount` is always positive; `kind` (`subscription|bill|installment|income`) decides the sign when the transaction is generated. `auto_post=true` → the cron creates the transaction and advances `next_due_on` with `add_period`; `false` → reminder only (appears in `v_today_alerts` `remind_days_before` days ahead).
- Budget: unique per (household, category, `starts_on`). Alerts at `warn_at_pct` (80%) and at 100%.
- Built: `/finance/budgets` (row in the Finance summary; the floating + opens `/finance/budgets/new`). This month's budgets from `v_budget_progress`, most used first, with `BudgetBar` (`components/vida/budget-bar.tsx`, shared with the summary; colour from `budgetTone(pct, warn_at_pct)`) and what's left or over. One open budget per category (`ends_on` null): new offers the top-level expense categories without one; edit changes only the amount and warning (the category is locked: delete and add another), and lists this month's expenses that count towards it (its category and subcategories, grouped by day with `groupByDay`). Each expense opens with `?budget=<id>`, so its close link and save/delete return to the budget (`transactionListHref` / `return_budget`). `starts_on` = first day of this month in the household's time zone. Amounts typed in the UI language's format (`parseMoneyInput`).
- Built: `/finance/recurring` (Payments row in the Finance summary: "N to pay this month"; the floating + opens `/finance/recurring/new`). Sections To pay (bills, subscriptions, instalments), Income, Paused or ended, soonest first with `DueBadge`; the caption sums what's due before next month and the average a month (`monthlyAmount`). Helpers in `lib/recurring.ts` (`isActive`, `isEnded`, `addPeriod` = the SQL `add_period`, `KIND_LOOK`). The page `/finance/recurring/[id]` (no floating +) has `PayPanel`: amount, date and account (start from the expected ones) → **Mark as paid / received** calls `rpc("mark_recurring_paid", {p_id, p_due, p_amount, p_on, p_account})` (migration 20261231000001: adds the signed transaction with `recurring_id` and moves `next_due_on` on, atomically; `p_due` is the date the page showed, a stale one fails with SQLSTATE `VR001`). Skip this one (moves the date on, guarded by `.eq("next_due_on", due)`), Pause / Resume (`paused_at`), the last 12 payments; edit and delete at `/finance/recurring/[id]/edit` (transactions stay). **Everything is marked by hand for now**: the form hides `auto_post`, and no cron posts yet.
- Linking transactions to an entity (`entity_id`: Luna, Polo, Home) feeds the entity pages in the Life tab; the category's `entity_kind` suggests the entity (Car → vehicle).
- Savings goal: progress = sum of `goal_contributions` (negative = withdrawal). Built in the Life tab (`/life/goals`, see `vida-life`); maths in `lib/goals.ts` (`loadGoals`, `projection`).
- One currency per household (`households.currency`).

## Query patterns
- Paginated transaction list: `.from("transactions").select("*, categories(name,icon,tone), accounts(name)").order("occurred_on",{ascending:false}).order("created_at",{ascending:false}).range(a,b)`; group by day on the server.
- Monthly total per category: read `v_budget_progress` or aggregate in a new view/RPC (migration); don't sum large lists in JS.
- Merchant search: `ilike` backed by the trigram index on `merchant`.

## Pitfalls
- Short months: `add_period(31 Jan, monthly)` = 28 Feb.
- Credit card: `account_type='credit_card'`, a negative balance is normal; `statement_day` and `credit_limit` are informational only.
- Deleting a category leaves its transactions without a category (`set null`); they are not lost.
