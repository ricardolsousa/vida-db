"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { field, UUID } from "@/lib/form";
import { isValidIsoDate } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import {
  carSubtitle,
  isFuel,
  isSpecies,
  isThingKind,
  isThingPagePath,
  REMINDER_TITLE_MAX,
  thingPath,
  type CarAttributes,
  type PetAttributes,
} from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/types/actions";
import { isFrequency, isReminderCategory, type Frequency } from "@/types/db";

// RLS keeps things (entities: cars, animals) and reminders inside the household; the (entity_id, household_id)
// foreign key rejects a reminder linked to another household's thing. Completing a repeating
// reminder creates the next one (trigger reminders_spawn_next).

const errors = () => getTranslations("Life.errors");
const oneLine = (fd: FormData, k: string) => field(fd, k).replace(/\s+/g, " ");

function refresh() {
  revalidatePath("/life", "layout");
  revalidatePath("/"); // Today's "Needs attention" lists reminders
}

// ---------- cars ----------

async function parseCar(fd: FormData) {
  const t = await errors();
  const name = oneLine(fd, "name");
  if (!name) return { error: t("name") };
  for (const [k, max] of [["name", 60], ["make", 40], ["model", 40], ["plate", 15]] as const) {
    if (oneLine(fd, k).length > max) return { error: t("tooLong", { max }) };
  }
  const yearText = field(fd, "year");
  const maxYear = new Date().getUTCFullYear() + 1;
  const year = yearText ? Number(yearText) : undefined;
  if (year !== undefined && (!Number.isInteger(year) || year < 1900 || year > maxYear)) return { error: t("year", { max: maxYear }) };
  const fuel = field(fd, "fuel");
  if (fuel && !isFuel(fuel)) return { error: t("fuel") };

  const attributes: CarAttributes = {
    make: oneLine(fd, "make") || undefined,
    model: oneLine(fd, "model") || undefined,
    year,
    plate: oneLine(fd, "plate").toUpperCase() || undefined,
    fuel: isFuel(fuel) ? fuel : undefined,
  };
  const clean = Object.fromEntries(Object.entries(attributes).filter(([, v]) => v !== undefined));
  return { data: { name, subtitle: carSubtitle(attributes), attributes: clean } };
}

export async function createCar(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = await parseCar(fd);
  if ("error" in parsed) return parsed;
  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);
  const { data, error } = await supabase
    .from("entities")
    .insert({ household_id: householdId, kind: "vehicle", ...parsed.data })
    .select("id")
    .single();
  if (error) return { error: (await errors())("save") };
  refresh();
  redirect(thingPath("vehicle", data.id));
}

export async function updateCar(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id)) return { error: t("notFound") };
  const parsed = await parseCar(fd);
  if ("error" in parsed) return parsed;
  const supabase = await createClient();
  const { data, error } = await supabase.from("entities").update(parsed.data).eq("id", id).eq("kind", "vehicle").select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect(thingPath("vehicle", id));
}

// Things (cars, animals) are archived, not deleted: deleting would delete their reminders,
// refuels and health records too. Back to the list of its kind.
export async function archiveThing(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("notFound") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entities")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id)
    .in("kind", ["vehicle", "pet"])
    .select("kind");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect(isThingKind(data[0].kind) ? thingPath(data[0].kind) : "/life");
}

// ---------- animals ----------

// Delete an animal for good. The database removes its reminders, health records and medications
// with it (on delete cascade); its transactions stay in Finance, no longer linked (set null).
export async function deletePet(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("notFound") };
  const supabase = await createClient();
  const { data, error } = await supabase.from("entities").delete().eq("id", id).eq("kind", "pet").select("id");
  if (error) return { error: t("delete") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect(thingPath("pet"));
}

