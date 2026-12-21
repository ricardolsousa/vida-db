-- =====================================================================
-- Vida · Spending by category
--
-- Sum of a household's expenses between two dates, per top-level category:
-- subcategories count towards their parent (Restaurants → Food), as in
-- v_budget_progress. Transfers and income are left out. Expenses without a
-- category come back as one row with a null category_id and name.
--
-- The dates are computed by the app in the profile's time zone (the database
-- runs in UTC): p_from is inclusive, p_to exclusive.
-- security invoker: RLS applies, so only households the caller belongs to
-- return rows.
-- =====================================================================

create function public.spending_by_category(p_household uuid, p_from date, p_to date)
returns table (category_id uuid, name text, total numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(parent.id, c.id)     as category_id,
         coalesce(parent.name, c.name) as name,
         -sum(t.amount)                as total
  from public.transactions t
  left join public.categories c
         on c.id = t.category_id and c.household_id = t.household_id
  left join public.categories parent
         on parent.id = c.parent_id and parent.household_id = c.household_id
  where t.household_id = p_household
    and t.kind = 'expense'
    and t.occurred_on >= p_from
    and t.occurred_on <  p_to
  group by 1, 2
  order by total desc, name;
$$;

revoke execute on function public.spending_by_category(uuid, date, date) from public, anon;
grant execute on function public.spending_by_category(uuid, date, date) to authenticated;
