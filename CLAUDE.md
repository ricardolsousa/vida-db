# Vida

App pessoal mobile-first (finanças, tarefas, notas, casa, carros, animais, saúde, documentos). Next.js 15 (App Router, TS, Tailwind CSS v4 + shadcn/ui) + Supabase (Postgres, Auth, Storage) + Vercel. Só online. UI em **português de Portugal**.

## Estrutura
- `supabase/migrations/` esquema (fonte da verdade) · `supabase/tests/run.sh` testa migrações + RLS
- `web/` aplicação Next.js · `.claude/skills/` skills por módulo
- `README.md` guia de configuração (PC novo, comandos e para que servem, problemas comuns): manter atualizado quando mudarem passos ou comandos

## Skills: carregar a que corresponde à tarefa
- Qualquer tarefa → `vida-base` primeiro (regras transversais)
- Ecrãs, componentes, estilos, shadcn/ui → `vida-componentes`
- Dinheiro, contas, orçamentos, dívidas → `vida-financas`
- Tarefas, compras, hábitos, notas, cofre → `vida-tarefas-notas`
- Casa, carros, animais, saúde, documentos, viagens → `vida-casa-carros-saude`
- Ecrã Hoje, alertas, pesquisa, push, cron, convites → `vida-hoje-alertas`

## Comandos
`supabase …` corre na raiz do repositório (com `--linked` para o remoto); `npm …` dentro de `web/`.
```bash
cd web && npm run dev            # desenvolvimento (catálogo de componentes em /dev/ui)
cd web && npm run tokens         # regenerar tokens.css a partir de design/tokens.json
cd web && npx shadcn@latest add <componente>
cd web && npx tsc --noEmit && npm run build
supabase migration list --linked # comparar migrações locais e remotas
supabase db push --linked        # aplicar migrações
supabase gen types typescript --linked > web/src/lib/database.types.ts
supabase db reset                # local (Docker): migrações + seed.sql (demo@vida.pt)
supabase/tests/run.sh            # precisa de Postgres local (PGHOST/PGPORT/PGUSER)
```

## Git
- Branches e mensagens de commit em **inglês**: `feat/accounts-screen`, `fix/date-validation`, `chore/...`, `docs/...`.
- Commits pequenos, um tema cada, no formato `tipo(âmbito): descrição` (Conventional Commits), e o projeto compila em cada um.
- Nunca trabalhar diretamente no `master`: branch → pull request → merge. Títulos e descrições de PR em inglês.
- A interface da app continua em português de Portugal.

## Regras que nunca se quebram
1. Dados pertencem a um agregado (`household_id`); RLS em todas as tabelas, sem exceções.
2. Esquema só muda com nova migração (nunca editar as aplicadas) e com teste em `rls_test.sql`.
3. Service role só em rotas de cron; nunca no browser nem com prefixo `NEXT_PUBLIC_`.
4. `auth.getUser()` no servidor, nunca `getSession()`.
5. Dinheiro em `numeric(14,2)`, despesas negativas; transferências só via `create_transfer`.
6. Cofre cifrado no cliente; o servidor nunca vê texto limpo. Dados de saúde nunca em logs.
7. UI: reutilizar componentes de `src/components`, cores por nome de token (nunca hexadecimais), um botão primário por ecrã.
8. Antes de concluir: `tsc`, `build`, ecrã verificado a 375px.
