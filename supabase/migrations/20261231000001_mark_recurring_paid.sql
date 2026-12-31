-- =====================================================================
-- Vida · Mark a recurring payment as paid (Finance → Payments)
--
-- One call does both steps, so they can't half-happen: create the
-- transaction (an expense, or income for kind 'income', with the item's
-- category, thing and name) and move next_due_on one period on.
--
-- p_due is the due date the person saw. If the item has moved on since
-- (a double tap, or someone else in the household paid it), nothing is
-- created and the call fails with SQLSTATE 'VR001'.
--
-- security invoker: RLS applies, so only members (not viewers) of the
-- item's household can do it, and the account must be theirs (composite FK).
-- =====================================================================

create or replace function public.mark_recurring_paid(
  p_id      uuid,
  p_due     date,
  p_amount  numeric,
  p_on      date,
  p_account uuid
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r   public.recurring_items;
  tid uuid;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'The amount must be positive' using errcode = 'check_violation';
  end if;

  select * into r from public.recurring_items where id = p_id for update;
  if not found then
    raise exception 'Payment not found' using errcode = 'no_data_found';
  end if;
  if r.next_due_on <> p_due then
    raise exception 'This payment was already marked' using errcode = 'VR001';
  end if;

  insert into public.transactions
    (household_id, account_id, kind, amount, occurred_on, category_id, entity_id, recurring_id, description)
  values
    (r.household_id, p_account,
     case when r.kind = 'income' then 'income'::public.txn_kind else 'expense'::public.txn_kind end,
     case when r.kind = 'income' then p_amount else -p_amount end,
     p_on, r.category_id, r.entity_id, r.id, r.name)
  returning id into tid;

  update public.recurring_items
     set next_due_on = public.add_period(r.next_due_on, r.frequency, r.interval_count)
   where id = r.id;

  return tid;
end;
$$;

revoke execute on function public.mark_recurring_paid(uuid, date, numeric, date, uuid) from public, anon;
grant  execute on function public.mark_recurring_paid(uuid, date, numeric, date, uuid) to authenticated;
