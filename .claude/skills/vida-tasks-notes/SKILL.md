---
name: vida-tasks-notes
description: Vida's Tasks tab - tasks, subtasks, lists, shopping list, weekly planning, habits with streaks, notes (search, tags, private/shared) and the encrypted vault. Use when creating screens, actions or migrations in these areas.
---

# Vida · Tasks, habits, notes, vault

Read `vida-base` first. Schema: `references/0003_tasks_notes.sql`.

## Screens → suggested routes
Tasks `/tasks` · NewTask `/tasks/new` · TaskDetail `/tasks/[id]` · Week `/tasks/week` · Lists `/tasks/lists` · Shopping `/tasks/shopping` · Habits `/tasks/habits` · HabitDetail `/tasks/habits/[id]` · Vault `/life/vault`.

## Built so far
- `/tasks` (`?view=today|week|all`, links styled as the segmented control): Today = open tasks due today or earlier plus tasks completed today (`startOfDayIso` in the profile's time zone); Week = open tasks due within 6 days, by day (overdue counts as today); All = open tasks, dated first. Only top-level tasks (`parent_id is null`).
- Filters and sort (all views), in the URL: `status=open|done|any` (defaults: Today any, Week/All open), `priority` (repeatable), `date` (a day; replaces the view's window), `sort=priority` (enum order high → low, then date). Parsed in `tasks/filters.ts`; `FilterPanel` is the filter button in the page header (`<details>` whose GET form opens over the list, no client code; a coral count shows active filters); tab links keep the chosen filters (`viewHref`).
- `TaskCheck` (client): optimistic tick → `setTaskDone` Server Action (`completed_at`, `completed_by`).
- `/tasks/new` and `/tasks/[id]` share `TaskForm` (title, date — today by default —, priority, notes); delete with `ConfirmDeleteButton`. Actions in `app/(entry)/tasks/actions.ts`. The + button opens `/tasks/new` (TabBar `quickAdd`).

- **Lists are paused** (`LISTS_ENABLED = false` in `lib/task-lists.ts`): no Lists button, `/tasks/lists*` return 404, no list filter (`?list=` ignored), no List field (the form keeps the task's list in a hidden field) and no list names on rows. Tasks keep their `list_id`. Set it to true to bring everything below back.
- Lists: `/tasks/lists` (inbox + lists with open counts, inline "New list", pencil → `/tasks/lists/[id]` to rename/delete; deleting sends its tasks to the inbox). `list=inbox|<id>` filter; list name shown on rows; `/tasks/new?list=<id>` preselects. `loadTaskLists` in `lib/task-lists.ts`.
- Subtasks (one level): section on `/tasks/[id]` (tick, tap to edit, inline add); progress chip "2/5" on parent rows; a subtask's form has no list/repeat and returns to its parent.
- Repeat: "Repeat" select (frequency, interval 1) needs a date; the `tasks_spawn_next` trigger creates the next one when ticked. Repeat chip on rows.
- Shopping: `/tasks/shopping` (cart button in the Tasks header; no floating + there, `ownAdd` in `TabBar`). One list per household (`task_lists.kind = 'shopping'`), found with `findShoppingListId` and created by the first `addShoppingItem` (pages never write). Inline add = name + quantity (`InlineAddForm` `extra`). Items to buy grouped by aisle in shop order (`SHOPPING_SECTIONS` in `lib/shopping.ts`, stored as the key in `tasks.section`, null = "other"), ticked items under "In the cart" + "Clear bought" (`clearBought` deletes the ticked items). Tap an item → `/tasks/shopping/[id]` (name, quantity, section, delete). Shopping items are left out of the `/tasks` views (only the inbox and task lists).
- Habits: `/tasks/habits` (flame button in the Tasks header; the floating + opens `/tasks/habits/new` there). Habits due today (`isScheduled`: weekday in `days_of_week`, on or after `starts_on`) as `HabitCard`s: one tap marks it (target 1) or a −/count/+ counter (target > 1), streak from `rpc("habit_streak", {p_habit, p_as_of: today})` in the household's time zone, and the last 7 days as `HabitDay` buttons that mark or unmark a past day. Others under "Not today". All marks go through `setHabitTimes(habitId, day, times)` (upsert on `habit_id,log_date`; 0 deletes the log; no future days), optimistic in the card. `HabitForm` (name, times per day, weekday chips = checkboxes named `days`) for new/edit/delete; `starts_on` = today in the household's time zone. Helpers in `lib/habits.ts` (`isoWeekday`, `lastWeek`, `weekdayName`).
- Validation shared by the Tasks actions: `app/(entry)/tasks/validate.ts` (`errors`, `requiredText`).
- Forms use `useFormAction` (`lib/use-form-action.ts`) so values survive a validation error; `InlineAddForm` for one-field adds.

## Tasks (shared within the household)
- `task_lists.kind`: `tasks | shopping | packing`. `tasks.list_id null` = inbox.
- Subtasks: `parent_id` (deleting the parent deletes its children). Progress = completed/total.
- Complete = `update tasks set completed_at = now(), completed_by = auth.uid()`; untick = `completed_at = null`. Repeating tasks (`repeat_frequency` + `repeat_interval`, require `due_on`) create the next one **via trigger**; don't create it by hand.
- Shopping: use `section` (aisle) and `quantity`; group by `section` in the UI; "clear bought" = delete completed items from the list.
- Order: `sort_order` is a double (inserting between two = their average, avoids reordering everything).
- "Today" = `completed_at is null and due_on <= today`. Week = group by `due_on`.
- `assignee_id` assigns to a household member; link to `entity_id` (e.g. a "Trip to Lisbon" list).

## Habits (personal, not shared)
- `habits.days_of_week` ISO (1 = Monday … 7 = Sunday), `target_per_day`. Logged in `habit_logs (habit_id, log_date, times)`, primary key (habit_id, log_date): use upsert.
- Streak: `rpc("habit_streak", {p_habit})`; today not yet done doesn't break the streak; days outside `days_of_week` are ignored.
- `starts_on` limits the count; the 7/30-day calendar reads `habit_logs` by range.

## Notes
- `visibility`: `private` (author only) or `household`. Shared notes can be edited by members; only the author deletes.
- Built: `/tasks/notes` (notebook button in the Tasks header; the floating + opens `/tasks/notes/new`). Pinned first (`order pinned desc, updated_at desc`), then "Recent"; each card shows Private/Shared, the date and tags. Search (`?q=`) and tag chips (`?tag=`) filter the loaded list in code with `matchesSearch` (every word in title, text or tags, accents ignored) from `lib/notes.ts`: personal notes are few, and it finds partial words in both languages. If notes ever grow a lot, move to the `search` tsvector (`.textSearch`, 'portuguese' config) or ilike in the query.
- `NoteForm` (new/edit): title, text, Share switch and delete **only for the author** (`isAuthor`; others see "Shared with the household" and can still edit). The form sends `share_field` only with the switch, so a non-author's update never sends `visibility` (the `notes_guard` trigger would refuse it). New notes are private. Tags: comma separated, lower case, no repeats (`parseTags`, ≤ 10 of ≤ 30 chars). `updated_at` comes from the trigger.

## Vault (zero-knowledge)
The server **never** sees plain text. Client: PIN → PBKDF2/Argon2 with `kdf_salt` → key that decrypts `wrapped_key`; items in AES-GCM (`ciphertext`, `iv`). `key_check` validates the PIN on the client. Never log, send or search vault content on the server; no recovery if the PIN is lost (tell the user). Use WebCrypto, only in Client Components.

## Pitfalls
- Habits and the vault have no `household_id`; their policies use `user_id = auth.uid()`.
- `habit_logs.user_id` defaults to `auth.uid()`; when inserting with the service role, pass it explicitly.
