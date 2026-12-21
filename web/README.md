# Vida · web (Next.js 15 + Supabase + Tailwind v4 + shadcn/ui)

```bash
cp .env.example .env.local   # fill in the Supabase project URL and anon key
npm install
npm run dev
```

Done so far: sign-in/sign-up (Server Actions), middleware protecting routes, email confirmation callback, shell with 4 tabs, Today screen wired to `v_account_balances`, `v_budget_progress`, `v_today_alerts` and `tasks`, Finance transactions list (`/finance/transactions`) and add-transaction screen (`/finance/add`), English and European Portuguese UI (next-intl, `messages/`).

In Supabase: Authentication → URL Configuration → add `<domain>/auth/callback` to the redirect URLs.
Types: from the repository **root** (not here), `supabase gen types typescript --linked > web/src/lib/database.types.ts`. The clients in `src/lib/supabase` already use `Database`.

Setup on a new machine, database commands and common problems: see the root `README.md`.
Deploy: import the `web/` folder in Vercel (Root Directory = `web`) with the environment variables.

## Translations

Texts in `messages/en.json` and `messages/pt-PT.json`; setup in `src/i18n/`. `npm run messages` (runs before `dev` and `build`) checks that both files have the same keys and placeholders. Details in the `vida-base` skill.

## Styles

Tokens: `design/tokens.json` → `npm run tokens` → `src/app/tokens.css` (automatic before `dev` and `build`). shadcn/ui components in `src/components/ui`, Vida's own in `src/components/vida`. Catalogue at `/dev/ui` (development only). To add components: `npx shadcn@latest add dialog`.