async function parsePet(fd: FormData) {
  const t = await errors();
  const name = oneLine(fd, "name");
  if (!name) return { error: t("name") };
  for (const [k, max] of [["name", 60], ["breed", 40], ["chip", 30]] as const) {
    if (oneLine(fd, k).length > max) return { error: t("tooLong", { max }) };
  }
  const species = field(fd, "species");
  if (species && !isSpecies(species)) return { error: t("species") };
  const birth = field(fd, "birth_date");
  if (birth && !isValidIsoDate(birth)) return { error: t("date") };
  const attributes: PetAttributes = {
    species: isSpecies(species) ? species : undefined,
    breed: oneLine(fd, "breed") || undefined,
    birth_date: birth || undefined,
    chip: oneLine(fd, "chip") || undefined,
  };
  const clean = Object.fromEntries(Object.entries(attributes).filter(([, v]) => v !== undefined));
  // The list line ("Cat · 4 years") is worked out when shown, since age changes.
  return { data: { name, subtitle: null, attributes: clean } };
}

export async function createPet(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = await parsePet(fd);
  if ("error" in parsed) return parsed;
  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);
  const { data, error } = await supabase
    .from("entities")
    .insert({ household_id: householdId, kind: "pet", ...parsed.data })
    .select("id")
    .single();
  if (error) return { error: (await errors())("save") };
  refresh();
  redirect(thingPath("pet", data.id));
}

export async function updatePet(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id)) return { error: t("notFound") };
  const parsed = await parsePet(fd);
  if ("error" in parsed) return parsed;
  const supabase = await createClient();
  const { data, error } = await supabase.from("entities").update(parsed.data).eq("id", id).eq("kind", "pet").select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect(thingPath("pet", id));
}

// ---------- reminders ----------

// Title, type, date, warning days, repeat and the optional thing it belongs to.
async function parseReminder(fd: FormData) {
  const t = await errors();
  const title = oneLine(fd, "title");
  if (!title) return { error: t("title") };
  if (title.length > REMINDER_TITLE_MAX) return { error: t("tooLong", { max: REMINDER_TITLE_MAX }) };
  const category = field(fd, "category");
  if (!isReminderCategory(category)) return { error: t("category") };
  const dueOn = field(fd, "due_on");
  if (!isValidIsoDate(dueOn)) return { error: t("date") };
  const warn = Number(field(fd, "remind_days_before"));
  if (!Number.isInteger(warn) || warn < 0 || warn > 365) return { error: t("warn") };
  const repeat = field(fd, "repeat");
  if (repeat && !isFrequency(repeat)) return { error: t("repeat") };
  const entityId = field(fd, "entity_id");
  if (entityId && !UUID.test(entityId)) return { error: t("entity") };

  return {
    data: {
      title,
      category,
      due_on: dueOn,
      remind_days_before: warn,
      repeat_frequency: (repeat || null) as Frequency | null,
      entity_id: entityId || null,
    },
  };
}

// After saving: back to the thing's page the form was opened from (`return_to`, checked to be one,
// and still the reminder's thing), else to Life.
function back(fd: FormData, entityId: string | null) {
  const to = field(fd, "return_to");
  return entityId && isThingPagePath(to) && to.endsWith(`/${entityId}`) ? to : "/life";
}

export async function createReminder(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = await parseReminder(fd);
  if ("error" in parsed) return parsed;
  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);
  const { error } = await supabase.from("reminders").insert({ household_id: householdId, ...parsed.data });
  if (error) return { error: (await errors())("save") };
  refresh();
  redirect(back(fd, parsed.data.entity_id));
}

export async function updateReminder(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id)) return { error: t("notFound") };
  const parsed = await parseReminder(fd);
  if ("error" in parsed) return parsed;
  const supabase = await createClient();
  const { data, error } = await supabase.from("reminders").update(parsed.data).eq("id", id).select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect(back(fd, parsed.data.entity_id));
}

export async function deleteReminder(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("notFound") };
  const supabase = await createClient();
  const { data, error } = await supabase.from("reminders").delete().eq("id", id).select("entity_id");
  if (error) return { error: t("delete") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect(back(fd, data[0].entity_id));
}

// Marks a reminder done (one tap; the next one of a repeating reminder appears on its own).
// Undoing isn't offered: the trigger would create the next one twice.
export async function setReminderDone(id: string, done: boolean): Promise<{ error?: string }> {
  if (!UUID.test(id) || !done) return {};
  const supabase = await createClient();
  const { error } = await supabase.from("reminders").update({ completed_at: new Date().toISOString() }).eq("id", id).is("completed_at", null);
  if (error) return { error: (await errors())("save") };
  refresh();
  return {};
}
