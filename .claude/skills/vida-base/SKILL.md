---
name: vida-base
description: Arquitetura, convenções e regras transversais da app Vida (Next.js 15 + Supabase + Vercel, mobile-first, pt-PT). Usar sempre antes de trabalhar em qualquer parte da Vida - autenticação, RLS, agregados familiares, design system, estrutura de pastas, padrões de Server Actions.
---

# Vida · base

App pessoal mobile-first (finanças, tarefas, notas, casa, carros, animais, saúde, documentos, viagens). Só online por agora. Interface e mensagens em **português de Portugal**.

## Qual skill usar
- Componentes, estilos, tokens e shadcn/ui → `vida-componentes`
- Dinheiro, contas, orçamentos, subscrições, dívidas, poupança → `vida-financas`
- Tarefas, listas, compras, hábitos, notas, cofre → `vida-tarefas-notas`
- Casa, carro, animais, saúde, documentos, viagens, lembretes → `vida-casa-carros-saude`
- Ecrã Hoje, "Precisa de atenção", pesquisa, push, cron → `vida-hoje-alertas`

## Stack e pastas
- `supabase/migrations/*.sql` (5 ficheiros, fonte da verdade do esquema) e `supabase/tests/` (`run.sh` cria BD limpa e corre 36 verificações RLS).
- `web/` Next.js App Router, TS, **Tailwind CSS v4 + shadcn/ui** (ver skill `vida-componentes`). `src/lib/supabase/{server,client}.ts`, `src/middleware.ts`, rotas em `src/app/(app)/{financas,tarefas,vida}` e `/login`.
- Tipos: na raiz do repositório, `supabase gen types typescript --linked > web/src/lib/database.types.ts`. Configuração e comandos explicados no `README.md` da raiz.

## Modelo de dados (resumo)
- Os dados pertencem a um **agregado** (`households`), não ao utilizador. O registo cria "A minha casa" + categorias (trigger `handle_new_user`). `profiles.default_household_id` é o agregado ativo.
- Papéis `owner > admin > member > viewer`; ler = membro, escrever = `member`+. `is_member(hid, min_role)`.
- Tabelas pessoais (por `user_id`): `habits`, `habit_logs`, `vault_*`, `push_subscriptions`, `notification_settings`.
- Referências entre tabelas partilhadas são FKs **compostas** `(x_id, household_id)`: ao inserir, o `household_id` tem de ser o mesmo do registo referenciado.
- Esquema completo em `references/0001_core.sql` e `references/0005_views_rls.sql`.

## Regras
1. Todo o acesso a dados vai pelo cliente Supabase **com a sessão do utilizador** (RLS faz o resto). Service role só em rotas de cron, nunca no browser nem em componentes.
2. Em servidor usar `supabase.auth.getUser()`, nunca `getSession()`, para decidir permissões.
3. Escritas: Server Actions (`"use server"`) que validam input, chamam o Supabase e fazem `revalidatePath`. Leituras: Server Components, `Promise.all` para queries independentes. UI otimista com `useOptimistic` em ações frequentes (marcar tarefa, hábito).
4. Sempre incluir `household_id` nos inserts (obtido de `profiles.default_household_id`). Nunca confiar num `household_id` vindo do cliente sem o RLS o validar (o RLS valida).
5. Mudar o esquema = nova migração `supabase/migrations/<timestamp>_<nome>.sql`; nunca editar as já aplicadas. Correr `supabase/tests/run.sh` e acrescentar casos a `rls_test.sql` para tabelas novas (toda a tabela nova precisa de RLS + políticas + índice em `household_id`).
6. Dinheiro: `numeric(14,2)`; no JS usar `Number` só para mostrar, somar na BD. Formatar com `money()` de `src/lib/format.ts` (pt-PT, EUR). Datas `YYYY-MM-DD`; "hoje" no fuso do perfil (`profiles.timezone`), não UTC.
7. Texto de UI em pt-PT, tom direto ("Tudo em dia."). Erros sem jargão.

## Design system
Fonte dos tokens: `web/design/tokens.json` (cópia do design system Vida). `npm run tokens` gera `src/app/tokens.css` (corre sozinho antes de `dev` e `build`); nunca editar o `tokens.css`. Detalhe e componentes: skill `vida-componentes`.
- Cores só por nome (`bg-brand`, `text-ink-muted`, `bg-coral-tint`) ou semânticas shadcn (`bg-primary`, `bg-card`, `text-muted-foreground`). Nunca hexadecimais. O coral chama-se `coral*`; o `accent` do shadcn é só o realce de menus.
- Largura máx. `max-w-md`, gutter 20px (`px-5`), cartões `rounded-2xl` brancos sobre o fundo, cartão-resumo `Card variant="hero"`.
- Alvos tocáveis ≥ 44px (`min-h-tap-target`), campos e botão principal `h-control-height`, barra inferior fixa com 4 abas, respeitar `safe-area-inset-*`.
- Aviso `coral-tint`/`coral-ink`, atenção `amber-tint`/`amber-ink`, OK `brand-tint`/`brand`. A cor nunca é o único sinal.
- Só tema claro (sem `dark:`). Fonte Plus Jakarta Sans (`@fontsource-variable`, já no `globals.css`).

## Checklist antes de dar por concluído
`npx tsc --noEmit`, `npm run build`, `supabase/tests/run.sh` se mexeu em SQL, ecrã testado a 375px de largura.
