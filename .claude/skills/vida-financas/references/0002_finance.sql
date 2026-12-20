-- =====================================================================
-- Vida · 0002 · Finanças
-- Contas, categorias, movimentos, recorrências, orçamentos, poupança, dívidas
--
-- Convenções:
--  * Valores em numeric(14,2), nunca float. A moeda está em households.currency.
--  * transactions.amount tem sinal: despesa < 0, receita > 0.
--  * Chaves estrangeiras COMPOSTAS (coluna, household_id) impedem que uma linha
--    de um agregado aponte para dados de outro, mesmo conhecendo o UUID.
-- =====================================================================

create table public.accounts (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households (id) on delete cascade,
  name            text not null check (length(trim(name)) > 0),
  type            public.account_type not null,
  institution     text,
  last4           text check (last4 ~ '^[0-9]{4}$'),
  opening_balance numeric(14,2) not null default 0,
  credit_limit    numeric(14,2),
  statement_day   smallint check (statement_day between 1 and 31),   -- dia de fecho do cartão
  sort_order      integer not null default 0,
  archived_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (id, household_id)
);
create index accounts_household_idx on public.accounts (household_id) where archived_at is null;

create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  parent_id    uuid,
  name         text not null check (length(trim(name)) > 0),
  kind         public.category_kind not null default 'expense',
  icon         text,                                                   -- nome do ícone (ver design system)
  tone         text check (tone in ('ok', 'warn', 'info', 'amber', 'blue')),
  entity_kind  public.entity_kind,                                     -- módulo sugerido (Carro -> vehicle)
  sort_order   integer not null default 0,
  archived_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, household_id),
  unique (household_id, kind, name),
  foreign key (parent_id, household_id) references public.categories (id, household_id)
    on delete set null (parent_id)
);

-- Recorrências: subscrições, contas fixas, prestações, rendimentos regulares.
create table public.recurring_items (
  id                uuid primary key default gen_random_uuid(),
  household_id      uuid not null references public.households (id) on delete cascade,
  kind              public.recurring_kind not null,
  name              text not null check (length(trim(name)) > 0),
  amount            numeric(14,2) not null check (amount > 0),         -- sempre positivo; o sinal vem do kind
  account_id        uuid,
  category_id       uuid,
  entity_id         uuid,
  frequency         public.frequency not null default 'monthly',
  interval_count    smallint not null default 1 check (interval_count > 0),
  next_due_on       date not null,
  ends_on           date,
  remind_days_before smallint not null default 3 check (remind_days_before >= 0),
  auto_post         boolean not null default false,                    -- true: o cron cria o movimento sozinho
  paused_at         timestamptz,
  notes             text,
  created_by        uuid default auth.uid() references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (id, household_id),
  foreign key (account_id,  household_id) references public.accounts   (id, household_id) on delete set null (account_id),
  foreign key (category_id, household_id) references public.categories (id, household_id) on delete set null (category_id),
  foreign key (entity_id,   household_id) references public.entities   (id, household_id) on delete set null (entity_id)
);
create index recurring_due_idx on public.recurring_items (household_id, next_due_on) where paused_at is null;

create table public.transactions (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households (id) on delete cascade,
  account_id    uuid not null,
  kind          public.txn_kind not null,
  amount        numeric(14,2) not null check (amount <> 0),
  occurred_on   date not null default current_date,
  category_id   uuid,
  entity_id     uuid,                                                  -- "Ligar a": Luna, Polo, Casa...
  recurring_id  uuid,
  transfer_id   uuid,                                                  -- partilhado pelas duas pernas de uma transferência
  merchant      text,
  description   text,
  notes         text,
  created_by    uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (id, household_id),
  constraint transactions_sign_ck check (
    (kind = 'expense' and amount < 0) or (kind = 'income' and amount > 0) or kind = 'transfer'
  ),
  constraint transactions_transfer_ck check ((kind = 'transfer') = (transfer_id is not null)),
  foreign key (account_id,   household_id) references public.accounts        (id, household_id) on delete restrict,
  foreign key (category_id,  household_id) references public.categories      (id, household_id) on delete set null (category_id),
  foreign key (entity_id,    household_id) references public.entities        (id, household_id) on delete set null (entity_id),
  foreign key (recurring_id, household_id) references public.recurring_items (id, household_id) on delete set null (recurring_id)
);
create index transactions_household_date_idx on public.transactions (household_id, occurred_on desc);
create index transactions_account_idx        on public.transactions (account_id, occurred_on desc);
create index transactions_category_idx       on public.transactions (category_id, occurred_on desc);
create index transactions_entity_idx         on public.transactions (entity_id, occurred_on desc) where entity_id is not null;
create index transactions_transfer_idx       on public.transactions (transfer_id) where transfer_id is not null;
create index transactions_merchant_trgm_idx  on public.transactions using gin (merchant extensions.gin_trgm_ops);

