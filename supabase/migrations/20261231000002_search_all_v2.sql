-- =====================================================================
-- Vida · Global search, second version (the Search tab)
--
-- Replaces search_all(q, lim) from 20261219000005:
--   * accents and case don't matter ("agua" finds "Água"), via unaccent;
--   * more kinds: transactions and recurring payments (by text or by amount:
--     "48,70" finds every 48.70 € one), tasks, shopping items, notes (title,
--     text and tags), open reminders, savings and personal goals, things
--     (cars, animals…) and accounts;
--   * at most `per_kind` results of each kind, so a long list of transactions
--     can't push everything else out; within a kind, titles that start with
--     the text come first, then the latest date.
-- The return type changes, so the old function is dropped first.
--
-- security invoker: RLS decides what each person sees (their household;
-- other people's private notes and personal goals never show up).
-- =====================================================================

create extension if not exists unaccent with schema extensions;  -- unaccent('extensions.unaccent', x): dictionary named, as search_path is empty

drop function if exists public.search_all(text, integer);

create function public.search_all(q text, per_kind integer default 5)
returns table (kind text, id uuid, title text, snippet text, amount numeric, on_date date, extra text)
language sql
stable
security invoker
set search_path = ''
as $$
  with p as (
    select
      lower(extensions.unaccent('extensions.unaccent', trim(q))) as nq,
      '%' || replace(replace(replace(lower(extensions.unaccent('extensions.unaccent', trim(q))), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pat,
      -- "48", "48,70", "48.7 €" → 48.70; anything else → null
      case when trim(q) ~ '^[0-9]{1,9}([.,][0-9]{1,2})?\s*€?$'
           then replace(regexp_replace(trim(q), '[^0-9,.]', '', 'g'), ',', '.')::numeric end as amt
  ),
  hits as (
    -- transactions: merchant or description, or the exact amount (either sign)
    select 'transaction'::text as kind, x.id, coalesce(x.merchant, x.description, c.name) as title, a.name as snippet,
           x.amount, x.occurred_on as on_date, x.kind::text as extra
      from public.transactions x
      join public.accounts a on a.id = x.account_id
      left join public.categories c on c.id = x.category_id
      cross join p
     where lower(extensions.unaccent('extensions.unaccent', coalesce(x.merchant, ''))) like p.pat
        or lower(extensions.unaccent('extensions.unaccent', coalesce(x.description, ''))) like p.pat
        or abs(x.amount) = p.amt
    union all
    select 'payment', r.id, r.name, a.name, r.amount, r.next_due_on, r.kind::text
      from public.recurring_items r
      left join public.accounts a on a.id = r.account_id
      cross join p
     where lower(extensions.unaccent('extensions.unaccent', r.name)) like p.pat or r.amount = p.amt
    union all
    -- tasks (not subtasks, not shopping items): title or notes; done ones say so
    select 'task', t.id, t.title, t.notes, null, t.due_on, case when t.completed_at is null then null else 'done' end
      from public.tasks t
      left join public.task_lists l on l.id = t.list_id
      cross join p
     where t.parent_id is null
       and (l.kind is null or l.kind <> 'shopping')
       and (lower(extensions.unaccent('extensions.unaccent', t.title)) like p.pat or lower(extensions.unaccent('extensions.unaccent', coalesce(t.notes, ''))) like p.pat)
    union all
    -- shopping items still to buy
    select 'shopping', t.id, t.title, t.quantity, null, null, null
      from public.tasks t
      join public.task_lists l on l.id = t.list_id and l.kind = 'shopping'
      cross join p
     where t.completed_at is null and lower(extensions.unaccent('extensions.unaccent', t.title)) like p.pat
    union all
    -- notes: title, text or a tag; the snippet is the text around the match
    select 'note', n.id, nullif(n.title, ''),
           case when strpos(lower(extensions.unaccent('extensions.unaccent', n.body)), p.nq) > 0
                then substr(n.body, greatest(1, strpos(lower(extensions.unaccent('extensions.unaccent', n.body)), p.nq) - 30), 110)
                else left(n.body, 110) end,
           null, n.updated_at::date, null
      from public.notes n
      cross join p
     where lower(extensions.unaccent('extensions.unaccent', n.title)) like p.pat
        or lower(extensions.unaccent('extensions.unaccent', n.body)) like p.pat
        or lower(extensions.unaccent('extensions.unaccent', array_to_string(n.tags, ' '))) like p.pat
    union all
    -- open reminders: title, notes or the thing they belong to ("polo" finds its inspection)
    select 'reminder', m.id, m.title, e.name, null, m.due_on, m.category::text
      from public.reminders m
      left join public.entities e on e.id = m.entity_id
      cross join p
     where m.completed_at is null
       and (lower(extensions.unaccent('extensions.unaccent', m.title)) like p.pat
            or lower(extensions.unaccent('extensions.unaccent', coalesce(m.notes, ''))) like p.pat
            or lower(extensions.unaccent('extensions.unaccent', coalesce(e.name, ''))) like p.pat)
    union all
    select 'goal', g.id, g.name, null, g.target_amount, g.target_date, null
      from public.savings_goals g
      cross join p
     where g.archived_at is null and lower(extensions.unaccent('extensions.unaccent', g.name)) like p.pat
    union all
    select 'personal_goal', g.id, g.title, g.unit, g.target_value, g.target_date, null
      from public.personal_goals g
      cross join p
     where g.archived_at is null and lower(extensions.unaccent('extensions.unaccent', g.title)) like p.pat
    union all
    select 'entity', e.id, e.name, e.subtitle, null, null, e.kind::text
      from public.entities e
      cross join p
     where e.archived_at is null and lower(extensions.unaccent('extensions.unaccent', e.name)) like p.pat
    union all
    select 'account', a.id, a.name, a.institution, null, null, a.type::text
      from public.accounts a
      cross join p
     where a.archived_at is null
       and (lower(extensions.unaccent('extensions.unaccent', a.name)) like p.pat or lower(extensions.unaccent('extensions.unaccent', coalesce(a.institution, ''))) like p.pat)
  ),
  ranked as (
    select h.*,
           row_number() over (
             partition by h.kind
             order by (lower(extensions.unaccent('extensions.unaccent', coalesce(h.title, ''))) like (select nq from p) || '%') desc,
                      h.on_date desc nulls last,
                      h.title
           ) as rn
      from hits h
  )
  select kind, id, title, snippet, amount, on_date, extra
    from ranked
   where rn <= greatest(1, least(per_kind, 20))
     and (length(trim(q)) >= 2 or (select amt from p) is not null)
   order by kind, rn;
$$;

revoke execute on function public.search_all(text, integer) from public, anon;
grant  execute on function public.search_all(text, integer) to authenticated;
