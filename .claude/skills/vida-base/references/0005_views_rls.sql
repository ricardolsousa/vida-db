-- =====================================================================
-- Vida · 0005 · Notificações, vistas, pesquisa, registo, RLS
-- =====================================================================

-- ---------- notificações (pessoais) -----------------------------------
create table public.push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint     text not null unique,
  p256dh       text not null,
  auth_key     text not null,
  user_agent   text,
  last_used_at timestamptz,
  created_at   timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

create table public.notification_settings (
  user_id           uuid primary key references auth.users (id) on delete cascade,
  push_enabled      boolean not null default true,
  daily_digest_time time not null default '08:30',
  quiet_start       time,
  quiet_end         time,
  categories        jsonb not null default '{}'::jsonb,                -- ex.: {"budget": true, "reminder": true, "habit": false}
  updated_at        timestamptz not null default now()
);

-- Registo do que já foi enviado (evita duplicados do cron). Só o service role escreve.
create table public.notification_log (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references auth.users (id) on delete cascade,
  kind      text not null,
  ref_table text not null default '',
  ref_id    uuid,
  sent_for  date not null default current_date,
  sent_at   timestamptz not null default now()
);
create unique index notification_log_unique_idx
  on public.notification_log (user_id, kind, ref_table, coalesce(ref_id, '00000000-0000-0000-0000-000000000000'::uuid), sent_for);

-- ---------- vistas (security_invoker: respeitam a RLS de quem consulta) ---
create view public.v_account_balances with (security_invoker = true) as
select a.id as account_id,
       a.household_id,
       a.name,
       a.type,
       a.opening_balance + coalesce(sum(t.amount), 0) as balance
from public.accounts a
left join public.transactions t on t.account_id = a.id
group by a.id;

-- Orçamentos em vigor no mês corrente. Inclui as subcategorias na despesa.
create view public.v_budget_progress with (security_invoker = true) as
select b.id as budget_id,
       b.household_id,
       b.category_id,
       c.name as category_name,
       b.amount as budget,
       b.warn_at_pct,
       coalesce(s.spent, 0) as spent,
       b.amount - coalesce(s.spent, 0) as remaining,
       round(100 * coalesce(s.spent, 0) / b.amount, 1) as pct
from public.budgets b
join public.categories c on c.id = b.category_id and c.household_id = b.household_id
left join lateral (
  select -sum(t.amount) as spent
  from public.transactions t
  join public.categories tc on tc.id = t.category_id and tc.household_id = t.household_id
  where t.household_id = b.household_id
    and t.kind = 'expense'
    and (tc.id = b.category_id or tc.parent_id = b.category_id)
    and t.occurred_on >= date_trunc('month', current_date)::date
    and t.occurred_on <  (date_trunc('month', current_date) + interval '1 month')::date
) s on true
where b.starts_on <= current_date
  and (b.ends_on is null or b.ends_on >= current_date);

create view public.v_goal_progress with (security_invoker = true) as
select g.id as goal_id,
       g.household_id,
       g.name,
       g.target_amount,
       g.target_date,
       coalesce(sum(c.amount), 0) as saved,
       least(100, round(100 * coalesce(sum(c.amount), 0) / g.target_amount, 1)) as pct
from public.savings_goals g
left join public.goal_contributions c on c.goal_id = g.id
group by g.id;

create view public.v_debt_balance with (security_invoker = true) as
select d.id as debt_id,
       d.household_id,
       d.direction,
       d.counterparty,
       d.principal,
       coalesce(sum(p.amount), 0) as paid,
       greatest(d.principal - coalesce(sum(p.amount), 0), 0) as remaining
from public.debts d
left join public.debt_payments p on p.debt_id = d.id
group by d.id;

-- Consumo por reabastecimento: do depósito cheio anterior até este, soma os
-- litros de todos os abastecimentos intermédios.
create view public.v_vehicle_fuel_stats with (security_invoker = true) as
select f.id as fuel_log_id,
       f.household_id,
       f.entity_id,
       f.filled_on,
       f.odometer_km,
       f.liters,
       f.total_cost,
       f.price_per_liter,
       f.odometer_km - p.odometer_km as km_since_prev,
       round(100 * x.liters / nullif(f.odometer_km - p.odometer_km, 0), 2) as l_per_100km,
       round(x.cost / nullif(f.odometer_km - p.odometer_km, 0), 3) as cost_per_km
