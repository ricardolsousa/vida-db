-- =====================================================================
-- Vida · 0004 · Vida: lembretes, carros, medições, saúde, documentos
--
-- Tudo aponta para `entities` (carro, animal, casa, pessoa...), por isso a
-- ficha de cada coisa reúne lembretes, despesas, documentos e histórico.
-- =====================================================================

-- Lembretes genéricos: inspeção, seguro, IUC, vacina, consulta, garantia,
-- validade de documento, aniversário. Alimentam o bloco "Precisa de atenção".
create table public.reminders (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households (id) on delete cascade,
  entity_id          uuid,
  category           public.reminder_category not null default 'other',
  title              text not null check (length(trim(title)) > 0),
  notes              text,
  due_on             date not null,
  due_time           time,
  remind_days_before smallint not null default 7 check (remind_days_before >= 0),
  repeat_frequency   public.frequency,
  repeat_interval    smallint not null default 1 check (repeat_interval > 0),
  snoozed_until      date,
  completed_at       timestamptz,
  created_by         uuid default auth.uid() references auth.users (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (id, household_id),
  foreign key (entity_id, household_id) references public.entities (id, household_id) on delete cascade
);
create index reminders_open_due_idx on public.reminders (household_id, due_on) where completed_at is null;
create index reminders_entity_idx   on public.reminders (entity_id) where entity_id is not null;

create or replace function public.reminders_spawn_next()
returns trigger
language plpgsql
as $$
begin
  if new.completed_at is not null
     and old.completed_at is null
     and new.repeat_frequency is not null then
    insert into public.reminders (
      household_id, entity_id, category, title, notes, due_on, due_time,
      remind_days_before, repeat_frequency, repeat_interval
    ) values (
      new.household_id, new.entity_id, new.category, new.title, new.notes,
      public.add_period(new.due_on, new.repeat_frequency, new.repeat_interval), new.due_time,
      new.remind_days_before, new.repeat_frequency, new.repeat_interval
    );
  end if;
  return new;
end;
$$;

create trigger reminders_spawn_next
  after update of completed_at on public.reminders
  for each row execute function public.reminders_spawn_next();

-- ---------- carros: abastecimentos ------------------------------------
create table public.vehicle_fuel_logs (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households (id) on delete cascade,
  entity_id       uuid not null,
  filled_on       date not null default current_date,
  odometer_km     integer not null check (odometer_km >= 0),
  liters          numeric(7,2) not null check (liters > 0),
  total_cost      numeric(10,2) not null check (total_cost >= 0),
  price_per_liter numeric(7,3) generated always as (round(total_cost / liters, 3)) stored,
  full_tank       boolean not null default true,
  station         text,
  transaction_id  uuid,                                                -- a despesa correspondente em Finanças
  notes           text,
  created_by      uuid default auth.uid() references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (entity_id, odometer_km),
  foreign key (entity_id,      household_id) references public.entities     (id, household_id) on delete cascade,
  foreign key (transaction_id, household_id) references public.transactions (id, household_id) on delete set null (transaction_id)
);
create index vehicle_fuel_entity_idx on public.vehicle_fuel_logs (entity_id, odometer_km desc);

-- ---------- medições (peso do animal, tensão, sono, ...) --------------
create table public.measurements (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  entity_id    uuid not null,
  metric       text not null check (metric ~ '^[a-z][a-z0-9_]*$'),     -- weight_kg, bp_systolic, bp_diastolic, sleep_hours, heart_rate
  value        numeric(10,2) not null,
  unit         text,
  measured_at  timestamptz not null default now(),
  notes        text,
  created_by   uuid default auth.uid() references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  foreign key (entity_id, household_id) references public.entities (id, household_id) on delete cascade
);
create index measurements_entity_metric_idx on public.measurements (entity_id, metric, measured_at desc);

-- ---------- saúde: medicação e histórico ------------------------------
create table public.medications (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  entity_id    uuid not null,                                          -- pessoa ou animal
  name         text not null check (length(trim(name)) > 0),
  dosage       text,
  times        time[] not null default '{}',
  days_of_week smallint[] not null default '{1,2,3,4,5,6,7}',
  starts_on    date not null default current_date,
  ends_on      date,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, household_id),
  foreign key (entity_id, household_id) references public.entities (id, household_id) on delete cascade
);
create index medications_entity_idx on public.medications (entity_id);

create table public.medication_logs (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households (id) on delete cascade,
  medication_id uuid not null,
  scheduled_for timestamptz not null,
  taken_at      timestamptz,
  skipped       boolean not null default false,
  unique (medication_id, scheduled_for),
  foreign key (medication_id, household_id) references public.medications (id, household_id) on delete cascade
);

