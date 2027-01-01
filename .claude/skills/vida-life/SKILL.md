---
name: vida-life
description: Vida's Life tab - home, cars (refuelling, inspection, insurance), pets (vaccines, weight), health and medication, documents with expiry dates, trips and reminders, all linked to entities. Use when creating entity pages, forms, queries or migrations in these areas.
---

# Vida · Home, cars, pets, health, documents, trips

Read `vida-base` first. Schema: `references/0004_life.sql`.

## Screens → suggested routes
Life `/life` · Home `/life/home` · Car `/life/cars/[id]` · Refuel `/life/cars/[id]/refuel` · Pets `/life/pets` · Pet `/life/pets/[id]` · Health `/life/health` · Documents `/life/documents` · Trips `/life/trips` · Vault `/life/vault` (see `vida-tasks-notes`).

## Model: everything is an entity
`entities(kind: property|vehicle|pet|person|appliance|trip, name, subtitle, attributes jsonb, photo_path)`. Type-specific data lives in `attributes`:
- vehicle `{plate, make, model, year, fuel}` · pet `{species, breed, birth_date, chip}` · property `{address, ownership, area_m2}` · person `{birth_date, sizes, gift_ideas}` · appliance `{brand, purchased_on, warranty_until, price}` · trip `{destination, starts_on, ends_on, budget}`.
Validate `attributes` per `kind` in the Server Action, by hand like the rest of the app (no Zod), and read them back through a helper that keeps only known, well-typed keys (`carAttributes` in `lib/life.ts`): the DB only guarantees it is an object.
Each entity page combines: `reminders`, `transactions` (by `entity_id`), `documents`, `tasks`/`task_lists`, `notes`, and the specific tables below.

## Built so far (part 1: cars and reminders)
- `/life`: open reminders due within `REMINDER_WINDOW_DAYS` (60, overdue included) with `ReminderRow` (`DoneCheck` tick + `DueBadge`), the Goals row, then the **sections grid** (`ThingTile`): Cars and Animals with their counts. A new kind = an entry in `THING_KINDS` (`lib/life.ts`: path, icon, tone from the design system), a tile here, a list page and a page that renders `ThingPage`.
- Each kind has a list (`/life/cars`, `/life/pets`: `ThingTile` cards + `AddTile`) and a page per thing (`/life/cars/[id]`, `/life/pets/[id]`) that loads the entity and passes its details to the shared `ThingPage` (header with edit, `dl` of details, every open reminder, latest 10 expenses with `entity_id`).
- Cars: `CarForm` (name, make, model, year, plate upper-cased, fuel from `FUELS`); `subtitle` = `carSubtitle()` ("VW Polo · 2019"), stored. Animals: `PetForm` (name, species from `SPECIES`, breed, birth date, microchip); the line "Cat · 4 years" is worked out when shown (`petLine`, `age`), never stored, since age changes. Things are archived with `archiveThing` (back to the kind's list). Animals can also be deleted for good with `deletePet` (from their edit form, two taps): the database removes their reminders, health records and medications (on delete cascade), and their transactions stay in Finance, unlinked (set null). Cars are only archived.
- Reminders: `(entry)/life/reminders/new` (`?entity=` links it and returns to that thing's page) and `/[id]` (`?from=thing` returns to the thing's page). The return path is sent as `return_to` and only followed if `isThingPagePath` and it's the reminder's thing. Title, type (`REMINDER_CATEGORIES`), date, warn days, repeat, optional thing (`loadThings`). `setReminderDone` only marks done (no undo: the repeat trigger would create the next one twice). Actions in `(entry)/life/actions.ts`; `refresh()` revalidates `/life` and `/` (Today lists reminders, rows link to `/life/reminders/[id]`).

## Goals (part 1: savings)
- `/life/goals` (row on `/life` with the totals; the floating + opens `/life/goals/new`): open goals, then "Reached" (saved ≥ target, derived; `completed_at` isn't used). `GoalSummary`: saved of target, bar, and one line from `projection(goal, today)` in `lib/goals.ts`: with a date, how much a month is needed (counting this month); date passed, how much is left (coral); with only a monthly amount, the month it gets there; neither, a hint. Months read "agosto de 2027" / "August 2027" (`monthYear`).
- `/life/goals/[id]`: progress, `ContributionForm` (Put aside / Take out + amount; stored positive / negative, dated today in the household's time zone; clears after saving) and the history. No floating + there (`ownAdd`). Contributions are a record only: they don't create transactions or move money.
- `GoalForm` (new/edit): name, target, by when and per month (optional, they drive the forecast), kept in (account, optional); archive, never delete.
- Personal goals (part 2): a number and a unit ("Read 12 books", "Run 500 km"); **personal like habits** (RLS on `user_id`, migration `20261229000001_personal_goals.sql`: `personal_goals`, `personal_goal_logs` with the `(goal_id, user_id)` FK, view `v_personal_goal_progress`). `/life/goals` lists them under "Goals"/"Metas" next to savings; reached ones of both types share "Reached". `/life/goals/personal/[id]`: `TargetSummary` + `LogForm` (any non-zero number; a negative one fixes a mistake) + the log. New/edit/archive in `(entry)/life/goals/personal` (`TargetForm`); "new" has `GoalTypeSwitch` (Savings / Goal) on both forms. `targetProjection`: with a date, how much a month in the unit; passed, what's left (coral); no date, what's left. Numbers via `formatQuantity`.
- A personal goal with a date within 30 days that isn't reached shows on Today's "Needs attention" (`loadAttention`, kind `goal`). The Life row says how many goals (both types) are in progress.
- Milestone goals (a checklist) were left out for now.

## Specific tables
- **Reminders** `reminders` (`category`, `due_on`, `remind_days_before`, `repeat_*`, `snoozed_until`). Completing a repeating one creates the next via trigger. Inspection, insurance, road tax (IUC), vaccine, warranty, birthday.
- **Cars** `vehicle_fuel_logs` (unique per `(entity_id, odometer_km)`; `price_per_liter` is generated). Consumption: view `v_vehicle_fuel_stats` (L/100 km between full tanks; `full_tank=false` is added to the next one). When logging a refuel, also create the expense (Car category, `entity_id`) and store `transaction_id`.
- **Measurements** `measurements(metric snake_case, value, unit)`: `weight_kg`, `bp_systolic`, `bp_diastolic`, `heart_rate`, `sleep_hours`. Chart series by `(entity_id, metric, measured_at)`.
- **Health** `medications` (+ `medication_logs`, unique per `scheduled_for`) and `health_events`. Logging a vaccine with `next_due_on` creates the reminder **via trigger** (don't duplicate it).
- **Documents** `documents`: file in the private `documents` bucket, path `<household_id>/<uuid>-<name>`; `storage_path` must start with the household id (check). Upload: 1st `storage.upload`, 2nd insert into the table; if the insert fails, delete the file. Expiry `expires_on` + `remind_days_before` feeds the Today screen. Photos go in the `photos` bucket. Read URLs = `createSignedUrl` (private bucket), never public.
- **Trips**: `trip` entity + a `packing` list (`task_lists.kind`) + expenses linked by `entity_id` for the trip budget.

## Rules
- Archive entities instead of deleting them (`archived_at`); deleting an entity deletes reminders, refuels, measurements and health records (cascade) but only unlinks documents and transactions (`set null`).
- Health data is sensitive (GDPR): never in logs or analytics; full export/deletion must exist.
- No medical advice: record and remind, don't diagnose.
- Reminder dates are local calendar days; display them with `daysLabel()`.