from public.vehicle_fuel_logs f
join lateral (
  select q.odometer_km
  from public.vehicle_fuel_logs q
  where q.entity_id = f.entity_id and q.full_tank and q.odometer_km < f.odometer_km
  order by q.odometer_km desc
  limit 1
) p on true
join lateral (
  select sum(r.liters) as liters, sum(r.total_cost) as cost
  from public.vehicle_fuel_logs r
  where r.entity_id = f.entity_id
    and r.odometer_km > p.odometer_km
    and r.odometer_km <= f.odometer_km
) x on true
where f.full_tank;

-- "Precisa de atenção": lembretes, contas a vencer e documentos a expirar.
-- days_left negativo = em atraso.
create view public.v_today_alerts with (security_invoker = true) as
select 'reminder'::text as source, r.id as source_id, r.household_id, r.entity_id,
       r.title, r.due_on, (r.due_on - current_date) as days_left
from public.reminders r
where r.completed_at is null
  and (r.snoozed_until is null or r.snoozed_until <= current_date)
  and r.due_on - current_date <= r.remind_days_before
union all
select 'recurring', ri.id, ri.household_id, ri.entity_id,
       ri.name, ri.next_due_on, (ri.next_due_on - current_date)
from public.recurring_items ri
where ri.paused_at is null
  and (ri.ends_on is null or ri.next_due_on <= ri.ends_on)
  and ri.next_due_on - current_date <= ri.remind_days_before
union all
select 'document', d.id, d.household_id, d.entity_id,
       d.title, d.expires_on, (d.expires_on - current_date)
from public.documents d
where d.expires_on is not null
  and d.expires_on - current_date <= d.remind_days_before;

