\set ON_ERROR_STOP on
-- helper: executa como utilizador autenticado
create function pg_temp.as_user(u uuid, mail text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', u::text, false);
  perform set_config('request.jwt.claim.email', mail, false);
end $$;
create table public._t (name text, ok boolean);
grant all on public._t to authenticated;
create function public._assert(n text, c boolean) returns void language plpgsql as $$
begin insert into public._t values (n, coalesce(c,false)); if not coalesce(c,false) then raise warning 'FALHOU: %', n; end if; end $$;
grant execute on function public._assert(text, boolean) to authenticated;

insert into auth.users (id, email, raw_user_meta_data) values
 ('aaaaaaaa-0000-0000-0000-000000000001','ana@x.pt','{"name":"Ana"}'),
 ('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt','{}');

-- 1. registo cria perfil, agregado, pertença e categorias
select public._assert('perfil criado', (select count(*) from profiles) = 2);
select public._assert('nome vem do metadata', (select display_name from profiles where id='aaaaaaaa-0000-0000-0000-000000000001') = 'Ana');
select public._assert('owner criado', (select count(*) from household_members where role='owner') = 2);
select public._assert('categorias semeadas', (select count(*) from categories) = 22);

set role authenticated;
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001','ana@x.pt');

-- 2. a Ana só vê o seu agregado
select public._assert('ana vê 1 agregado', (select count(*) from households) = 1);
select public._assert('ana vê 11 categorias', (select count(*) from categories) = 11);
select public._assert('ana não vê perfil do rui', (select count(*) from profiles) = 1);

-- dados da Ana
do $$
declare h uuid; a1 uuid; a2 uuid; c uuid; e uuid; t uuid; tid uuid; g uuid;
begin
  select default_household_id into h from profiles where id = auth.uid();
  insert into accounts (household_id,name,type,opening_balance) values (h,'Conta','checking',1000) returning id into a1;
  insert into accounts (household_id,name,type) values (h,'Poupança','savings') returning id into a2;
  select id into c from categories where name='Alimentação';
  insert into transactions (household_id,account_id,kind,amount,category_id,merchant) values (h,a1,'expense',-50,c,'Pingo Doce');
  insert into transactions (household_id,account_id,kind,amount,category_id) values (h,a1,'income',200,(select id from categories where name='Salário'));
  perform create_transfer(h,a1,a2,100);
  perform _assert('saldo conta = 1000-50+200-100', (select balance from v_account_balances where account_id=a1) = 1050);
  perform _assert('saldo poupança = 100', (select balance from v_account_balances where account_id=a2) = 100);
  -- sinal inválido
  begin insert into transactions (household_id,account_id,kind,amount) values (h,a1,'expense',10); perform _assert('despesa positiva rejeitada', false);
  exception when check_violation then perform _assert('despesa positiva rejeitada', true); end;
  -- orçamento
  insert into budgets (household_id,category_id,amount) values (h,c,200);
  perform _assert('orçamento 25%', (select pct from v_budget_progress where category_id=c) = 25.0);
  -- entidade + abastecimentos
  insert into entities (household_id,kind,name) values (h,'vehicle','Polo') returning id into e;
  insert into vehicle_fuel_logs (household_id,entity_id,odometer_km,liters,total_cost) values (h,e,1000,40,60);
  insert into vehicle_fuel_logs (household_id,entity_id,odometer_km,liters,total_cost,full_tank) values (h,e,1200,20,30,false);
  insert into vehicle_fuel_logs (household_id,entity_id,odometer_km,liters,total_cost) values (h,e,1500,30,45);
  perform _assert('consumo 10 L/100km', (select l_per_100km from v_vehicle_fuel_stats where odometer_km=1500) = 10.00);
  -- vacina cria lembrete
  insert into health_events (household_id,entity_id,kind,name,next_due_on) values (h,e,'vaccine','Teste',current_date+5);
  perform _assert('lembrete criado', (select count(*) from reminders where title='Teste') = 1);
  perform _assert('alerta hoje', (select count(*) from v_today_alerts where title='Teste') = 1);
  -- tarefa repetida
  insert into tasks (household_id,title,due_on,repeat_frequency) values (h,'Lixo','2026-01-31','monthly') returning id into t;
  update tasks set completed_at = now() where id = t;
  perform _assert('próxima tarefa a 28 fev', exists (select 1 from tasks where title='Lixo' and due_on='2026-02-28' and completed_at is null));
  -- notas
  insert into notes (household_id,title,body) values (h,'Segredo','abc');
  insert into notes (household_id,title,body,visibility) values (h,'Partilhada','abc','household');
  -- hábito
  insert into habits (name, starts_on) values ('Água', current_date - 10) returning id into g;
  insert into habit_logs (habit_id,log_date) values (g,current_date),(g,current_date-1),(g,current_date-2);
  perform _assert('streak 3', habit_streak(g) = 3);
  -- pesquisa
  perform _assert('pesquisa encontra', (select count(*) from search_all('pingo')) = 1);
end $$;

-- 3. FK composta: referenciar conta de outro agregado falha
reset role;
select set_config('request.jwt.claim.sub','',false);
create temp table ids as select
  (select default_household_id from profiles where id='bbbbbbbb-0000-0000-0000-000000000002') as hb,
  (select id from accounts limit 1) as acc_a;
grant select on ids to authenticated;
set role authenticated;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt');

select public._assert('rui não vê contas da ana', (select count(*) from accounts) = 0);
select public._assert('rui não vê transações', (select count(*) from transactions) = 0);
select public._assert('rui não vê entidades', (select count(*) from entities) = 0);
select public._assert('rui não vê notas da ana', (select count(*) from notes) = 0);
select public._assert('rui não vê hábitos', (select count(*) from habits) = 0);
select public._assert('rui não vê agregado da ana', (select count(*) from households) = 1);
select public._assert('rui não pesquisa dados da ana', (select count(*) from search_all('pingo')) = 0);

do $$
declare h uuid; a uuid;
begin
  select hb, acc_a into h, a from ids;
  begin insert into transactions (household_id,account_id,kind,amount) values (h,a,'income',5);
        perform _assert('FK composta bloqueia conta alheia', false);
  exception when foreign_key_violation then perform _assert('FK composta bloqueia conta alheia', true); end;
  -- inserir no agregado da Ana (via UUID conhecido)
  begin insert into accounts (household_id,name,type) values ((select household_id from accounts limit 1),'x','cash'); exception when others then null; end;
  begin
    insert into accounts (household_id,name,type) select household_id,'hack','cash' from (select 'aaaaaaaa-0000-0000-0000-000000000001'::uuid) s, lateral (select default_household_id as household_id from (select null::uuid as default_household_id) z) q where false;
  exception when others then null; end;
end $$;

-- 4. rui tenta escrever no agregado da ana → RLS
reset role;
create temp table ha as select default_household_id as h from profiles where id='aaaaaaaa-0000-0000-0000-000000000001';
grant select on ha to authenticated;
set role authenticated;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt');
do $$
begin
  begin insert into accounts (household_id,name,type) select h,'hack','cash' from ha; perform _assert('RLS bloqueia insert alheio', false);
  exception when insufficient_privilege then perform _assert('RLS bloqueia insert alheio', true); end;
  begin insert into households (name, created_by) values ('x','aaaaaaaa-0000-0000-0000-000000000001'); perform _assert('não cria agregado em nome de outro', false);
  exception when insufficient_privilege then perform _assert('não cria agregado em nome de outro', true); end;
  begin perform accept_invite(gen_random_uuid()); perform _assert('convite inválido', false);
  exception when others then perform _assert('convite inválido', sqlerrm like 'Convite%'); end;
  begin insert into notification_log (user_id, kind) values (auth.uid(),'x'); perform _assert('notification_log só service role', false);
  exception when insufficient_privilege then perform _assert('notification_log só service role', true); end;
end $$;

-- 5. convites: Ana convida o Rui, ele aceita
reset role;
create temp table inv as select gen_random_uuid() as tok;
insert into household_invites (household_id, email, role, token, invited_by)
  select h, 'rui@x.pt', 'member', tok, 'aaaaaaaa-0000-0000-0000-000000000001' from ha, inv;
grant select on inv to authenticated;
set role authenticated;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt');
select accept_invite(tok) from inv;
select public._assert('rui agora vê contas da ana', (select count(*) from accounts) = 2);
select public._assert('rui vê nota partilhada mas não a privada', (select count(*) from notes) = 1);
select public._assert('rui vê perfil da ana', (select count(*) from profiles) = 2);
do $$ begin
  begin update household_members set role='owner' where user_id = auth.uid(); perform _assert('rui não se promove', (select role from household_members where user_id=auth.uid() and household_id=(select h from ha)) = 'member');
  exception when others then perform _assert('rui não se promove', true); end;
end $$;
-- viewer não escreve
reset role;
update household_members set role='viewer' where user_id='bbbbbbbb-0000-0000-0000-000000000002' and household_id=(select h from ha);
set role authenticated;
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt');
do $$ begin
  begin insert into accounts (household_id,name,type) select h,'v','cash' from ha; perform _assert('viewer não escreve', false);
  exception when insufficient_privilege then perform _assert('viewer não escreve', true); end;
end $$;

-- 6. storage
reset role;
set role authenticated;
select pg_temp.as_user('aaaaaaaa-0000-0000-0000-000000000001','ana@x.pt');
insert into storage.objects (bucket_id,name) select 'documents', h::text||'/a.pdf' from ha;
select public._assert('ana carrega ficheiro no seu agregado', (select count(*) from storage.objects) = 1);
select pg_temp.as_user('bbbbbbbb-0000-0000-0000-000000000002','rui@x.pt');
select public._assert('rui (viewer) vê ficheiro', (select count(*) from storage.objects) = 1);

reset role;
select name, ok from public._t where not ok;
select count(*) filter (where ok) as passou, count(*) filter (where not ok) as falhou from public._t;
