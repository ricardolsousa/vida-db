-- =====================================================================
-- Vida · Personal goals (Life → Goals)
--
-- Goals without money, measured by a number and a unit: "read 12 books",
-- "run 500 km". Personal like habits: each person only sees their own
-- (user_id = auth.uid()), whatever household they're in. Progress is a log
-- of amounts (negative fixes a mistake); the goal is reached when the sum
-- meets the target.
-- =====================================================================

create table public.personal_goals (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null check (length(trim(title)) between 1 and 80),
  target_value numeric(12,2) not null check (target_value > 0),
  unit         text not null check (length(trim(unit)) between 1 and 20),
  target_date  date,
  archived_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, user_id)
);

create table public.personal_goal_logs (
  id         uuid primary key default gen_random_uuid(),
  goal_id    uuid not null,
  user_id    uuid not null default auth.uid(),
  amount     numeric(12,2) not null check (amount <> 0),
  logged_on  date not null default current_date,
  created_at timestamptz not null default now(),
  -- A log can only point at a goal of the same person.
  foreign key (goal_id, user_id) references public.personal_goals (id, user_id) on delete cascade
);
create index personal_goal_logs_goal_idx on public.personal_goal_logs (goal_id, logged_on desc);

create trigger set_updated_at before update on public.personal_goals
  for each row execute function public.set_updated_at();

alter table public.personal_goals     enable row level security;
alter table public.personal_goal_logs enable row level security;

create policy personal_goals_all on public.personal_goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy personal_goal_logs_all on public.personal_goal_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- What has been done per goal. security_invoker: RLS applies, so only the caller's goals.
create view public.v_personal_goal_progress with (security_invoker = true) as
select g.id as goal_id,
       g.user_id,
       coalesce(sum(l.amount), 0) as done
from public.personal_goals g
left join public.personal_goal_logs l on l.goal_id = g.id
group by g.id;

-- Signed-out requests get nothing (new objects are granted to anon by default).
revoke all on public.personal_goals, public.personal_goal_logs, public.v_personal_goal_progress from anon;
