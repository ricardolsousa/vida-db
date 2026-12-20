-- =====================================================================
-- Vida · 0003 · Tarefas, hábitos, notas e cofre
--
--  * task_lists / tasks: partilhados no agregado (inclui a lista de compras).
--  * habits / habit_logs: PESSOAIS (user_id), cada pessoa tem os seus.
--  * notes: privadas ou partilhadas com o agregado.
--  * vault_*: cofre privado com encriptação no cliente (o servidor nunca vê
--    o conteúdo, só texto cifrado).
-- =====================================================================

create table public.task_lists (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name         text not null check (length(trim(name)) > 0),
  kind         public.task_list_kind not null default 'tasks',
  tone         text check (tone in ('ok', 'warn', 'info', 'amber', 'blue')),
  entity_id    uuid,                                                   -- lista ligada a um carro, casa, viagem...
  sort_order   integer not null default 0,
  archived_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, household_id),
  foreign key (entity_id, household_id) references public.entities (id, household_id) on delete set null (entity_id)
);

create table public.tasks (
  id                    uuid primary key default gen_random_uuid(),
  household_id          uuid not null references public.households (id) on delete cascade,
  list_id               uuid,                                          -- null = caixa de entrada
  parent_id             uuid,                                          -- subtarefas
  title                 text not null check (length(trim(title)) > 0),
  notes                 text,
  priority              public.priority not null default 'medium',
  due_on                date,
  due_time              time,
  remind_minutes_before integer check (remind_minutes_before >= 0),
  repeat_frequency      public.frequency,                              -- tarefa repetida: ao concluir, nasce a seguinte
  repeat_interval       smallint not null default 1 check (repeat_interval > 0),
  section               text,                                          -- compras: "Frutas e legumes"
  quantity              text,                                          -- compras: "1 kg"
  assignee_id           uuid references auth.users (id) on delete set null,
  entity_id             uuid,
  sort_order            double precision not null default 0,
  completed_at          timestamptz,
  completed_by          uuid references auth.users (id) on delete set null,
  created_by            uuid default auth.uid() references auth.users (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (id, household_id),
  foreign key (list_id,   household_id) references public.task_lists (id, household_id) on delete set null (list_id),
  foreign key (parent_id, household_id) references public.tasks      (id, household_id) on delete cascade,
  foreign key (entity_id, household_id) references public.entities   (id, household_id) on delete set null (entity_id)
);
create index tasks_open_due_idx on public.tasks (household_id, due_on) where completed_at is null;
create index tasks_list_idx     on public.tasks (list_id, sort_order);
create index tasks_parent_idx   on public.tasks (parent_id) where parent_id is not null;
create index tasks_title_trgm_idx on public.tasks using gin (title extensions.gin_trgm_ops);

-- Ao concluir uma tarefa repetida, cria a próxima ocorrência.
-- (As subtarefas não são copiadas.)
create or replace function public.tasks_spawn_next()
returns trigger
language plpgsql
as $$
begin
  if new.completed_at is not null
     and old.completed_at is null
     and new.repeat_frequency is not null
     and new.due_on is not null then
    insert into public.tasks (
      household_id, list_id, parent_id, title, notes, priority, due_on, due_time,
      remind_minutes_before, repeat_frequency, repeat_interval, section, quantity,
      assignee_id, entity_id, sort_order
    ) values (
      new.household_id, new.list_id, new.parent_id, new.title, new.notes, new.priority,
      public.add_period(new.due_on, new.repeat_frequency, new.repeat_interval), new.due_time,
      new.remind_minutes_before, new.repeat_frequency, new.repeat_interval, new.section, new.quantity,
      new.assignee_id, new.entity_id, new.sort_order
    );
  end if;
  return new;
end;
$$;

create trigger tasks_spawn_next
  after update of completed_at on public.tasks
  for each row execute function public.tasks_spawn_next();

-- ---------- hábitos (pessoais) -----------------------------------------
create table public.habits (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name           text not null check (length(trim(name)) > 0),
  icon           text,
  tone           text check (tone in ('ok', 'warn', 'info', 'amber', 'blue')),
  target_per_day smallint not null default 1 check (target_per_day > 0),
  days_of_week   smallint[] not null default '{1,2,3,4,5,6,7}',        -- ISO: 1 = segunda ... 7 = domingo
  reminder_times time[] not null default '{}',
  starts_on      date not null default current_date,
  archived_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (id, user_id),
  check (days_of_week <@ array[1,2,3,4,5,6,7]::smallint[] and cardinality(days_of_week) > 0)
);
create index habits_user_idx on public.habits (user_id) where archived_at is null;

create table public.habit_logs (
  habit_id uuid not null,
  user_id  uuid not null default auth.uid(),
  log_date date not null default current_date,
  times    smallint not null default 1 check (times > 0),
  primary key (habit_id, log_date),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
create index habit_logs_user_date_idx on public.habit_logs (user_id, log_date desc);

-- Sequência atual: dias agendados consecutivos cumpridos, a contar de hoje para
-- trás. Se hoje ainda não foi cumprido não quebra a sequência.
create or replace function public.habit_streak(p_habit uuid, p_as_of date default current_date)
returns integer
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  h      public.habits;
  d      date := p_as_of;
  streak integer := 0;
  done   boolean;
  i      integer := 0;
begin
  select * into h from public.habits where id = p_habit;
  if not found then
    return 0;
  end if;

  while i < 1000 and d >= h.starts_on loop
    if extract(isodow from d)::smallint = any (h.days_of_week) then
      select coalesce(sum(l.times), 0) >= h.target_per_day
        into done
        from public.habit_logs l
       where l.habit_id = p_habit and l.log_date = d;

      if done then
        streak := streak + 1;
      elsif d <> p_as_of then
        exit;
      end if;
    end if;
    d := d - 1;
    i := i + 1;
  end loop;

  return streak;
end;
$$;

-- ---------- notas ------------------------------------------------------
create table public.notes (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  author_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null default '',
  body         text not null default '',
  tags         text[] not null default '{}',
  pinned       boolean not null default false,
  visibility   public.note_visibility not null default 'private',
  entity_id    uuid,
  search       tsvector generated always as (
                 setweight(to_tsvector('portuguese'::regconfig, coalesce(title, '')), 'A') ||
                 setweight(to_tsvector('portuguese'::regconfig, coalesce(body,  '')), 'B')
               ) stored,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  foreign key (entity_id, household_id) references public.entities (id, household_id) on delete set null (entity_id)
);
create index notes_household_idx on public.notes (household_id, pinned desc, updated_at desc);
create index notes_search_idx    on public.notes using gin (search);
create index notes_tags_idx      on public.notes using gin (tags);
create index notes_title_trgm_idx on public.notes using gin (title extensions.gin_trgm_ops);

-- ---------- cofre privado (zero-knowledge) ----------------------------
-- O cliente deriva uma chave do PIN (PBKDF2/Argon2 com kdf_salt), usa-a para
-- cifrar uma chave aleatória (wrapped_key) e cifra cada item com AES-GCM.
-- O servidor guarda apenas texto cifrado, IVs e metadados.
create table public.vault_settings (
  user_id     uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  kdf_salt    text not null,
  kdf_params  jsonb not null default '{}'::jsonb,
  wrapped_key text not null,
  key_check   text not null,                                           -- valor cifrado para validar o PIN no cliente
  version     smallint not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.vault_items (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ciphertext text not null,                                            -- título e corpo cifrados juntos
  iv         text not null,
  version    smallint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index vault_items_user_idx on public.vault_items (user_id, updated_at desc);
