-- Security hardening found in the pre-deploy audit (see docs/security.md).
--
-- 1. Memberships are only created by the households_add_owner trigger (the
--    creator becomes owner) and by accept_invite (the invitee accepts). Until now
--    an admin could insert any user id into their household, or point an existing
--    membership at another user, and then read that person's profile.
-- 2. Only the columns the app is meant to change can be updated, so ids and
--    ownership columns (household_members.user_id, households.created_by,
--    profiles.id) cannot be rewritten through the API.
-- 3. Notes: a member could take over another member's shared note (set author_id
--    to themselves and make it private). The author can no longer change, and only
--    the author can change who sees a note.
-- 4. anon (signed-out requests) gets nothing in public: no table, view or function,
--    now or in future migrations.

-- ---------- 1. memberships -------------------------------------------------
drop policy members_insert on public.household_members;

-- ---------- 2. column-level update privileges ------------------------------
revoke update on public.household_members from authenticated;
grant  update (role) on public.household_members to authenticated;

revoke update on public.households from authenticated;
grant  update (name, currency) on public.households to authenticated;

revoke update on public.profiles from authenticated;
grant  update (display_name, avatar_path, locale, timezone, default_household_id) on public.profiles to authenticated;

-- ---------- 3. notes --------------------------------------------------------
create function public.notes_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Requests without a user (service role, cron) are not limited here.
  if (select auth.uid()) is null then
    return new;
  end if;
  if new.author_id is distinct from old.author_id then
    raise exception 'The author of a note cannot be changed';
  end if;
  if new.visibility is distinct from old.visibility and old.author_id is distinct from (select auth.uid()) then
    raise exception 'Only the author can change who sees a note';
  end if;
  return new;
end;
$$;

create trigger notes_guard before update on public.notes
  for each row execute function public.notes_guard();

-- ---------- 4. nothing for anon ---------------------------------------------
revoke all on all tables    in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on all functions in schema public from anon, public;
-- Trigger functions run as triggers, and these helpers are used by policies and
-- other functions: authenticated keeps what it had before this migration.
grant execute on function public.is_member(uuid, public.member_role)                           to authenticated;
grant execute on function public.shares_household_with(uuid)                                   to authenticated;
grant execute on function public.create_transfer(uuid, uuid, uuid, numeric, date, text)        to authenticated;
grant execute on function public.habit_streak(uuid, date)                                      to authenticated;
grant execute on function public.search_all(text, integer)                                     to authenticated;
grant execute on function public.accept_invite(uuid)                                           to authenticated;
grant execute on function public.spending_by_category(uuid, date, date)                        to authenticated;
grant execute on function public.storage_household(text)                                       to authenticated;
grant execute on function public.add_period(date, public.frequency, integer)                   to authenticated;
grant execute on function public.normalize_locale(text)                                        to authenticated;

-- Future objects created by migrations (role postgres) are not granted to anon.
alter default privileges in schema public revoke all on tables    from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke all on functions from anon;
