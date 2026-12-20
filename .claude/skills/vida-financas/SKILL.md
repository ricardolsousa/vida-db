---
name: vida-financas
description: Aba Finanças da Vida - contas, movimentos, categorias, orçamentos, poupança, subscrições/recorrências, dívidas e transferências. Usar ao criar ecrãs, queries, ações ou migrações relacionadas com dinheiro.
---

# Vida · Finanças

Ler antes `vida-base`. Esquema completo: `references/0002_finance.sql`.

## Ecrãs (design) → rotas sugeridas
Financas `/financas` · Movimentos `/financas/movimentos` · Adicionar `/financas/adicionar` (teclado numérico, FAB) · Orcamentos `/financas/orcamentos` · Contas `/financas/contas` · Poupanca `/financas/poupanca` · Subscricoes `/financas/subscricoes` · Dividas `/financas/dividas`.

## Tabelas
`accounts` · `categories` (subcategorias via `parent_id`) · `transactions` · `recurring_items` · `budgets` · `savings_goals` + `goal_contributions` · `debts` + `debt_payments`.
Vistas: `v_account_balances`, `v_budget_progress` (mês corrente, inclui subcategorias), `v_goal_progress`, `v_debt_balance` (ignora juros).

## Regras do domínio
- `transactions.amount` tem **sinal**: despesa < 0, receita > 0 (check na BD). A UI mostra valor absoluto e o utilizador escolhe o tipo; a Server Action aplica o sinal.
- **Transferência** = duas linhas com o mesmo `transfer_id`; usar sempre `supabase.rpc("create_transfer", {p_household, p_from, p_to, p_amount, p_on, p_note})`. Não inserir `kind='transfer'` à mão. Transferências não contam como despesa/receita em totais e orçamentos.
- Saldos nunca se guardam: ler `v_account_balances` (`opening_balance` + soma de movimentos).
- Contas com movimentos não se apagam (`on delete restrict`): arquivar com `archived_at`.
- `recurring_items.amount` é sempre positivo; `kind` (`subscription|bill|installment|income`) decide o sinal ao gerar o movimento. `auto_post=true` → o cron cria o movimento e avança `next_due_on` com `add_period`; `false` → só lembra (aparece em `v_today_alerts` a `remind_days_before` dias).
- Orçamento: único por (agregado, categoria, `starts_on`). Alerta a `warn_at_pct` (80%) e a 100%.
- Ligar movimentos a uma entidade (`entity_id`: Luna, Polo, Casa) alimenta as fichas na aba Vida; a categoria tem `entity_kind` para sugerir a entidade (Carro → vehicle).
- Meta de poupança: progresso = soma de `goal_contributions` (negativo = levantamento). Projeção: `(target - saved) / monthly_contribution` meses.
- Moeda única por agregado (`households.currency`).

## Padrões de query
- Lista de movimentos paginada: `.from("transactions").select("*, categories(name,icon,tone), accounts(name)").order("occurred_on",{ascending:false}).order("created_at",{ascending:false}).range(a,b)`; agrupar por dia no servidor.
- Total do mês por categoria: ler `v_budget_progress` ou agregar com uma view/RPC nova (migração), não somar em JS grandes listas.
- Pesquisa por comerciante: `ilike` com índice trigram em `merchant`.

## Armadilhas
- Meses curtos: `add_period(31 jan, monthly)` = 28 fev.
- Cartão de crédito: `account_type='credit_card'`, saldo negativo é normal; `statement_day` e `credit_limit` só informativos.
- Ao apagar categoria, os movimentos ficam sem categoria (`set null`), não se perdem.
