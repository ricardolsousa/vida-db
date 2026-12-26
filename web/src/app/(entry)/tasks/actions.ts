"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { field, UUID } from "@/lib/form";
import { isValidIsoDate } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/types/actions";
import { isPriority } from "@/types/db";

const TITLE_MAX = 200;
const NOTES_MAX = 2000;

// Fields of the shared form. RLS keeps every write inside the user's household.
async function parseTask(fd: FormData) {
  const t = await getTranslations("Tasks.errors");
  const title = field(fd, "title").replace(/\s+/g, " ");
  if (!title) return { error: t("title") };
  if (title.length > TITLE_MAX) return { error: t("titleTooLong", { max: TITLE_MAX }) };

  const dueOn = field(fd, "due_on");
  if (dueOn && !isValidIsoDate(dueOn)) return { error: t("date") };

  const priority = field(fd, "priority");
  if (!isPriority(priority)) return { error: t("priority") };

  const notes = field(fd, "notes").slice(0, NOTES_MAX);
  return { data: { title, due_on: dueOn || null, priority, notes: notes || null } };
}

function done(): never {
  revalidatePath("/tasks");
  revalidatePath("/"); // Today lists due tasks
  redirect("/tasks");
}

export async function createTask(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = await parseTask(fd);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);
  const { error } = await supabase.from("tasks").insert({ ...parsed.data, household_id: householdId });
  if (error) return { error: (await getTranslations("Tasks.errors"))("save") };
  done();
}

export async function updateTask(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await getTranslations("Tasks.errors");
  if (!UUID.test(id)) return { error: t("notFound") };
  const parsed = await parseTask(fd);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").update(parsed.data).eq("id", id).select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  done();
}

export async function deleteTask(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await getTranslations("Tasks.errors");
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("notFound") };

  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").delete().eq("id", id).select("id");
  if (error) return { error: t("delete") };
  if (!data?.length) return { error: t("notFound") };
  done();
}

// Tick / untick from the list. A repeating task spawns its next one in the database (trigger).
export async function setTaskDone(id: string, isDone: boolean): Promise<{ error?: string }> {
  if (!UUID.test(id)) return { error: "not found" };
  const supabase = await createClient();
  const { userId } = await getHouseholdContext(supabase);
  const { error } = await supabase
    .from("tasks")
    .update(isDone ? { completed_at: new Date().toISOString(), completed_by: userId } : { completed_at: null, completed_by: null })
    .eq("id", id);
  if (error) return { error: (await getTranslations("Tasks.errors"))("save") };
  revalidatePath("/tasks");
  revalidatePath("/");
  return {};
}
