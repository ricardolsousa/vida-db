-- =====================================================================
-- Vida · dados de demonstração (Finanças)
--
-- Corre com `supabase db reset` (local) ou à mão num projeto de testes.
-- NUNCA correr em produção: cria um utilizador com palavra-passe conhecida.
--
--   Utilizador: demo@vida.pt
--   Palavra-passe: vida-demo-2026
--
-- As datas são relativas a current_date, por isso a demo parece sempre recente.
-- Idempotente: se o utilizador demo já existir, não faz nada.
-- =====================================================================

do $$
declare
  uid  constant uuid := 'd0d0d0d0-0000-4000-8000-000000000001';
  hid  uuid;
  -- contas
  a_ordem uuid; a_poup uuid; a_cartao uuid; a_carteira uuid;
  -- entidades
  e_casa uuid; e_polo uuid; e_luna uuid;
  -- categorias
  c_alim uuid; c_rest uuid; c_casa uuid; c_luz uuid; c_carro uuid; c_comb uuid;
  c_animais uuid; c_saude uuid; c_lazer uuid; c_subs uuid; c_educ uuid; c_outros uuid;
  c_salario uuid; c_outrosrend uuid;
  -- recorrências
  r_netflix uuid; r_spotify uuid; r_luz uuid; r_net uuid; r_renda uuid; r_salario uuid; r_ginasio uuid;
  -- outros
  g_ferias uuid; g_emerg uuid; d_carro uuid; d_joana uuid;
  m date;          -- início de cada um dos últimos 3 meses
  k int;
