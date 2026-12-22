-- Read-only security check. Run it in the Supabase SQL editor (or psql) against
-- the remote project after `supabase db push --linked`.
-- Every query should return NO rows. Any row is something to fix.
-- See docs/security.md.

-- 1. Tables in public without row level security
select 'table without RLS' as problem, c.relname as object
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity

union all
-- 2. Tables with RLS but no policy at all (nobody but the service role can use them)
select 'RLS on but no policy', c.relname
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relrowsecurity
  and c.relname not in ('notification_log')          -- read-only for users on purpose (has a select policy)
  and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)

union all
-- 3. Views that do not apply the caller's RLS
select 'view without security_invoker', c.relname
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'v'
  and not coalesce(c.reloptions @> array['security_invoker=true'], false)

union all
-- 4. Anything in public that signed-out requests (anon) can read, write or call
select 'anon can use table/view', c.relname
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm')
  and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('anon', c.oid, 'insert')
    or has_table_privilege('anon', c.oid, 'update') or has_table_privilege('anon', c.oid, 'delete'))
union all
select 'anon can call function', p.proname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
  and p.prorettype <> 'event_trigger'::regtype      -- cannot be called directly (see 6)

union all
-- 5. security definer functions without a fixed search_path
select 'security definer without search_path', p.proname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef
  and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')

union all
-- 6. security definer functions that signed-in users can call directly (expected: only these three)
select 'unexpected security definer callable by users', p.proname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute')
  and p.proname not in ('is_member', 'shares_household_with', 'accept_invite')
  -- Trigger and event trigger functions cannot be called directly. Supabase creates
  -- public.rls_auto_enable() (an event trigger that turns RLS on for new tables)
  -- when "automatic RLS" is chosen for the project.
  and p.prorettype not in ('trigger'::regtype, 'event_trigger'::regtype)

union all
-- 7. Public storage buckets (files must only be reachable through RLS)
select 'public storage bucket', b.id
from storage.buckets b
where b.public

union all
-- 8. The hardening migration is applied: no manual membership inserts
select 'members_insert policy still exists', policyname
from pg_policies
where schemaname = 'public' and tablename = 'household_members' and policyname = 'members_insert';
