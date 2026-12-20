# Vida · web (Next.js 15 + Supabase + Tailwind v4 + shadcn/ui)

```bash
cp .env.example .env.local   # preencher URL e anon key do projeto Supabase
npm install
npm run dev
```

Feito: login/registo (Server Actions), middleware que protege rotas, callback de confirmação de email, shell com 4 abas, ecrã Hoje ligado a `v_account_balances`, `v_budget_progress`, `v_today_alerts` e `tasks`.

No Supabase: Authentication → URL Configuration → adicionar `<domínio>/auth/callback` aos redirects.
Tipos: na **raiz** do repositório (não aqui), `supabase gen types typescript --linked > web/src/lib/database.types.ts`. Os clientes em `src/lib/supabase` já usam `Database`.

Configuração num PC novo, comandos da base de dados e problemas comuns: ver o `README.md` da raiz.
Deploy: importar a pasta `web/` na Vercel (Root Directory = `web`) com as variáveis de ambiente.

## Estilos

Tokens: `design/tokens.json` → `npm run tokens` → `src/app/tokens.css` (automático antes de `dev` e `build`). Componentes shadcn/ui em `src/components/ui`, próprios da Vida em `src/components/vida`. Catálogo em `/dev/ui` (só em desenvolvimento). Para acrescentar componentes: `npx shadcn@latest add dialog`.
