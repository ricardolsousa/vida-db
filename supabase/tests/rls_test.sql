\set ON_ERROR_STOP on
-- helper: run as an authenticated user
create function pg_temp.as_user(u uuid, mail text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', u::text, false);
  perform set_config('request.jwt.claim.email', mail, false);
end $$;
create table public._t (name text, ok boolean);
grant all on public._t to authenticated, anon;
create function public._assert(n text, c boolean) returns void language plpgsql as $$
begin insert into public._t values (n, coalesce(c,false)); if not coalesce(c,false) then raise warning 'FAILED: %', n; end if; end $$;
grant execute on function public._assert(text, boolean) to authenticated, anon;

insert into auth.users (id, email, raw_user_meta_data) values
 ('aaaaaaaa-0000-0000-0000-000000000001','ana@x.pt','{"name":"Ana"}'),
 ('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt','{}');

-- 1. sign-up creates profile, household, membership and categories
select public._assert('profile created', (select count(*) from profiles) = 2);
select public._assert('name comes from metadata', (select display_name from profiles where id='aaaaaaaa-0000-0000-0000-000000000001') = 'Ana');
select public._assert('owner created', (select count(*) from household_members where role='owner') = 2);
select public._assert('categories seeded', (select count(*) from categories) = 22);

set role authenticated;
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001','ana@x.pt');

-- 2. Ana only sees her own household
select public._assert('ana sees 1 household', (select count(*) from households) = 1);
select public._assert('ana sees 11 categories', (select count(*) from categories) = 11);
select public._assert('ana does not see rui''s profile', (select count(*) from profiles) = 1);

-- Ana's data
do $$
declare h uuid; a1 uuid; a2 uuid; c uuid; e uuid; t uuid; tid uuid; g uuid;
begin
  select default_household_id into h from profiles where id = auth.uid();
  insert into accounts (household_id,name,type,opening_balance) values (h,'Current','checking',1000) returning id into a1;
  insert into accounts (household_id,name,type) values (h,'Savings','savings') returning id into a2;
  select id into c from categories where name='Food';
  insert into transactions (household_id,account_id,kind,amount,category_id,merchant) values (h,a1,'expense',-50,c,'Pingo Doce');
  insert into transactions (household_id,account_id,kind,amount,category_id) values (h,a1,'income',200,(select id from categories where name='Salary'));
  perform create_transfer(h,a1,a2,100);
  perform _assert('account balance = 1000-50+200-100', (select balance from v_account_balances where account_id=a1) = 1050);
  perform _assert('savings balance = 100', (select balance from v_account_balances where account_id=a2) = 100);
  -- recurring payment (migration 20261231000001): paying creates the expense and moves the date on; a stale date is refused.
  -- Dates are far in the future so these expenses never land in this month's budget above.
  insert into recurring_items (id,household_id,kind,name,amount,account_id,category_id,frequency,next_due_on)
    values ('ffffffff-0000-0000-0000-000000000001',h,'bill','Power',40,a1,c,'monthly','2030-01-31');
  tid := mark_recurring_paid('ffffffff-0000-0000-0000-000000000001','2030-01-31',42.5,'2030-01-30',a1);
  perform _assert('paying creates a signed expense linked to the item',
    (select amount = -42.5 and kind = 'expense' and recurring_id = 'ffffffff-0000-0000-0000-000000000001' and category_id = c and description = 'Power' from transactions where id = tid));
  perform _assert('paying moves the date one month on (short month)', (select next_due_on from recurring_items where id='ffffffff-0000-0000-0000-000000000001') = '2030-02-28');
  begin perform mark_recurring_paid('ffffffff-0000-0000-0000-000000000001','2030-01-31',42.5,'2030-01-30',a1); perform _assert('paying twice is refused', false);
  exception when sqlstate 'VR001' then perform _assert('paying twice is refused', (select count(*) from transactions where recurring_id='ffffffff-0000-0000-0000-000000000001') = 1); end;
  insert into recurring_items (id,household_id,kind,name,amount,account_id,frequency,next_due_on)
    values ('ffffffff-0000-0000-0000-000000000002',h,'income','Pay',1000,a1,'monthly','2030-01-25');
  tid := mark_recurring_paid('ffffffff-0000-0000-0000-000000000002','2030-01-25',1000,'2030-01-25',a1);
  perform _assert('receiving creates positive income', (select amount = 1000 and kind = 'income' from transactions where id = tid));
  -- invalid sign
  begin insert into transactions (household_id,account_id,kind,amount) values (h,a1,'expense',10); perform _assert('positive expense rejected', false);
  exception when check_violation then perform _assert('positive expense rejected', true); end;
  -- budget
  insert into budgets (household_id,category_id,amount) values (h,c,200);
  insert into savings_goals (household_id,name,target_amount) values (h,'Trip',1000);
  -- personal goal (ana only): progress adds up, a log can't point at another person's goal
  insert into personal_goals (id,title,target_value,unit) values ('eeeeeeee-0000-0000-0000-000000000001','Read',12,'books');
  insert into personal_goal_logs (goal_id,amount) select id,3 from personal_goals where title='Read';
  insert into personal_goal_logs (goal_id,amount) select id,-1 from personal_goals where title='Read';
  perform _assert('personal goal progress adds up', (select done from v_personal_goal_progress) = 2);
  perform _assert('budget 25%', (select pct from v_budget_progress where category_id=c) = 25.0);
  -- spending by category (migration 20261222000001): subcategories roll up, income and transfers left out
  insert into categories (household_id,parent_id,name) values (h,c,'Restaurants') returning id into g;
  insert into transactions (household_id,account_id,kind,amount,category_id) values (h,a1,'expense',-20,g);
  insert into transactions (household_id,account_id,kind,amount) values (h,a1,'expense',-5);
  perform _assert('spending: subcategory rolls up into Food', (select total from spending_by_category(h, current_date, current_date + 1) where name='Food') = 70);
  perform _assert('spending: uncategorised expenses in one row', (select total from spending_by_category(h, current_date, current_date + 1) where category_id is null) = 5);
  perform _assert('spending: only expenses (no income, no transfers)', (select count(*) from spending_by_category(h, current_date, current_date + 1)) = 2);
  perform _assert('spending: end date is exclusive', (select count(*) from spending_by_category(h, current_date - 1, current_date)) = 0);
  -- entity + refuels
  insert into entities (household_id,kind,name) values (h,'vehicle','Polo') returning id into e;
  insert into vehicle_fuel_logs (household_id,entity_id,odometer_km,liters,total_cost) values (h,e,1000,40,60);
  insert into vehicle_fuel_logs (household_id,entity_id,odometer_km,liters,total_cost,full_tank) values (h,e,1200,20,30,false);
  insert into vehicle_fuel_logs (household_id,entity_id,odometer_km,liters,total_cost) values (h,e,1500,30,45);
  perform _assert('consumption 10 L/100km', (select l_per_100km from v_vehicle_fuel_stats where odometer_km=1500) = 10.00);
  -- vaccine creates a reminder
  insert into health_events (household_id,entity_id,kind,name,next_due_on) values (h,e,'vaccine','Test',current_date+5);
  perform _assert('reminder created', (select count(*) from reminders where title='Test') = 1);
  perform _assert('alert today', (select count(*) from v_today_alerts where title='Test') = 1);
  -- repeating task
  insert into tasks (household_id,title,due_on,repeat_frequency) values (h,'Bins','2026-01-31','monthly') returning id into t;
  update tasks set completed_at = now() where id = t;
  perform _assert('next task on 28 Feb', exists (select 1 from tasks where title='Bins' and due_on='2026-02-28' and completed_at is null));
  -- notes
  insert into notes (household_id,title,body) values (h,'Secret','abc');
  insert into notes (household_id,title,body,visibility) values (h,'Shared','abc','household');
  -- habit
  insert into habits (name, starts_on) values ('Water', current_date - 10) returning id into g;
  insert into habit_logs (habit_id,log_date) values (g,current_date),(g,current_date-1),(g,current_date-2);
  perform _assert('streak 3', habit_streak(g) = 3);
  -- search
  perform _assert('search finds it', (select count(*) from search_all('pingo')) = 1);
  -- search v2 (migration 20261231000002): accents and case don't matter, amounts match, a limit per kind
  insert into tasks (household_id,title) values (h,'Comprar Água'),(h,'Lamp one'),(h,'Lamp two'),(h,'Lamp three');
  perform _assert('search ignores accents and case', exists (select 1 from search_all('AGUA') where kind='task' and title='Comprar Água'));
  perform _assert('search finds a transaction by amount', exists (select 1 from search_all('50,00') where kind='transaction' and amount=-50));
  perform _assert('search keeps at most per_kind of each kind', (select count(*) from search_all('lamp', 2) where kind='task') = 2);
  perform _assert('search needs 2 letters', (select count(*) from search_all('l')) = 0);
end $$;

-- 3. composite FK: referencing another household's account fails
reset role;
select set_config('request.jwt.claim.sub','',false);
create temp table ids as select
  (select default_household_id from profiles where id='bbbbbbbb-0000-0000-0000-000000000002') as hb,
  (select id from accounts limit 1) as acc_a,
  (select default_household_id from profiles where id='aaaaaaaa-0000-0000-0000-000000000001') as ha_id;
grant select on ids to authenticated;
set role authenticated;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt');

select public._assert('rui does not see ana''s accounts', (select count(*) from accounts) = 0);
select public._assert('rui does not see transactions', (select count(*) from transactions) = 0);
select public._assert('rui does not see entities', (select count(*) from entities) = 0);
select public._assert('rui does not see ana''s notes', (select count(*) from notes) = 0);
select public._assert('rui does not see habits', (select count(*) from habits) = 0);
select public._assert('rui does not see ana''s household', (select count(*) from households) = 1);
select public._assert('rui cannot search ana''s data', (select count(*) from search_all('pingo')) = 0);
select public._assert('rui cannot read ana''s spending', (select count(*) from spending_by_category((select ha_id from ids), date '2000-01-01', date '2100-01-01')) = 0);

do $$
declare h uuid; a uuid;
begin
  select hb, acc_a into h, a from ids;
  begin insert into transactions (household_id,account_id,kind,amount) values (h,a,'income',5);
        perform _assert('composite FK blocks another household''s account', false);
  exception when foreign_key_violation then perform _assert('composite FK blocks another household''s account', true); end;
  -- insert into Ana's household (via a known UUID)
  begin insert into accounts (household_id,name,type) values ((select household_id from accounts limit 1),'x','cash'); exception when others then null; end;
  begin
    insert into accounts (household_id,name,type) select household_id,'hack','cash' from (select 'aaaaaaaa-0000-0000-0000-000000000001'::uuid) s, lateral (select default_household_id as household_id from (select null::uuid as default_household_id) z) q where false;
  exception when others then null; end;
end $$;

-- 4. rui tries to write to ana's household → RLS
reset role;
create temp table ha as select default_household_id as h from profiles where id='aaaaaaaa-0000-0000-0000-000000000001';
grant select on ha to authenticated;
set role authenticated;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt');
do $$
declare n int;
begin
  -- Budgets (ana's household has one): invisible and untouchable from another household.
  perform _assert('another household sees no budgets', (select count(*) from budgets) = 0);
  update budgets set amount = 1;
  get diagnostics n = row_count;
  perform _assert('cannot change another household''s budget', n = 0);
  perform _assert('another household sees no reminders', (select count(*) from reminders) = 0);
  perform _assert('another household sees no savings goals', (select count(*) from savings_goals) = 0);
  perform _assert('another person sees no personal goals', (select count(*) from personal_goals) = 0);
  begin perform mark_recurring_paid('ffffffff-0000-0000-0000-000000000001','2030-02-28',1,current_date,gen_random_uuid()); perform _assert('cannot pay another household''s payment', false);
  exception when no_data_found then perform _assert('cannot pay another household''s payment', true); end;
  perform _assert('another person sees no goal progress', (select count(*) from v_personal_goal_progress) = 0);
  begin insert into personal_goal_logs (goal_id, amount) values ('eeeeeeee-0000-0000-0000-000000000001', 1); perform _assert('cannot log on someone else''s goal', false);
  exception when foreign_key_violation or insufficient_privilege then perform _assert('cannot log on someone else''s goal', true); end;
  begin insert into accounts (household_id,name,type) select h,'hack','cash' from ha; perform _assert('RLS blocks inserting into another household', false);
  exception when insufficient_privilege then perform _assert('RLS blocks inserting into another household', true); end;
  begin insert into households (name, created_by) values ('x','aaaaaaaa-0000-0000-0000-000000000001'); perform _assert('cannot create a household on behalf of someone else', false);
  exception when insufficient_privilege then perform _assert('cannot create a household on behalf of someone else', true); end;
  begin perform accept_invite(gen_random_uuid()); perform _assert('invalid invite', false);
  exception when others then perform _assert('invalid invite', sqlerrm like 'Invalid or expired invite%'); end;
  begin insert into notification_log (user_id, kind) values (auth.uid(),'x'); perform _assert('notification_log is service role only', false);
  exception when insufficient_privilege then perform _assert('notification_log is service role only', true); end;
end $$;

-- 5. invites: Ana invites Rui, he accepts
reset role;
create temp table inv as select gen_random_uuid() as tok;
insert into household_invites (household_id, email, role, token, invited_by)
  select h, 'rui@x.pt', 'member', tok, 'aaaaaaaa-0000-0000-0000-000000000001' from ha, inv;
grant select on inv to authenticated;
set role authenticated;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt');
select accept_invite(tok) from inv;
select public._assert('rui now sees ana''s accounts', (select count(*) from accounts) = 2);
select public._assert('rui sees the shared note but not the private one', (select count(*) from notes) = 1);
select public._assert('rui sees ana''s profile', (select count(*) from profiles) = 2);
do $$ begin
  begin update household_members set role='owner' where user_id = auth.uid(); perform _assert('rui cannot promote himself', (select role from household_members where user_id=auth.uid() and household_id=(select h from ha)) = 'member');
  exception when others then perform _assert('rui cannot promote himself', true); end;
end $$;
-- a viewer cannot write
reset role;
update household_members set role='viewer' where user_id='bbbbbbbb-0000-0000-0000-000000000002' and household_id=(select h from ha);
set role authenticated;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt');
do $$ begin
  begin insert into accounts (household_id,name,type) select h,'v','cash' from ha; perform _assert('viewer cannot write', false);
  exception when insufficient_privilege then perform _assert('viewer cannot write', true); end;
  begin perform mark_recurring_paid('ffffffff-0000-0000-0000-000000000001','2030-02-28',1,current_date,(select id from accounts limit 1)); perform _assert('viewer cannot mark a payment paid', false);
  exception when no_data_found or insufficient_privilege then perform _assert('viewer cannot mark a payment paid', (select next_due_on from recurring_items where id='ffffffff-0000-0000-0000-000000000001') = '2030-02-28'); end;
end $$;

-- 6. storage
reset role;
set role authenticated;
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001','ana@x.pt');
insert into storage.objects (bucket_id,name) select 'documents', h::text||'/a.pdf' from ha;
select public._assert('ana uploads a file to her household', (select count(*) from storage.objects) = 1);
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt');
select public._assert('rui (viewer) sees the file', (select count(*) from storage.objects) = 1);

-- 7. sign-up language (migration 20261221000001)
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('cccccccc-0000-0000-0000-000000000003','pedro@x.pt','{"name":"Pedro","locale":"pt-PT"}'),
 ('dddddddd-0000-0000-0000-000000000004','eva@x.pt','{"name":"Eva","locale":"pt"}');
select public._assert('default locale is en', (select locale from profiles where id='aaaaaaaa-0000-0000-0000-000000000001') = 'en');
select public._assert('english household name', (select h.name from households h join profiles p on p.default_household_id = h.id where p.id='aaaaaaaa-0000-0000-0000-000000000001') = 'My home');
select public._assert('pt-PT sign-up stores pt-PT', (select locale from profiles where id='cccccccc-0000-0000-0000-000000000003') = 'pt-PT');
select public._assert('"pt" is normalised to pt-PT', (select locale from profiles where id='dddddddd-0000-0000-0000-000000000004') = 'pt-PT');
select public._assert('portuguese household name', (select h.name from households h join profiles p on p.default_household_id = h.id where p.id='cccccccc-0000-0000-0000-000000000003') = 'A minha casa');
select public._assert('portuguese default categories', (select count(*) from categories c join profiles p on p.default_household_id = c.household_id where p.id='cccccccc-0000-0000-0000-000000000003' and c.name in ('Alimentação','Salário')) = 2);
select public._assert('11 categories for a pt-PT sign-up', (select count(*) from categories c join profiles p on p.default_household_id = c.household_id where p.id='cccccccc-0000-0000-0000-000000000003') = 11);
do $$ begin
  begin update profiles set locale = 'fr' where id = 'aaaaaaaa-0000-0000-0000-000000000001'; perform _assert('unsupported locale rejected', false);
  exception when check_violation then perform _assert('unsupported locale rejected', true); end;
end $$;
do $$ begin
  begin perform create_transfer((select default_household_id from profiles limit 1), gen_random_uuid(), gen_random_uuid(), 0); perform _assert('transfer error in english', false);
  exception when others then perform _assert('transfer error in english', sqlerrm = 'The transfer amount must be positive'); end;
end $$;

-- 8. security hardening (migration 20261222000002)
reset role;
update household_members set role='member' where user_id='bbbbbbbb-0000-0000-0000-000000000002' and household_id=(select h from ha);
set role authenticated;
-- Rui (member) cannot take over Ana's shared note, but can still edit it
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt');
do $$ begin
  begin update notes set author_id = auth.uid() where visibility = 'household'; perform _assert('member cannot change a note''s author', false);
  exception when others then perform _assert('member cannot change a note''s author', sqlerrm = 'The author of a note cannot be changed'); end;
  begin update notes set visibility = 'private' where visibility = 'household'; perform _assert('only the author changes who sees a note', false);
  exception when others then perform _assert('only the author changes who sees a note', sqlerrm = 'Only the author can change who sees a note'); end;
  update notes set body = 'edited by rui' where visibility = 'household';
  perform _assert('member can still edit a shared note', (select count(*) from notes where body = 'edited by rui') = 1);
  delete from notes where visibility = 'household';
  perform _assert('only the author deletes a shared note', (select count(*) from notes where visibility = 'household') = 1);
end $$;
-- Ana (owner) cannot add or swap members by hand: only invites add people
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001','ana@x.pt');
do $$ begin
  begin insert into household_members (household_id, user_id, role) select h, 'cccccccc-0000-0000-0000-000000000003', 'viewer' from ha;
        perform _assert('owner cannot add a member without an invite', false);
  exception when insufficient_privilege then perform _assert('owner cannot add a member without an invite', true); end;
  begin update household_members set user_id = 'cccccccc-0000-0000-0000-000000000003' where user_id = 'bbbbbbbb-0000-0000-0000-000000000002';
        perform _assert('a membership cannot be pointed at another user', false);
  exception when insufficient_privilege then perform _assert('a membership cannot be pointed at another user', true); end;
  perform _assert('ana cannot read pedro''s profile', (select count(*) from profiles where id = 'cccccccc-0000-0000-0000-000000000003') = 0);
  update household_members set role = 'viewer' where user_id = 'bbbbbbbb-0000-0000-0000-000000000002';
  perform _assert('owner can still change a member''s role', (select role from household_members where user_id = 'bbbbbbbb-0000-0000-0000-000000000002') = 'viewer');
  begin update households set created_by = 'bbbbbbbb-0000-0000-0000-000000000002'; perform _assert('households.created_by is read-only', false);
  exception when insufficient_privilege then perform _assert('households.created_by is read-only', true); end;
  update households set name = 'Casa da Ana' where id = (select h from ha);
  perform _assert('admin can rename the household', (select name from households where id = (select h from ha)) = 'Casa da Ana');
  begin update profiles set id = gen_random_uuid() where id = auth.uid(); perform _assert('profiles.id is read-only', false);
  exception when insufficient_privilege then perform _assert('profiles.id is read-only', true); end;
end $$;
-- current_context: one row, the caller's own
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001','ana@x.pt');
do $$ begin
  perform _assert('current_context returns only the caller', (select count(*) from current_context()) = 1
    and (select user_id from current_context()) = auth.uid()
    and (select household_id from current_context()) = (select h from ha));
end $$;
-- signed-out requests (anon) get nothing
reset role;
select set_config('request.jwt.claim.sub', '', false);
set role anon;
do $$ begin
  begin perform count(*) from public.accounts; perform _assert('anon cannot read tables', false);
  exception when insufficient_privilege then perform _assert('anon cannot read tables', true); end;
  begin perform count(*) from public.v_account_balances; perform _assert('anon cannot read views', false);
  exception when insufficient_privilege then perform _assert('anon cannot read views', true); end;
  begin perform public.current_context(); perform _assert('anon cannot read the context', false);
  exception when insufficient_privilege then perform _assert('anon cannot read the context', true); end;
  begin perform count(*) from public.personal_goals; perform _assert('anon cannot read personal goals', false);
  exception when insufficient_privilege then perform _assert('anon cannot read personal goals', true); end;
  begin perform public.mark_recurring_paid(gen_random_uuid(), current_date, 1, current_date, gen_random_uuid()); perform _assert('anon cannot mark payments paid', false);
  exception when insufficient_privilege then perform _assert('anon cannot mark payments paid', true); end;
  begin perform public.search_all('x', 5); perform _assert('anon cannot call functions', false);
  exception when insufficient_privilege then perform _assert('anon cannot call functions', true); end;
end $$;

reset role;
select name, ok from public._t where not ok;
select count(*) filter (where ok) as passed, count(*) filter (where not ok) as failed from public._t;
