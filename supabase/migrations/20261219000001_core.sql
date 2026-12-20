-- =====================================================================
-- Vida · 0001 · Núcleo
-- Extensões, tipos, utilitários, perfis, agregados familiares, entidades
--
-- Ideia central: os dados pertencem a um AGREGADO FAMILIAR (household), não
-- a um utilizador. Cada pessoa ganha um agregado pessoal ao registar-se, e
-- pode convidar outras para partilhar. Todas as tabelas de dados partilhados
-- têm household_id e são protegidas por RLS através de is_member().
-- =====================================================================

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------- tipos ----------------------------------------------------
-- A ordem de member_role importa: owner < admin < member < viewer.
create type public.member_role        as enum ('owner', 'admin', 'member', 'viewer');
create type public.entity_kind        as enum ('property', 'vehicle', 'pet', 'person', 'appliance', 'trip');
create type public.account_type       as enum ('checking', 'savings', 'credit_card', 'cash', 'investment');
create type public.category_kind      as enum ('expense', 'income');
create type public.txn_kind           as enum ('expense', 'income', 'transfer');
create type public.recurring_kind     as enum ('subscription', 'bill', 'installment', 'income');
create type public.frequency          as enum ('daily', 'weekly', 'monthly', 'quarterly', 'yearly');
create type public.debt_direction     as enum ('i_owe', 'owed_to_me');
create type public.task_list_kind     as enum ('tasks', 'shopping', 'packing');
create type public.priority           as enum ('low', 'medium', 'high');
create type public.note_visibility    as enum ('private', 'household');
create type public.reminder_category  as enum ('inspection', 'insurance', 'tax', 'maintenance', 'warranty', 'vaccine', 'appointment', 'document', 'birthday', 'other');
create type public.document_kind      as enum ('invoice', 'contract', 'policy', 'id_document', 'warranty', 'manual', 'medical', 'other');
create type public.health_event_kind  as enum ('vaccine', 'dewormer', 'checkup', 'exam', 'procedure', 'other');

-- ---------- utilitários ----------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Soma uma unidade de tempo a uma data. Meses curtos ficam no último dia
-- (31 jan + 1 mês = 28 fev).
create or replace function public.add_period(d date, f public.frequency, n integer default 1)
returns date
language sql
immutable
as $$
  select case f
    when 'daily'     then d + n
    when 'weekly'    then d + 7 * n
    when 'monthly'   then (d + make_interval(months => n))::date
    when 'quarterly' then (d + make_interval(months => 3 * n))::date
    when 'yearly'    then (d + make_interval(years => n))::date
  end
$$;

-- ---------- perfis ---------------------------------------------------
create table public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  display_name         text not null default '',
  avatar_path          text,
  locale               text not null default 'pt-PT',
  timezone             text not null default 'Europe/Lisbon',
  default_household_id uuid,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- ---------- agregados familiares ------------------------------------
create table public.households (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) > 0),
  currency   char(3) not null default 'EUR',   -- uma moeda por agregado
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_default_household_fk
  foreign key (default_household_id) references public.households (id) on delete set null;

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         public.member_role not null default 'member',
  joined_at    timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index household_members_user_idx on public.household_members (user_id);

create table public.household_invites (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  email        text not null,
  role         public.member_role not null default 'member' check (role <> 'owner'),
  token        uuid not null unique default gen_random_uuid(),
  invited_by   uuid default auth.uid() references auth.users (id) on delete set null,
  expires_at   timestamptz not null default now() + interval '7 days',
  accepted_at  timestamptz,
  created_at   timestamptz not null default now()
);
create index household_invites_household_idx on public.household_invites (household_id);

-- O criador de um agregado torna-se o proprietário.
create or replace function public.households_add_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.household_members (household_id, user_id, role)
    values (new.id, new.created_by, 'owner')
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger households_add_owner
  after insert on public.households
  for each row execute function public.households_add_owner();

-- ---------- funções de pertença (usadas em todas as políticas RLS) ----
-- is_member(hid)            -> qualquer papel (leitura)
-- is_member(hid, 'member')  -> member, admin ou owner (escrita)
-- is_member(hid, 'admin')   -> admin ou owner (gestão)
create or replace function public.is_member(hid uuid, min_role public.member_role default 'viewer')
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members m
    where m.household_id = hid
      and m.user_id = (select auth.uid())
      and m.role <= min_role
  );
$$;

create or replace function public.shares_household_with(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members a
    join public.household_members b on b.household_id = a.household_id
    where a.user_id = (select auth.uid())
      and b.user_id = other
  );
$$;

revoke execute on function public.is_member(uuid, public.member_role) from public, anon;
revoke execute on function public.shares_household_with(uuid) from public, anon;
grant  execute on function public.is_member(uuid, public.member_role) to authenticated;
grant  execute on function public.shares_household_with(uuid) to authenticated;

-- ---------- entidades (casa, carro, animal, pessoa, eletrodoméstico, viagem)
-- Tabela genérica: o que é específico de cada tipo fica em `attributes`.
--   property  : { "address": "...", "ownership": "owned|rented", "area_m2": 84 }
--   vehicle   : { "plate": "12-AB-34", "make": "VW", "model": "Polo", "year": 2019, "fuel": "gasolina" }
--   pet       : { "species": "dog", "breed": "Labrador", "birth_date": "2022-03-01", "chip": "..." }
--   person    : { "birth_date": "1990-05-04", "sizes": { "shoe": 38 }, "gift_ideas": [] }
--   appliance : { "brand": "...", "purchased_on": "2024-03-12", "warranty_until": "2027-03-12", "price": 450 }
--   trip      : { "destination": "Lisboa", "starts_on": "2027-03-14", "ends_on": "2027-03-17", "budget": 600 }
create table public.entities (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  kind         public.entity_kind not null,
  name         text not null check (length(trim(name)) > 0),
  subtitle     text,
  attributes   jsonb not null default '{}'::jsonb check (jsonb_typeof(attributes) = 'object'),
  photo_path   text,
  archived_at  timestamptz,
  created_by   uuid default auth.uid() references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, household_id)      -- permite chaves estrangeiras compostas (isolamento entre agregados)
);
create index entities_household_kind_idx on public.entities (household_id, kind) where archived_at is null;
create index entities_name_trgm_idx on public.entities using gin (name extensions.gin_trgm_ops);
