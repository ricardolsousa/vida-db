-- =====================================================================
-- Vida · Locale-aware sign-up and English database messages
--
--  * profiles.locale: English by default; only 'en' and 'pt-PT' are allowed.
--  * Sign-up reads the language the person signed up in (auth metadata
--    "locale", sent by the app) and creates the profile, the household name
--    and the default categories in that language.
--  * Error messages raised by functions are now in English (the app shows
--    its own translated messages).
--  * Existing households and categories are not changed: category names are
--    user data and stay in the language they were created in.
-- =====================================================================

-- ---------- profiles.locale ----------
alter table public.profiles alter column locale set default 'en';
alter table public.profiles
  add constraint profiles_locale_check check (locale in ('en', 'pt-PT'));

-- Maps any language tag to a supported locale: 'pt', 'pt-BR', 'pt-PT' -> 'pt-PT'; anything else -> 'en'.
create or replace function public.normalize_locale(tag text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when lower(coalesce(tag, '')) like 'pt%' then 'pt-PT' else 'en' end;
$$;

-- ---------- default categories in the sign-up language ----------
drop function public.seed_default_categories(uuid);

create function public.seed_default_categories(hid uuid, p_locale text default 'en')
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.categories (household_id, name, kind, icon, tone, entity_kind, sort_order)
  select hid,
         case when public.normalize_locale(p_locale) = 'pt-PT' then c.name_pt else c.name_en end,
         c.kind::public.category_kind, c.icon, c.tone, c.entity_kind::public.entity_kind, c.sort_order
  from (values
    ('Food',          'Alimentação',        'expense', 'coin',  'ok',    null,        1),
    ('Home',          'Casa',               'expense', 'home',  'blue',  'property',  2),
    ('Car',           'Carro',              'expense', 'car',   'amber', 'vehicle',   3),
    ('Pets',          'Animais',            'expense', 'paw',   'info',  'pet',       4),
    ('Health',        'Saúde',              'expense', 'heart', 'warn',  'person',    5),
    ('Leisure',       'Lazer',              'expense', 'plane', 'info',  'trip',      6),
    ('Subscriptions', 'Subscrições',        'expense', 'bolt',  'info',  null,        7),
    ('Education',     'Educação',           'expense', 'doc',   'blue',  null,        8),
    ('Other',         'Outros',             'expense', 'grid',  'ok',    null,        9),
    ('Salary',        'Salário',            'income',  'coin',  'ok',    null,       10),
    ('Other income',  'Outros rendimentos', 'income',  'coin',  'ok',    null,       11)
  ) as c(name_en, name_pt, kind, icon, tone, entity_kind, sort_order)
  on conflict do nothing;
$$;
revoke execute on function public.seed_default_categories(uuid, text) from public, anon, authenticated;

-- ---------- sign-up: profile + personal household + categories ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  hid uuid;
  nm  text := coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(coalesce(new.email, ''), '@', 1));
  loc text := public.normalize_locale(new.raw_user_meta_data ->> 'locale');
begin
  -- the households_add_owner trigger creates the owner membership
  insert into public.households (name, created_by)
  values (case when loc = 'pt-PT' then 'A minha casa' else 'My home' end, new.id)
  returning id into hid;
  insert into public.profiles (id, display_name, default_household_id, locale) values (new.id, nm, hid, loc);
  insert into public.notification_settings (user_id) values (new.id);
  perform public.seed_default_categories(hid, loc);
  return new;
end;
$$;

-- ---------- English error messages ----------
-- Same behaviour as in 0002_finance; only the messages change.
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
    raise exception 'The transfer amount must be positive';
  end if;
  if p_from = p_to then
    raise exception 'The source and destination accounts must be different';
  end if;

  insert into public.transactions (household_id, account_id, kind, amount, occurred_on, transfer_id, description)
  values (p_household, p_from, 'transfer', -p_amount, p_on, tid, p_note),
         (p_household, p_to,   'transfer',  p_amount, p_on, tid, p_note);

  return tid;
end;
$$;

-- Same behaviour as in 0005_views_rls; only the messages change.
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
    raise exception 'Not signed in';
  end if;

  select * into inv from public.household_invites where token = p_token for update;
  if not found or inv.accepted_at is not null or inv.expires_at < now() then
    raise exception 'Invalid or expired invite';
  end if;
  if lower(inv.email) <> mail then
    raise exception 'This invite is for a different email';
  end if;

  insert into public.household_members (household_id, user_id, role)
  values (inv.household_id, (select auth.uid()), inv.role)
  on conflict (household_id, user_id) do nothing;

  update public.household_invites set accepted_at = now() where id = inv.id;
  return inv.household_id;
end;
$$;
