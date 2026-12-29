-- =====================================================================
-- Vida · demo data (Finance, Tasks)
--
-- Runs with `supabase db reset` (local) or by hand on a test project.
-- NEVER run in production: it creates a user with a known password.
--
--   User:     demo@vida.pt
--   Password: vida-demo-2026
--   Language: English (the categories are created in English at sign-up)
--
-- Dates are relative to current_date, so the demo always looks recent.
-- Idempotent: if the demo user already exists, it does nothing.
-- =====================================================================

do $$
declare
  uid  constant uuid := 'd0d0d0d0-0000-4000-8000-000000000001';
  hid  uuid;
  -- accounts
  a_current uuid; a_savings uuid; a_card uuid; a_wallet uuid;
  -- entities
  e_home uuid; e_polo uuid; e_luna uuid;
  -- categories
  c_food uuid; c_rest uuid; c_home uuid; c_power uuid; c_car uuid; c_fuel uuid;
  c_pets uuid; c_health uuid; c_leisure uuid; c_subs uuid; c_edu uuid; c_other uuid;
  c_salary uuid; c_other_income uuid;
  -- recurring items
  r_netflix uuid; r_spotify uuid; r_power uuid; r_internet uuid; r_rent uuid; r_salary uuid; r_gym uuid;
  -- other
  g_holiday uuid; g_emergency uuid; d_car uuid; d_joana uuid;
  l_home uuid; l_work uuid; t_trip uuid; l_shop uuid;   -- task lists, a task with subtasks, the shopping list
  h_read uuid; h_water uuid;                            -- habits
  p_read uuid; p_run uuid;                              -- personal goals
  m date;          -- first day of each of the last 3 months
  k int;
