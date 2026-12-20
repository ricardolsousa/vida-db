# Vida · web (Next.js 15 + Supabase + Tailwind v4 + shadcn/ui)

```bash
cp .env.example .env.local   # preencher URL e anon key do projeto Supabase
npm install
npm run dev
```

Feito: login/registo (Server Actions), middleware que protege rotas, callback de confirmação de email, shell com 4 abas, ecrã Hoje ligado a `v_account_balances`, `v_budget_progress`, `v_today_alerts` e `tasks`.

No Supabase: Authentication → URL Configuration → adicionar `<domínio>/auth/callback` aos redirects.
Tipos: `npx supabase gen types typescript --linked > src/lib/database.types.ts` e passar `Database` a `createServerClient<Database>`.
Deploy: importar a pasta `web/` na Vercel (Root Directory = `web`) com as variáveis de ambiente.

## Estilos

Tokens: `design/tokens.json` → `npm run tokens` → `src/app/tokens.css` (automático antes de `dev` e `build`). Componentes shadcn/ui em `src/components/ui`, próprios da Vida em `src/components/vida`. Catálogo em `/dev/ui` (só em desenvolvimento). Para acrescentar componentes: `npx shadcn@latest add dialog`.