-- ---------- pesquisa global -------------------------------------------
-- Corre com os direitos de quem chama, por isso só devolve o que a RLS permite
-- (incluindo notas privadas de outros, que ficam de fora).
create or replace function public.search_all(q text, lim integer default 20)
returns table (kind text, id uuid, household_id uuid, title text, snippet text)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with p as (
    select '%' || replace(replace(replace(trim(q), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pat
  )
  select * from (
    select 'note'::text, n.id, n.household_id, nullif(n.title, ''), left(n.body, 120)
      from public.notes n, p where n.title ilike p.pat or n.body ilike p.pat
    union all
    select 'task', t.id, t.household_id, t.title, t.notes
      from public.tasks t, p where t.title ilike p.pat
    union all
    select 'entity', e.id, e.household_id, e.name, e.subtitle
      from public.entities e, p where e.name ilike p.pat and e.archived_at is null
    union all
    select 'document', d.id, d.household_id, d.title, d.notes
      from public.documents d, p where d.title ilike p.pat
    union all
    select 'transaction', x.id, x.household_id, coalesce(x.merchant, x.description), x.occurred_on::text
      from public.transactions x, p where x.merchant ilike p.pat or x.description ilike p.pat
  ) r
  where length(trim(q)) >= 2
  limit greatest(1, least(lim, 100));
$$;

-- ---------- convites ---------------------------------------------------
create or replace function public.accept_invite(p_token uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv  public.household_invites;
  mail text := lower(coalesce((select auth.jwt()) ->> 'email', ''));
begin
  if (select auth.uid()) is null then
    raise exception 'Sem sessão iniciada';
  end if;

  select * into inv from public.household_invites where token = p_token for update;
  if not found or inv.accepted_at is not null or inv.expires_at < now() then
    raise exception 'Convite inválido ou expirado';
  end if;
  if lower(inv.email) <> mail then
    raise exception 'Este convite é para outro email';
  end if;

  insert into public.household_members (household_id, user_id, role)
  values (inv.household_id, (select auth.uid()), inv.role)
  on conflict (household_id, user_id) do nothing;

  update public.household_invites set accepted_at = now() where id = inv.id;
  return inv.household_id;
end;
$$;

-- ---------- registo: perfil + agregado pessoal + categorias -----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  hid uuid;
  nm  text := coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(coalesce(new.email, ''), '@', 1));
begin
  -- o trigger households_add_owner cria a pertença como owner
  insert into public.households (name, created_by) values ('A minha casa', new.id) returning id into hid;
  insert into public.profiles (id, display_name, default_household_id) values (new.id, nm, hid);
  insert into public.notification_settings (user_id) values (new.id);
  perform public.seed_default_categories(hid);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- updated_at em todas as tabelas que o têm -----------------------
do $$
declare r record;
begin
  for r in
    select c.table_name
    from information_schema.columns c
    join information_schema.tables t using (table_schema, table_name)
    where c.table_schema = 'public' and c.column_name = 'updated_at' and t.table_type = 'BASE TABLE'
  loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', r.table_name);
  end loop;
end $$;

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.profiles             enable row level security;
alter table public.households           enable row level security;
alter table public.household_members    enable row level security;
alter table public.household_invites    enable row level security;
alter table public.habits               enable row level security;
alter table public.habit_logs           enable row level security;
alter table public.notes                enable row level security;
alter table public.vault_settings       enable row level security;
alter table public.vault_items          enable row level security;
alter table public.push_subscriptions   enable row level security;
alter table public.notification_settings enable row level security;
alter table public.notification_log     enable row level security;

-- Tabelas com household_id: ler = membro; escrever = member ou superior.
do $$
declare t text;
begin
  foreach t in array array[
    'entities','accounts','categories','transactions','budgets','recurring_items',
    'savings_goals','goal_contributions','debts','debt_payments','task_lists','tasks',
    'reminders','vehicle_fuel_logs','measurements','medications','medication_logs',
    'health_events','documents'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_member(household_id))', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_member(household_id, ''member''))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_member(household_id, ''member'')) with check (public.is_member(household_id, ''member''))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_member(household_id, ''member''))', t || '_delete', t);
  end loop;
end $$;

-- perfis
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_household_with(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- agregados
create policy households_select on public.households for select to authenticated
  using (public.is_member(id) or created_by = (select auth.uid()));
create policy households_insert on public.households for insert to authenticated
  with check (created_by = (select auth.uid()));
create policy households_update on public.households for update to authenticated
  using (public.is_member(id, 'admin')) with check (public.is_member(id, 'admin'));
create policy households_delete on public.households for delete to authenticated
  using (public.is_member(id, 'owner'));

-- membros: só um owner mexe em owners; ninguém se promove a si próprio.
create policy members_select on public.household_members for select to authenticated
  using (user_id = (select auth.uid()) or public.is_member(household_id));
create policy members_insert on public.household_members for insert to authenticated
  with check (public.is_member(household_id, 'admin') and (role <> 'owner' or public.is_member(household_id, 'owner')));
create policy members_update on public.household_members for update to authenticated
  using (public.is_member(household_id, 'admin') and (role <> 'owner' or public.is_member(household_id, 'owner')))
  with check (public.is_member(household_id, 'admin') and (role <> 'owner' or public.is_member(household_id, 'owner')));
create policy members_delete on public.household_members for delete to authenticated
  using (user_id = (select auth.uid())
         or (public.is_member(household_id, 'admin') and (role <> 'owner' or public.is_member(household_id, 'owner'))));

-- convites: só admins
create policy invites_all on public.household_invites for all to authenticated
  using (public.is_member(household_id, 'admin')) with check (public.is_member(household_id, 'admin'));

-- notas: privadas só para o autor; partilhadas para o agregado
create policy notes_select on public.notes for select to authenticated
  using (public.is_member(household_id) and (visibility = 'household' or author_id = (select auth.uid())));
create policy notes_insert on public.notes for insert to authenticated
  with check (public.is_member(household_id, 'member') and author_id = (select auth.uid()));
create policy notes_update on public.notes for update to authenticated
  using (public.is_member(household_id, 'member') and (author_id = (select auth.uid()) or visibility = 'household'))
  with check (public.is_member(household_id, 'member') and (author_id = (select auth.uid()) or visibility = 'household'));
create policy notes_delete on public.notes for delete to authenticated
  using (author_id = (select auth.uid()) and public.is_member(household_id, 'member'));

-- tabelas pessoais
create policy habits_all on public.habits for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy habit_logs_all on public.habit_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy vault_settings_all on public.vault_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy vault_items_all on public.vault_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy push_subscriptions_all on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notification_settings_all on public.notification_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notification_log_select on public.notification_log for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------- privilégios ----------------------------------------------------
revoke all on all tables    in schema public from anon;
revoke all on all functions in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete on public.notification_log from authenticated;
revoke execute on function public.create_transfer(uuid, uuid, uuid, numeric, date, text) from public;
revoke execute on function public.habit_streak(uuid, date) from public;
revoke execute on function public.search_all(text, integer) from public;
revoke execute on function public.accept_invite(uuid) from public;
grant  execute on function public.create_transfer(uuid, uuid, uuid, numeric, date, text) to authenticated;
grant  execute on function public.habit_streak(uuid, date) to authenticated;
grant  execute on function public.search_all(text, integer) to authenticated;
grant  execute on function public.accept_invite(uuid) to authenticated;