begin
  if exists (select 1 from auth.users where id = uid) then
    raise notice 'seed: demo user already exists, nothing to do';
    return;
  end if;

  -- ---------- user (the trigger creates profile, household and categories) ----------
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
    'demo@vida.pt', extensions.crypt('vida-demo-2026', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{"name":"Ricardo","locale":"en"}', now(), now(),
    '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text, 'email',
          jsonb_build_object('sub', uid::text, 'email', 'demo@vida.pt', 'email_verified', true),
          now(), now(), now());

  select default_household_id into strict hid from public.profiles where id = uid;
  update public.households set name = 'Sousa home' where id = hid;

  -- ---------- categories (the defaults come from sign-up) ----------
  select id into strict c_food         from public.categories where household_id = hid and kind = 'expense' and name = 'Food';
  select id into strict c_home         from public.categories where household_id = hid and kind = 'expense' and name = 'Home';
  select id into strict c_car          from public.categories where household_id = hid and kind = 'expense' and name = 'Car';
  select id into strict c_pets         from public.categories where household_id = hid and kind = 'expense' and name = 'Pets';
  select id into strict c_health       from public.categories where household_id = hid and kind = 'expense' and name = 'Health';
  select id into strict c_leisure      from public.categories where household_id = hid and kind = 'expense' and name = 'Leisure';
  select id into strict c_subs         from public.categories where household_id = hid and kind = 'expense' and name = 'Subscriptions';
  select id into strict c_edu          from public.categories where household_id = hid and kind = 'expense' and name = 'Education';
  select id into strict c_other        from public.categories where household_id = hid and kind = 'expense' and name = 'Other';
  select id into strict c_salary       from public.categories where household_id = hid and kind = 'income'  and name = 'Salary';
  select id into strict c_other_income from public.categories where household_id = hid and kind = 'income'  and name = 'Other income';

  -- subcategories (count towards the parent category's budget)
  insert into public.categories (household_id, parent_id, name, kind, icon, tone, sort_order)
  values (hid, c_food, 'Restaurants', 'expense', 'coin', 'ok', 1) returning id into c_rest;
  insert into public.categories (household_id, parent_id, name, kind, icon, tone, entity_kind, sort_order)
  values (hid, c_home, 'Electricity', 'expense', 'bolt', 'blue', 'property', 1) returning id into c_power;
  insert into public.categories (household_id, parent_id, name, kind, icon, tone, entity_kind, sort_order)
  values (hid, c_car, 'Fuel', 'expense', 'car', 'amber', 'vehicle', 1) returning id into c_fuel;

  -- ---------- entities ----------
  insert into public.entities (household_id, kind, name, subtitle, attributes, created_by)
  values (hid, 'property', 'Home', '2-bed flat · Lisbon', '{"address":"Rua das Flores 12, Lisbon"}', uid) returning id into e_home;
  insert into public.entities (household_id, kind, name, subtitle, attributes, created_by)
  values (hid, 'vehicle', 'Polo', 'VW Polo · 2019', '{"make":"VW","model":"Polo","plate":"AA-00-ZZ","fuel":"gasoline","year":2019}', uid) returning id into e_polo;
  insert into public.entities (household_id, kind, name, subtitle, attributes, created_by)
  values (hid, 'pet', 'Luna', 'Cat · 4 years', '{"species":"cat","birth_date":"2022-05-03"}', uid) returning id into e_luna;

  -- ---------- accounts ----------
  insert into public.accounts (household_id, name, type, institution, opening_balance, sort_order)
  values (hid, 'Current account', 'checking', 'Demo Bank', 1850.00, 1) returning id into a_current;
  insert into public.accounts (household_id, name, type, institution, opening_balance, sort_order)
  values (hid, 'Savings', 'savings', 'Demo Bank', 4200.00, 2) returning id into a_savings;
  insert into public.accounts (household_id, name, type, institution, last4, opening_balance, credit_limit, statement_day, sort_order)
  values (hid, 'Credit card', 'credit_card', 'Demo Bank', '4821', 0, 1500.00, 25, 3) returning id into a_card;
  insert into public.accounts (household_id, name, type, opening_balance, sort_order)
  values (hid, 'Wallet', 'cash', 60.00, 4) returning id into a_wallet;

  -- ---------- recurring items ----------
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'income', 'Salary', 2150.00, a_current, c_salary, 'monthly',
          (date_trunc('month', current_date) + interval '1 month' + interval '24 days')::date, true, uid) returning id into r_salary;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, entity_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'bill', 'Rent', 850.00, a_current, c_home, e_home, 'monthly',
          (date_trunc('month', current_date) + interval '1 month')::date, false, uid) returning id into r_rent;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, entity_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'bill', 'Electricity', 48.70, a_current, c_power, e_home, 'monthly', current_date + 4, false, uid) returning id into r_power;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, entity_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'bill', 'Internet & TV', 39.99, a_current, c_home, e_home, 'monthly', current_date + 9, true, uid) returning id into r_internet;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'subscription', 'Netflix', 13.99, a_card, c_subs, 'monthly', current_date + 2, true, uid) returning id into r_netflix;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'subscription', 'Spotify', 8.99, a_card, c_subs, 'monthly', current_date + 12, true, uid) returning id into r_spotify;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, frequency, next_due_on, auto_post, created_by)
  values (hid, 'subscription', 'Gym', 34.90, a_current, c_health, 'monthly', current_date + 6, false, uid) returning id into r_gym;
  insert into public.recurring_items (household_id, kind, name, amount, account_id, category_id, entity_id, frequency, next_due_on, remind_days_before, created_by)
  values (hid, 'bill', 'Car insurance', 312.40, a_current, c_car, e_polo, 'yearly', current_date + 40, 14, uid);

  -- ---------- fixed transactions for the last 3 months ----------
  for k in 0..2 loop
    m := (date_trunc('month', current_date) - make_interval(months => k))::date;

    if m + 24 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, recurring_id, merchant, description, created_by)
      values (hid, a_current, 'income', 2150.00, m + 24, c_salary, r_salary, 'Demo Company Ltd', 'Salary', uid);
    end if;

    insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, entity_id, recurring_id, merchant, description, created_by) values
      (hid, a_current, 'expense', -850.00, m, c_home, e_home, r_rent, 'Landlord', 'Rent', uid);
    if m + 3 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, recurring_id, merchant, created_by)
      values (hid, a_card, 'expense', -13.99, m + 3, c_subs, r_netflix, 'Netflix', uid);
    end if;
    if m + 7 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, recurring_id, merchant, created_by)
      values (hid, a_current, 'expense', -34.90, m + 7, c_health, r_gym, 'Neighbourhood Gym', uid);
    end if;
    if m + 9 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, entity_id, recurring_id, merchant, created_by)
      values (hid, a_current, 'expense', -(44.20 + k * 3.15), m + 9, c_power, e_home, r_power, 'Demo Energy', uid);
    end if;
    if m + 12 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, entity_id, recurring_id, merchant, created_by)
      values (hid, a_current, 'expense', -39.99, m + 12, c_home, e_home, r_internet, 'Demo Telecom', uid);
    end if;
    if m + 15 <= current_date then
      insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, recurring_id, merchant, created_by)
      values (hid, a_card, 'expense', -8.99, m + 15, c_subs, r_spotify, 'Spotify', uid);
    end if;
    -- monthly savings and card payment (transfers: always via create_transfer)
    if m + 25 <= current_date then
      perform public.create_transfer(hid, a_current, a_savings, 250.00, m + 25, 'Monthly savings');
    end if;
    if m + 26 <= current_date then
      perform public.create_transfer(hid, a_current, a_card, 180.00 + k * 20, m + 26, 'Card payment');
    end if;
  end loop;

  -- ---------- day-to-day transactions (d = days ago) ----------
  -- Merchants are real Portuguese shop names on purpose: the demo household lives in Lisbon.
  insert into public.transactions (household_id, account_id, kind, amount, occurred_on, category_id, entity_id, merchant, description, created_by)
  select hid, acc, case when v > 0 then 'income' else 'expense' end::public.txn_kind, v, current_date - d, cat, ent, mer, des, uid
  from (values
    -- d,  account,     amount,  category,       entity,      merchant,             description
    (0,  a_card,       -23.47, c_food,         null::uuid,  'Pingo Doce',          null::text),
    (0,  a_wallet,      -1.20, c_rest,         null,        'Café Central',        'Coffee'),
    (1,  a_card,       -54.30, c_fuel,         e_polo,      'Galp',                '40 L'),
    (1,  a_current,    -18.90, c_rest,         null,        'Tasca do Zé',         'Lunch'),
    (2,  a_card,       -67.82, c_food,         null,        'Continente',          'Weekly shop'),
    (3,  a_current,    -42.00, c_pets,         e_luna,      'Vet clinic',          'Yearly vaccine'),
    (4,  a_wallet,      -8.50, c_leisure,      null,        'Cinema',              null),
    (5,  a_card,       -12.35, c_health,       null,        'Farmácia Avenida',    null),
    (5,  a_card,       -31.18, c_food,         null,        'Lidl',                null),
    (6,  a_current,    -26.40, c_rest,         null,        'Pizzaria Napoli',     'Dinner'),
    (7,  a_current,     45.00, c_other_income, null,        'Joana',               'Half of the concert tickets'),
    (8,  a_card,       -19.99, c_pets,         e_luna,      'Pet shop',            'Cat food'),
    (9,  a_card,       -48.60, c_fuel,         e_polo,      'Repsol',              null),
    (9,  a_card,       -58.14, c_food,         null,        'Mercadona',           null),
    (11, a_current,    -29.90, c_edu,          null,        'Bookshop',            'Books'),
    (12, a_wallet,     -14.00, c_leisure,      null,        'Museum',              null),
    (13, a_card,       -72.45, c_food,         null,        'Continente',          null),
    (14, a_current,    -35.00, c_car,          e_polo,      'Car wash',            null),
    (16, a_card,       -22.10, c_rest,         null,        'Sushi Bar',           null),
    (17, a_card,       -44.90, c_food,         null,        'Pingo Doce',          null),
    (19, a_card,       -51.75, c_fuel,         e_polo,      'Galp',                null),
    (20, a_current,    -89.00, c_other,        null,        'Sports shop',         'Trainers'),
    (22, a_card,       -63.27, c_food,         null,        'Lidl',                null),
    (24, a_current,    -16.80, c_rest,         null,        'Tasca do Zé',         null),
    (26, a_card,       -38.20, c_health,       null,        'Farmácia Avenida',    null),
    (28, a_card,       -70.12, c_food,         null,        'Continente',          null),
    (30, a_card,       -49.80, c_fuel,         e_polo,      'Repsol',              null),
    (33, a_current,   -120.00, c_car,          e_polo,      'Silva Garage',        'Service'),
    (35, a_card,       -55.43, c_food,         null,        'Mercadona',           null),
    (37, a_current,    -32.50, c_rest,         null,        'Pizzaria Napoli',     null),
    (40, a_card,       -61.90, c_food,         null,        'Pingo Doce',          null),
    (42, a_card,       -24.99, c_pets,         e_luna,      'Pet shop',            'Litter and food'),
    (44, a_card,       -52.00, c_fuel,         e_polo,      'Galp',                null),
    (47, a_card,       -66.38, c_food,         null,        'Continente',          null),
    (50, a_current,   -145.00, c_leisure,      null,        'Demo Hotel',          'Weekend away'),
    (53, a_card,       -47.11, c_food,         null,        'Lidl',                null),
    (56, a_card,       -50.40, c_fuel,         e_polo,      'Repsol',              null),
    (58, a_current,    -21.60, c_rest,         null,        'Sushi Bar',           null),
    (61, a_card,       -69.05, c_food,         null,        'Mercadona',           null),
    (64, a_current,    120.00, c_other_income, null,        'Online sale',         'Old bike'),
    (66, a_card,       -58.70, c_food,         null,        'Pingo Doce',          null),
    (70, a_card,       -53.20, c_fuel,         e_polo,      'Galp',                null),
    (74, a_card,       -64.90, c_food,         null,        'Continente',          null),
    (78, a_wallet,     -10.00, c_leisure,      null,        'Cinema',              null)
  ) as x(d, acc, v, cat, ent, mer, des);

  -- cash withdrawal into the wallet (transfer)
  perform public.create_transfer(hid, a_current, a_wallet, 40.00, current_date - 10, 'Cash withdrawal');

  -- ---------- monthly budgets ----------
  insert into public.budgets (household_id, category_id, amount, starts_on) values
    (hid, c_food,    450.00, date_trunc('month', current_date)::date),
    (hid, c_car,     200.00, date_trunc('month', current_date)::date),
    (hid, c_leisure, 120.00, date_trunc('month', current_date)::date),
    (hid, c_subs,     30.00, date_trunc('month', current_date)::date),
    (hid, c_pets,     60.00, date_trunc('month', current_date)::date);

  -- ---------- savings ----------
  insert into public.savings_goals (household_id, name, target_amount, target_date, monthly_contribution, account_id, tone)
  values (hid, 'Azores holiday', 1800.00, (current_date + interval '7 months')::date, 200.00, a_savings, 'blue') returning id into g_holiday;
  insert into public.savings_goals (household_id, name, target_amount, monthly_contribution, account_id, tone)
  values (hid, 'Emergency fund', 6000.00, 150.00, a_savings, 'ok') returning id into g_emergency;
  insert into public.goal_contributions (household_id, goal_id, amount, contributed_on) values
    (hid, g_holiday,    400.00, current_date - 80),
    (hid, g_holiday,    200.00, current_date - 50),
    (hid, g_holiday,    200.00, current_date - 20),
    (hid, g_emergency, 3500.00, current_date - 90),
    (hid, g_emergency,  150.00, current_date - 55),
    (hid, g_emergency, -100.00, current_date - 40),
    (hid, g_emergency,  150.00, current_date - 25);

  -- ---------- debts ----------
  insert into public.debts (household_id, direction, counterparty, title, principal, interest_rate, installments_total, installment_amount, due_day, started_on)
  values (hid, 'i_owe', 'Demo Bank', 'Car loan', 9600.00, 6.90, 60, 189.60, 5, (current_date - interval '14 months')::date)
  returning id into d_car;
  insert into public.debt_payments (household_id, debt_id, amount, paid_on)
  select hid, d_car, 160.00, (current_date - make_interval(months => n))::date from generate_series(1, 14) n;
  insert into public.debts (household_id, direction, counterparty, title, principal, started_on)
  values (hid, 'owed_to_me', 'Joana', 'Concert tickets', 90.00, current_date - 7) returning id into d_joana;
  insert into public.debt_payments (household_id, debt_id, amount, paid_on) values (hid, d_joana, 45.00, current_date - 7);

  -- ---------- tasks: two lists plus the inbox; overdue, today, done today, this week, undated,
  -- one weekly repeating task and one task with subtasks ----------
  insert into public.task_lists (household_id, name, sort_order) values (hid, 'Home', 1) returning id into l_home;
  insert into public.task_lists (household_id, name, sort_order) values (hid, 'Work', 2) returning id into l_work;
  insert into public.tasks (household_id, list_id, title, due_on, priority, repeat_frequency, completed_at, completed_by, created_by) values
    (hid, null,   'Book the Polo inspection',           current_date - 2, 'high',   null,     null, null, uid),
    (hid, l_home, 'Pay the electricity bill',           current_date,     'high',   null,     null, null, uid),
    (hid, l_home, 'Buy food for Luna',                  current_date,     'medium', null,     null, null, uid),
    (hid, l_home, 'Take out the recycling',             current_date,     'low',    'weekly', null, null, uid),
    (hid, l_home, 'Call the plumber',                   current_date,     'medium', null,     now(), uid, uid),
    (hid, l_work, 'Send the invoice to the accountant', current_date,     'low',    null,     now(), uid, uid),
    (hid, null,   'Renew the passport',                 current_date + 3, 'medium', null,     null, null, uid),
    (hid, l_home, 'Clean the gutters',                  current_date + 5, 'low',    null,     null, null, uid);
  insert into public.tasks (household_id, title, priority, created_by)
  values (hid, 'Plan the Azores trip', 'low', uid) returning id into t_trip;
  insert into public.tasks (household_id, parent_id, title, completed_at, completed_by, created_by) values
    (hid, t_trip, 'Choose the dates', now(), uid, uid),
    (hid, t_trip, 'Book the flights', null,  null, uid),
    (hid, t_trip, 'Book a car',       null,  null, uid);

  -- Shopping list: items by aisle (section), two already in the cart.
  insert into public.task_lists (household_id, name, kind) values (hid, 'Shopping', 'shopping') returning id into l_shop;
  insert into public.tasks (household_id, list_id, title, quantity, section, completed_at, completed_by, created_by) values
    (hid, l_shop, 'Bananas',     '1 kg', 'produce', null,  null, uid),
    (hid, l_shop, 'Tomatoes',    null,   'produce', null,  null, uid),
    (hid, l_shop, 'Milk',        '2 L',  'dairy',   null,  null, uid),
    (hid, l_shop, 'Yoghurts',    '6',    'dairy',   null,  null, uid),
    (hid, l_shop, 'AA batteries', null,  null,      null,  null, uid),
    (hid, l_shop, 'Bread',       null,   'bakery',  now(), uid, uid),
    (hid, l_shop, 'Coffee',      '2',    'pantry',  now(), uid, uid);

  -- Habits (personal, so user_id is passed: auth.uid() is null here). Read daily, done the last
  -- 5 days; water 8 a day; gym Monday, Wednesday and Friday.
  insert into public.habits (user_id, name, target_per_day, days_of_week, starts_on)
  values (uid, 'Read 20 minutes', 1, '{1,2,3,4,5,6,7}', current_date - 30) returning id into h_read;
  insert into public.habits (user_id, name, target_per_day, days_of_week, starts_on)
  values (uid, 'Drink water', 8, '{1,2,3,4,5,6,7}', current_date - 30) returning id into h_water;
  insert into public.habits (user_id, name, days_of_week, starts_on) values (uid, 'Gym', '{1,3,5}', current_date - 30);
  insert into public.habit_logs (habit_id, user_id, log_date, times)
  select h_read, uid, current_date - n, 1 from generate_series(1, 5) n
  union all select h_water, uid, current_date - n, 8 from generate_series(1, 2) n
  union all select h_water, uid, current_date, 5;

  -- Notes (author_id passed: auth.uid() is null here): a pinned shared one, a private one, a recipe.
  insert into public.notes (household_id, author_id, title, body, tags, pinned, visibility) values
    (hid, uid, 'Gate code and Wi-Fi', E'Gate: press the button twice.\nWi-Fi: network Vida.', '{home}', true, 'household'),
    (hid, uid, 'Ideas for Ana''s birthday', 'Dinner at the usual place, a book from her list.', '{}', false, 'private'),
    (hid, uid, 'Orange cake', E'4 eggs\n200 g sugar\nZest of 2 oranges', '{recipes}', false, 'household');

  -- Reminders (Life tab): the Polo's inspection, insurance and road tax, Luna's vaccine, and one
  -- with no thing. Yearly ones create the next when ticked (trigger reminders_spawn_next).
  insert into public.reminders (household_id, entity_id, category, title, due_on, remind_days_before, repeat_frequency, created_by) values
    (hid, e_polo, 'inspection', 'Periodic inspection', current_date + 5,  14, 'yearly', uid),
    (hid, e_polo, 'insurance',  'Car insurance',       current_date + 80, 30, 'yearly', uid),
    (hid, e_polo, 'tax',        'Road tax (IUC)',      current_date - 3,  7,  null,     uid),
    (hid, e_luna, 'vaccine',    'Rabies vaccine',      current_date + 14, 7,  'yearly', uid),
    (hid, null,   'document',   'Renew ID card',       current_date + 30, 30, null,     uid);

  -- Personal goals (Life → Goals; personal, so user_id is passed): books by the end of next year,
  -- km by next month (it shows on Today), with some progress logged.
  insert into public.personal_goals (user_id, title, target_value, unit, target_date)
  values (uid, 'Read 12 books', 12, 'books', make_date(extract(year from current_date)::int + 1, 12, 31)) returning id into p_read;
  insert into public.personal_goals (user_id, title, target_value, unit, target_date)
  values (uid, 'Run 100 km', 100, 'km', current_date + 20) returning id into p_run;
  insert into public.personal_goal_logs (goal_id, user_id, amount, logged_on) values
    (p_read, uid, 1, current_date - 60), (p_read, uid, 2, current_date - 20),
    (p_run, uid, 40, current_date - 15), (p_run, uid, 12.5, current_date - 5), (p_run, uid, 7.5, current_date - 1);

  raise notice 'seed: household % created with demo data', hid;
end $$;
