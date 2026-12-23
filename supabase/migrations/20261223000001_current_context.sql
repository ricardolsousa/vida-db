-- One round trip for what every screen needs: the signed-in user's active household,
-- time zone and name. PostgREST validates the session token on every request and
-- auth.uid() comes from that token, so no separate getUser() call is needed to read it.
create function public.current_context()
returns table (user_id uuid, household_id uuid, timezone text, display_name text)
language sql
stable
security invoker
set search_path = ''
as $$
  select p.id, p.default_household_id, p.timezone, p.display_name
  from public.profiles p
  where p.id = (select auth.uid());
$$;

revoke execute on function public.current_context() from public, anon;
grant execute on function public.current_context() to authenticated;