create table public.health_events (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  entity_id      uuid not null,
  kind           public.health_event_kind not null,
  name           text not null check (length(trim(name)) > 0),         -- "Vacina da raiva"
  done_on        date not null default current_date,
  next_due_on    date,                                                 -- se preenchido, nasce um lembrete
  provider       text,
  cost           numeric(10,2) check (cost >= 0),
  notes          text,
  reminder_id    uuid,
  transaction_id uuid,
  created_by     uuid default auth.uid() references auth.users (id) on delete set null,
  created_at     timestamptz not null default now(),
  foreign key (entity_id,      household_id) references public.entities     (id, household_id) on delete cascade,
  foreign key (reminder_id,    household_id) references public.reminders    (id, household_id) on delete set null (reminder_id),
  foreign key (transaction_id, household_id) references public.transactions (id, household_id) on delete set null (transaction_id)
);
create index health_events_entity_idx on public.health_events (entity_id, done_on desc);

-- Ao registar uma vacina com próxima data, cria o lembrete automaticamente.
create or replace function public.health_events_make_reminder()
returns trigger
language plpgsql
as $$
declare
  rid uuid;
begin
  if new.next_due_on is not null and new.reminder_id is null then
    insert into public.reminders (household_id, entity_id, category, title, due_on, remind_days_before)
    values (
      new.household_id,
      new.entity_id,
      case when new.kind in ('vaccine', 'dewormer') then 'vaccine'::public.reminder_category
           else 'appointment'::public.reminder_category end,
      new.name,
      new.next_due_on,
      14
    )
    returning id into rid;
    new.reminder_id := rid;
  end if;
  return new;
end;
$$;

create trigger health_events_make_reminder
  before insert on public.health_events
  for each row execute function public.health_events_make_reminder();

-- ---------- documentos -------------------------------------------------
-- O ficheiro vive no Storage (bucket privado "documents"), no caminho
-- <household_id>/<qualquer coisa>. Aqui ficam os metadados.
create table public.documents (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households (id) on delete cascade,
  entity_id          uuid,
  title              text not null check (length(trim(title)) > 0),
  kind               public.document_kind not null default 'other',
  storage_path       text not null unique,
  mime_type          text,
  size_bytes         bigint check (size_bytes >= 0),
  issued_on          date,
  expires_on         date,
  remind_days_before smallint not null default 30 check (remind_days_before >= 0),
  tags               text[] not null default '{}',
  notes              text,
  transaction_id     uuid,                                             -- fatura ligada a um movimento
  created_by         uuid default auth.uid() references auth.users (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (id, household_id),
  check (storage_path like household_id::text || '/%'),
  foreign key (entity_id,      household_id) references public.entities     (id, household_id) on delete set null (entity_id),
  foreign key (transaction_id, household_id) references public.transactions (id, household_id) on delete set null (transaction_id)
);
create index documents_household_idx on public.documents (household_id, created_at desc);
create index documents_expiry_idx    on public.documents (household_id, expires_on) where expires_on is not null;
create index documents_entity_idx    on public.documents (entity_id) where entity_id is not null;
create index documents_tags_idx      on public.documents using gin (tags);
create index documents_title_trgm_idx on public.documents using gin (title extensions.gin_trgm_ops);

-- ---------- Storage ----------------------------------------------------
insert into storage.buckets (id, name, public) values
  ('documents', 'documents', false),
  ('photos',    'photos',    false)
on conflict (id) do nothing;

-- Primeiro segmento do caminho = household_id. Devolve null se não for um UUID.
create or replace function public.storage_household(object_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when (storage.foldername(object_name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then ((storage.foldername(object_name))[1])::uuid
  end
$$;

create policy "vida_storage_select" on storage.objects for select to authenticated
  using (bucket_id in ('documents', 'photos') and public.is_member(public.storage_household(name)));
create policy "vida_storage_insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('documents', 'photos') and public.is_member(public.storage_household(name), 'member'));
create policy "vida_storage_update" on storage.objects for update to authenticated
  using      (bucket_id in ('documents', 'photos') and public.is_member(public.storage_household(name), 'member'))
  with check (bucket_id in ('documents', 'photos') and public.is_member(public.storage_household(name), 'member'));
create policy "vida_storage_delete" on storage.objects for delete to authenticated
  using (bucket_id in ('documents', 'photos') and public.is_member(public.storage_household(name), 'member'));
