# Vida · Base de dados (Supabase / Postgres 15+)

Esquema em 5 migrações, testado em Postgres 16 (36 verificações, incluindo isolamento RLS entre utilizadores).

## Aplicar

Na raiz do repositório (passo a passo e problemas comuns no `README.md` da raiz):

```bash
supabase link --project-ref wfikpxjwlyccsuddgxev   # uma vez por PC; projeto na região EU (Frankfurt)
supabase migration list --linked                   # o que falta aplicar
supabase db push --linked                          # aplica supabase/migrations/*
supabase gen types typescript --linked > web/src/lib/database.types.ts
```
Local (Docker): `supabase start && supabase db reset` (aplica migrações e `seed.sql`).

## Migrações

| Ficheiro | Conteúdo |
|---|---|
| 0001_core | tipos, perfis, agregados, membros, convites, entidades, `is_member()` |
| 0002_finance | contas, categorias, movimentos, recorrências, orçamentos, poupança, dívidas, `create_transfer()` |
| 0003_tasks_notes | listas, tarefas (repetição, compras), hábitos, notas, cofre |
| 0004_life | lembretes, abastecimentos, medições, medicação, saúde, documentos, Storage |
| 0005_views_rls | notificações, vistas, pesquisa, registo, convites, RLS, privilégios |

## Modelo

```mermaid
erDiagram
  households ||--o{ household_members : tem
  households ||--o{ entities : tem
  households ||--o{ accounts : tem
  households ||--o{ categories : tem
  accounts ||--o{ transactions : movimenta
  categories ||--o{ transactions : classifica
  entities ||--o{ transactions : "ligada a"
  recurring_items ||--o{ transactions : gera
  categories ||--o{ budgets : limita
  savings_goals ||--o{ goal_contributions : recebe
  debts ||--o{ debt_payments : paga
  households ||--o{ task_lists : tem
  task_lists ||--o{ tasks : contém
  tasks ||--o{ tasks : subtarefas
  entities ||--o{ reminders : tem
  entities ||--o{ vehicle_fuel_logs : abastece
  entities ||--o{ measurements : mede
  entities ||--o{ medications : toma
  entities ||--o{ health_events : historial
  entities ||--o{ documents : anexa
  households ||--o{ notes : tem
  users ||--o{ habits : tem
  habits ||--o{ habit_logs : regista
  users ||--o{ vault_items : cifra
```

## Decisões

- **Agregado (household) em vez de utilizador.** Cada pessoa ganha "A minha casa" no registo (trigger em `auth.users`, com categorias PT). Convida-se por email (`household_invites` + `accept_invite(token)`). Papéis: `owner > admin > member > viewer`.
- **Isolamento forte.** Todas as FKs entre tabelas partilhadas são compostas `(coluna, household_id)`, por isso é impossível apontar para dados de outro agregado, mesmo com o UUID certo. RLS em todas as tabelas; `anon` sem acesso.
- **Dinheiro**: `numeric(14,2)`; `transactions.amount` com sinal (despesa < 0, receita > 0), validado por `check`. Transferências = duas pernas com o mesmo `transfer_id` (`create_transfer`). Saldos nunca são guardados, vêm de `v_account_balances`.
- **Entidades genéricas** (casa, carro, animal, pessoa, eletrodoméstico, viagem) com `attributes jsonb`. Lembretes, documentos, despesas, tarefas e notas ligam-se a uma entidade, o que dá a "ficha" de cada coisa.
- **Pessoal vs partilhado**: hábitos, cofre e notificações são por utilizador; notas são `private` ou `household`.
- **Cofre zero-knowledge**: o cliente cifra (AES-GCM, chave derivada do PIN); o servidor só guarda texto cifrado. Perder o PIN = perder o cofre.
- **Automatismos em SQL**: próxima ocorrência de tarefas e lembretes repetidos, lembrete automático ao registar vacina com próxima data, `habit_streak()`.
- **Vistas** (`security_invoker`): saldos, orçamentos do mês, metas, dívidas, consumo L/100km, `v_today_alerts` (alimenta "Precisa de atenção").
- **Storage**: buckets privados `documents` e `photos`; o caminho começa por `<household_id>/`.

## A ter em conta

- `current_date` na base de dados é UTC. Para o digest diário e "hoje", calcula a data no fuso do perfil (`profiles.timezone`) na aplicação/cron.
- Cron (Vercel) usa a service role: gera movimentos de `recurring_items.auto_post`, avança `next_due_on` e escreve em `notification_log` (único por dia, evita duplicados).
- Apagar um utilizador que é o único `owner` apaga o agregado e tudo o que lá está. Adiciona um ecrã de confirmação / exportação antes.
- Dívidas: `v_debt_balance` ignora juros (só principal menos pagamentos).
- Testes: `supabase/tests/run.sh` (precisa de Postgres; usa um stub mínimo do Supabase em `00_supabase_stub.sql`).
