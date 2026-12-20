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
Validate `attributes` with Zod per `kind` in the Server Action (the DB only guarantees it is an object).
Each entity page combines: `reminders`, `transactions` (by `entity_id`), `documents`, `tasks`/`task_lists`, `notes`, and the specific tables below.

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