-- Orçamento mensal por categoria. Vale de starts_on até ends_on (ou para sempre).
create table public.budgets (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households (id) on delete cascade,
  category_id   uuid not null,
  amount        numeric(14,2) not null check (amount > 0),
  starts_on     date not null default date_trunc('month', current_date)::date,
  ends_on       date,
  warn_at_pct   smallint not null default 80 check (warn_at_pct between 1 and 100),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (household_id, category_id, starts_on),
  foreign key (category_id, household_id) references public.categories (id, household_id) on delete cascade
);

create table public.savings_goals (
  id                   uuid primary key default gen_random_uuid(),
  household_id         uuid not null references public.households (id) on delete cascade,
  name                 text not null check (length(trim(name)) > 0),
  target_amount        numeric(14,2) not null check (target_amount > 0),
  target_date          date,
  monthly_contribution numeric(14,2) check (monthly_contribution > 0),
  account_id           uuid,
  tone                 text check (tone in ('ok', 'warn', 'info', 'amber', 'blue')),
  completed_at         timestamptz,
  archived_at          timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (id, household_id),
  foreign key (account_id, household_id) references public.accounts (id, household_id) on delete set null (account_id)
);

create table public.goal_contributions (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  goal_id        uuid not null,
  amount         numeric(14,2) not null check (amount <> 0),           -- negativo = levantamento
  contributed_on date not null default current_date,
  transaction_id uuid,
  created_at     timestamptz not null default now(),
  foreign key (goal_id, household_id)        references public.savings_goals (id, household_id) on delete cascade,
  foreign key (transaction_id, household_id) references public.transactions  (id, household_id) on delete set null (transaction_id)
);
create index goal_contributions_goal_idx on public.goal_contributions (goal_id, contributed_on desc);

-- Dívidas: o que devo (empréstimos, prestações) e o que me devem.
create table public.debts (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households (id) on delete cascade,
  direction          public.debt_direction not null,
  counterparty       text not null check (length(trim(counterparty)) > 0),
  title              text,
  principal          numeric(14,2) not null check (principal > 0),
  interest_rate      numeric(5,2) check (interest_rate >= 0),
  installments_total integer check (installments_total > 0),
  installment_amount numeric(14,2) check (installment_amount > 0),
  due_day            smallint check (due_day between 1 and 31),
  started_on         date,
  settled_at         timestamptz,
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (id, household_id)
);

create table public.debt_payments (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  debt_id        uuid not null,
  amount         numeric(14,2) not null check (amount > 0),
  paid_on        date not null default current_date,
  transaction_id uuid,
  created_at     timestamptz not null default now(),
  foreign key (debt_id, household_id)        references public.debts        (id, household_id) on delete cascade,
  foreign key (transaction_id, household_id) references public.transactions (id, household_id) on delete set null (transaction_id)
);
create index debt_payments_debt_idx on public.debt_payments (debt_id, paid_on desc);

-- ---------- funções --------------------------------------------------
-- Cria as duas pernas de uma transferência entre contas do mesmo agregado.
-- Corre com os direitos do chamador, por isso a RLS aplica-se.
create or replace function public.create_transfer(
  p_household uuid,
  p_from      uuid,
  p_to        uuid,
  p_amount    numeric,
  p_on        date default current_date,
  p_note      text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  tid uuid := gen_random_uuid();
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'O valor da transferência tem de ser positivo';
  end if;
  if p_from = p_to then
    raise exception 'As contas de origem e destino têm de ser diferentes';
  end if;

  insert into public.transactions (household_id, account_id, kind, amount, occurred_on, transfer_id, description)
  values (p_household, p_from, 'transfer', -p_amount, p_on, tid, p_note),
         (p_household, p_to,   'transfer',  p_amount, p_on, tid, p_note);

  return tid;
end;
$$;

-- Categorias iniciais para um agregado novo (chamada no registo).
create or replace function public.seed_default_categories(hid uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.categories (household_id, name, kind, icon, tone, entity_kind, sort_order) values
    (hid, 'Alimentação', 'expense', 'coin',  'ok',    null,       1),
    (hid, 'Casa',        'expense', 'home',  'blue',  'property', 2),
    (hid, 'Carro',       'expense', 'car',   'amber', 'vehicle',  3),
    (hid, 'Animais',     'expense', 'paw',   'info',  'pet',      4),
    (hid, 'Saúde',       'expense', 'heart', 'warn',  'person',   5),
    (hid, 'Lazer',       'expense', 'plane', 'info',  'trip',     6),
    (hid, 'Subscrições', 'expense', 'bolt',  'info',  null,       7),
    (hid, 'Educação',    'expense', 'doc',   'blue',  null,       8),
    (hid, 'Outros',      'expense', 'grid',  'ok',    null,       9),
    (hid, 'Salário',     'income',  'coin',  'ok',    null,      10),
    (hid, 'Outros rendimentos', 'income', 'coin', 'ok', null,    11)
  on conflict do nothing;
$$;
revoke execute on function public.seed_default_categories(uuid) from public, anon, authenticated;