begin
  if exists (select 1 from auth.users where id = uid) then
    raise notice 'seed: utilizador demo já existe, nada a fazer';
    return;
  end if;

  -- ---------- utilizador (o trigger cria perfil, agregado e categorias) ----------
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
    'demo@vida.pt', extensions.crypt('vida-demo-2026', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{"name":"Ricardo"}', now(), now(),
    '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text, 'email',
          jsonb_build_object('sub', uid::text, 'email', 'demo@vida.pt', 'email_verified', true),
          now(), now(), now());

  select default_household_id into strict hid from public.profiles where id = uid;
  update public.households set name = 'Casa Sousa' where id = hid;

  -- ---------- categorias (as base vêm do registo) ----------
  select id into strict c_alim       from public.categories where household_id = hid and kind = 'expense' and name = 'Alimentação';
  select id into strict c_casa       from public.categories where household_id = hid and kind = 'expense' and name = 'Casa';
  select id into strict c_carro      from public.categories where household_id = hid and kind = 'expense' and name = 'Carro';
  select id into strict c_animais    from public.categories where household_id = hid and kind = 'expense' and name = 'Animais';
  select id into strict c_saude      from public.categories where household_id = hid and kind = 'expense' and name = 'Saúde';
  select id into strict c_lazer      from public.categories where household_id = hid and kind = 'expense' and name = 'Lazer';
  select id into strict c_subs       from public.categories where household_id = hid and kind = 'expense' and name = 'Subscrições';
  select id into strict c_educ       from public.categories where household_id = hid and kind = 'expense' and name = 'Educação';
  select id into strict c_outros     from public.categories where household_id = hid and kind = 'expense' and name = 'Outros';
  select id into strict c_salario    from public.categories where household_id = hid and kind = 'income'  and name = 'Salário';
  select id into strict c_outrosrend from public.categories where household_id = hid and kind = 'income'  and name = 'Outros rendimentos';

  -- subcategorias (contam para o orçamento da categoria-mãe)
  insert into public.categories (household_id, parent_id, name, kind, icon, tone, sort_order)
  values (hid, c_alim, 'Restaurantes', 'expense', 'coin', 'ok', 1) returning id into c_rest;
  insert into public.categories (household_id, parent_id, name, kind, icon, tone, entity_kind, sort_order)
  values (hid, c_casa, 'Eletricidade', 'expense', 'bolt', 'blue', 'property', 1) returning id into c_luz;
  insert into public.categories (household_id, parent_id, name, kind, icon, tone, entity_kind, sort_order)
  values (hid, c_carro, 'Combustível', 'expense', 'car', 'amber', 'vehicle', 1) returning id into c_comb;

  -- ---------- entidades ----------
  insert into public.entities (household_id, kind, name, subtitle, attributes, created_by)
  values (hid, 'property', 'Casa', 'T2 · Lisboa', '{"address":"Rua das Flores 12, Lisboa"}', uid) returning id into e_casa;
  insert into public.entities (household_id, kind, name, subtitle, attributes, created_by)
  values (hid, 'vehicle', 'Polo', 'VW Polo · 2019', '{"plate":"AA-00-ZZ","fuel":"gasoline","year":2019}', uid) returning id into e_polo;
  insert into public.entities (household_id, kind, name, subtitle, attributes, created_by)
  values (hid, 'pet', 'Luna', 'Gata · 4 anos', '{"species":"cat","birth_date":"2022-05-03"}', uid) returning id into e_luna;

  -- ---------- contas ----------
  insert into public.accounts (household_id, name, type, institution, opening_balance, sort_order)
  values (hid, 'Conta à ordem', 'checking', 'Banco Demo', 1850.00, 1) returning id into a_ordem;
  insert into public.accounts (household_id, name, type, institution, opening_balance, sort_order)
  values (hid, 'Poupança', 'savings', 'Banco Demo', 4200.00, 2) returning id into a_poup;
  insert into public.accounts (household_id, name, type, institution, last4, opening_balance, credit_limit, statement_day, sort_order)
  values (hid, 'Cartão de crédito', 'credit_card', 'Banco Demo', '4821', 0, 1500.00, 25, 3) returning id into a_cartao;
  insert into public.accounts (household_id, name, type, opening_balance, sort_order)
  values (hid, 'Carteira', 'cash', 60.00, 4) returning id into a_carteira;

  -- ---------- recorrências ----------
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'income', 'Salário', 2150.00, a_ordem, c_salario, 'monthly',
          (date_trunc('month', current_date) + interval '1 month' + interval '24 days')::date, true, uid) returning id into r_salario;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, entity_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'bill', 'Renda', 850.00, a_ordem, c_casa, e_casa, 'monthly',
          (date_trunc('month', current_date) + interval '1 month')::date, false, uid) returning id into r_renda;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, entity_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'bill', 'Eletricidade', 48.70, a_ordem, c_luz, e_casa, 'monthly', current_date + 4, false, uid) returning id into r_luz;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, entity_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'bill', 'Internet e TV', 39.99, a_ordem, c_casa, e_casa, 'monthly', current_date + 9, true, uid) returning id into r_net;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'subscription', 'Netflix', 13.99, a_cartao, c_subs, 'monthly', current_date + 2, true, uid) returning id into r_netflix;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'subscription', 'Spotify', 8.99, a_cartao, c_subs, 'monthly', current_date + 12, true, uid) returning id into r_spotify;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'subscription', 'Ginásio', 34.90, a_ordem, c_saude, 'monthly', current_date + 6, false, uid) returning id into r_ginasio;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, entity_id, frequency, next_due_on, remind_days_before, created_by)
  values (hid, 'bill', 'Seguro automóvel', 312.40, a_ordem, c_carro, e_polo, 'yearly', current_date + 40, 14, uid);

  -- ---------- movimentos fixos dos últimos 3 meses ----------
  for k in 0..2 loop
    m := (date_trunc('month', current_date) - make_interval(months => k))::date;

    if m + 24 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, recurring_id, merchant, description, created_by)
      values (hid, a_ordem, 'income', 2150.00, m + 24, c_salario, r_salario, 'Empresa Demo, Lda.', 'Salário', uid);
    end if;

    insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, entity_id, recurring_id, merchant, description, created_by) values
      (hid, a_ordem,  'expense', -850.00, m,      c_casa, e_casa, r_renda,   'Senhorio',     'Renda',          uid);
    if m + 3 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, recurring_id, merchant, created_by)
      values (hid, a_cartao, 'expense', -13.99, m + 3, c_subs, r_netflix, 'Netflix', uid);
    end if;
    if m + 7 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, recurring_id, merchant, created_by)
      values (hid, a_ordem, 'expense', -34.90, m + 7, c_saude, r_ginasio, 'Ginásio do Bairro', uid);
    end if;
    if m + 9 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, entity_id, recurring_id, merchant, created_by)
      values (hid, a_ordem, 'expense', -(44.20 + k * 3.15), m + 9, c_luz, e_casa, r_luz, 'Eletricidade Demo', uid);
    end if;
    if m + 12 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, entity_id, recurring_id, merchant, created_by)
      values (hid, a_ordem, 'expense', -39.99, m + 12, c_casa, e_casa, r_net, 'Operadora Demo', uid);
    end if;
    if m + 15 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, recurring_id, merchant, created_by)
      values (hid, a_cartao, 'expense', -8.99, m + 15, c_subs, r_spotify, 'Spotify', uid);
    end if;
    -- poupança mensal e pagamento do cartão (transferências: sempre via create_transfer)
    if m + 25 <= current_date then
      perform public.create_transfer(hid, a_ordem, a_poup, 250.00, m + 25, 'Poupança mensal');
    end if;
    if m + 26 <= current_date then
      perform public.create_transfer(hid, a_ordem, a_cartao, 180.00 + k * 20, m + 26, 'Pagamento do cartão');
    end if;
  end loop;

  -- ---------- movimentos do dia a dia (d = dias atrás) ----------
  insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, entity_id, merchant, description, created_by)
  select hid, acc, case when v > 0 then 'income' else 'expense' end::public.txn_kind, v, current_date - d, cat, ent, mer, des, uid
  from (values
    -- d,   conta,      valor,   categoria,   entidade, comerciante,          descrição
    (0,  a_cartao,     -23.47, c_alim,    null::uuid, 'Pingo Doce',          null::text),
    (0,  a_carteira,    -1.20, c_rest,    null,       'Café Central',        'Café'),
    (1,  a_cartao,     -54.30, c_comb,    e_polo,     'Galp',                '40 L'),
    (1,  a_ordem,      -18.90, c_rest,    null,       'Tasca do Zé',         'Almoço'),
    (2,  a_cartao,     -67.82, c_alim,    null,       'Continente',          'Compras da semana'),
    (3,  a_ordem,      -42.00, c_animais, e_luna,     'Clínica Veterinária', 'Vacina anual'),
    (4,  a_carteira,    -8.50, c_lazer,   null,       'Cinema',              null),
    (5,  a_cartao,     -12.35, c_saude,   null,       'Farmácia Avenida',    null),
    (5,  a_cartao,     -31.18, c_alim,    null,       'Lidl',                null),
    (6,  a_ordem,      -26.40, c_rest,    null,       'Pizzaria Napoli',     'Jantar'),
    (7,  a_ordem,       45.00, c_outrosrend, null,    'Joana',               'Metade dos bilhetes do concerto'),
    (8,  a_cartao,     -19.99, c_animais, e_luna,     'Loja de Animais',     'Ração'),
    (9,  a_cartao,     -48.60, c_comb,    e_polo,     'Repsol',              null),
    (9,  a_cartao,     -58.14, c_alim,    null,       'Mercadona',           null),
    (11, a_ordem,      -29.90, c_educ,    null,       'Livraria',            'Livros'),
    (12, a_carteira,   -14.00, c_lazer,   null,       'Museu',               null),
    (13, a_cartao,     -72.45, c_alim,    null,       'Continente',          null),
    (14, a_ordem,      -35.00, c_carro,   e_polo,     'Lavagem e aspiração', null),
    (16, a_cartao,     -22.10, c_rest,    null,       'Sushi Bar',           null),
    (17, a_cartao,     -44.90, c_alim,    null,       'Pingo Doce',          null),
    (19, a_cartao,     -51.75, c_comb,    e_polo,     'Galp',                null),
    (20, a_ordem,      -89.00, c_outros,  null,       'Loja de Desporto',    'Ténis'),
    (22, a_cartao,     -63.27, c_alim,    null,       'Lidl',                null),
    (24, a_ordem,      -16.80, c_rest,    null,       'Tasca do Zé',         null),
    (26, a_cartao,     -38.20, c_saude,   null,       'Farmácia Avenida',    null),
    (28, a_cartao,     -70.12, c_alim,    null,       'Continente',          null),
    (30, a_cartao,     -49.80, c_comb,    e_polo,     'Repsol',              null),
    (33, a_ordem,     -120.00, c_carro,   e_polo,     'Oficina Silva',       'Revisão'),
    (35, a_cartao,     -55.43, c_alim,    null,       'Mercadona',           null),
    (37, a_ordem,      -32.50, c_rest,    null,       'Pizzaria Napoli',     null),
    (40, a_cartao,     -61.90, c_alim,    null,       'Pingo Doce',          null),
    (42, a_cartao,     -24.99, c_animais, e_luna,     'Loja de Animais',     'Areia e ração'),
    (44, a_cartao,     -52.00, c_comb,    e_polo,     'Galp',                null),
    (47, a_cartao,     -66.38, c_alim,    null,       'Continente',          null),
    (50, a_ordem,     -145.00, c_lazer,   null,       'Hotel Demo',          'Fim de semana'),
    (53, a_cartao,     -47.11, c_alim,    null,       'Lidl',                null),
    (56, a_cartao,     -50.40, c_comb,    e_polo,     'Repsol',              null),
    (58, a_ordem,      -21.60, c_rest,    null,       'Sushi Bar',           null),
    (61, a_cartao,     -69.05, c_alim,    null,       'Mercadona',           null),
    (64, a_ordem,      120.00, c_outrosrend, null,    'Venda online',        'Bicicleta antiga'),
    (66, a_cartao,     -58.70, c_alim,    null,       'Pingo Doce',          null),
    (70, a_cartao,     -53.20, c_comb,    e_polo,     'Galp',                null),
    (74, a_cartao,     -64.90, c_alim,    null,       'Continente',          null),
    (78, a_carteira,   -10.00, c_lazer,   null,       'Cinema',              null)
  ) as x(d, acc, v, cat, ent, mer, des);

  -- levantamento para a carteira (transferência)
  perform public.create_transfer(hid, a_ordem, a_carteira, 40.00, current_date - 10, 'Levantamento');

  -- ---------- orçamentos do mês ----------
  insert into public.budgets (household_id, category_id, amount, starts_on) values
    (hid, c_alim,    450.00, date_trunc('month', current_date)::date),
    (hid, c_carro,   200.00, date_trunc('month', current_date)::date),
    (hid, c_lazer,   120.00, date_trunc('month', current_date)::date),
    (hid, c_subs,     30.00, date_trunc('month', current_date)::date),
    (hid, c_animais,  60.00, date_trunc('month', current_date)::date);

  -- ---------- poupança ----------
  insert into public.savings_goals (household_id, name, target_amount, target_date, monthly_contribution, account_id, tone)
  values (hid, 'Férias nos Açores', 1800.00, (current_date + interval '7 months')::date, 200.00, a_poup, 'blue') returning id into g_ferias;
  insert into public.savings_goals (household_id, name, target_amount, monthly_contribution, account_id, tone)
  values (hid, 'Fundo de emergência', 6000.00, 150.00, a_poup, 'ok') returning id into g_emerg;
  insert into public.goal_contributions (household_id, goal_id, amount, contributed_on) values
    (hid, g_ferias, 400.00, current_date - 80),
    (hid, g_ferias, 200.00, current_date - 50),
    (hid, g_ferias, 200.00, current_date - 20),
    (hid, g_emerg, 3500.00, current_date - 90),
    (hid, g_emerg,  150.00, current_date - 55),
    (hid, g_emerg, -100.00, current_date - 40),
    (hid, g_emerg,  150.00, current_date - 25);

  -- ---------- dívidas ----------
  insert into public.debts (household_id, direction, counterparty, title, principal, interest_rate, installments_total, installment_amount, due_day, started_on)
  values (hid, 'i_owe', 'Banco Demo', 'Crédito automóvel', 9600.00, 6.90, 60, 189.60, 5, (current_date - interval '14 months')::date)
  returning id into d_carro;
  insert into public.debt_payments (household_id, debt_id, amount, paid_on)
  select hid, d_carro, 160.00, (current_date - make_interval(months => n))::date from generate_series(1, 14) n;
  insert into public.debts (household_id, direction, counterparty, title, principal, started_on)
  values (hid, 'owed_to_me', 'Joana', 'Bilhetes do concerto', 90.00, current_date - 7) returning id into d_joana;
  insert into public.debt_payments (household_id, debt_id, amount, paid_on) values (hid, d_joana, 45.00, current_date - 7);

  raise notice 'seed: agregado % criado com dados de demonstração', hid;
end $$;
