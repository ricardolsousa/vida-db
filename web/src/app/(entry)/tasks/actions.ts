"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { field, UUID } from "@/lib/form";
import { isValidIsoDate } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { findShoppingListId, isShoppingSection, QUANTITY_MAX } from "@/lib/shopping";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/types/actions";
import { isFrequency, isPriority, type Frequency } from "@/types/db";

const TITLE_MAX = 200;
const NOTES_MAX = 2000;
const LIST_NAME_MAX = 60;

// RLS keeps every write inside the user's household; composite foreign keys reject a list or
// parent from another household.
const errors = () => getTranslations("Tasks.errors");
type Errors = Awaited<ReturnType<typeof errors>>;

// Required one-line text (inner spaces collapsed) of at most `max` characters.
function requiredText(t: Errors, value: string, empty: "title" | "listName", max: number): { error: string } | { text: string } {
  const text = value.replace(/\s+/g, " ");
  if (!text) return { error: t(empty) };
  if (text.length > max) return { error: t("titleTooLong", { max }) };
  return { text };
}

// Fields of the shared task form. Subtasks only send title, date, priority and notes.
async function parseTask(fd: FormData) {
  const t = await errors();
  const title = requiredText(t, field(fd, "title"), "title", TITLE_MAX);
  if ("error" in title) return title;

  const dueOn = field(fd, "due_on");
  if (dueOn && !isValidIsoDate(dueOn)) return { error: t("date") };

  const priority = field(fd, "priority");
  if (!isPriority(priority)) return { error: t("priority") };

  const notes = field(fd, "notes").slice(0, NOTES_MAX);
  const data = { title: title.text, due_on: dueOn || null, priority, notes: notes || null };
  if (!fd.has("list_id")) return { data };

  // "" = inbox. Repeating needs a date: the database creates the next one from it.
  const listId = field(fd, "list_id");
  if (listId && !UUID.test(listId)) return { error: t("list") };
  const repeat = field(fd, "repeat");
  let repeatFrequency: Frequency | null = null;
  if (repeat) {
    if (!isFrequency(repeat)) return { error: t("repeat") };
    if (!dueOn) return { error: t("repeatNeedsDate") };
    repeatFrequency = repeat;
  }
  return { data: { ...data, list_id: listId || null, repeat_frequency: repeatFrequency } };
}

function refresh() {
  revalidatePath("/tasks", "layout"); // lists, views and task screens
  revalidatePath("/"); // Today lists due tasks
}

// Back to the parent task for a subtask, to the list otherwise.
function done(parentId?: string | null): never {
  refresh();
  redirect(parentId ? `/tasks/${parentId}` : "/tasks");
}

export async function createTask(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = await parseTask(fd);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);
  const { error } = await supabase.from("tasks").insert({ ...parsed.data, household_id: householdId });
  if (error) return { error: (await errors())("save") };
  done();
}

export async function updateTask(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id)) return { error: t("notFound") };
  const parsed = await parseTask(fd);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").update(parsed.data).eq("id", id).select("parent_id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  done(data[0].parent_id);
}

// Deleting a task deletes its subtasks (on delete cascade).
export async function deleteTask(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("notFound") };

  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").delete().eq("id", id).select("parent_id");
  if (error) return { error: t("delete") };
  if (!data?.length) return { error: t("notFound") };
  done(data[0].parent_id);
}

// Tick / untick from a list. A repeating task spawns its next one in the database (trigger).
export async function setTaskDone(id: string, isDone: boolean): Promise<{ error?: string }> {
  if (!UUID.test(id)) return { error: "not found" };
  const supabase = await createClient();
  const { userId } = await getHouseholdContext(supabase);
  const { error } = await supabase
    .from("tasks")
    .update(isDone ? { completed_at: new Date().toISOString(), completed_by: userId } : { completed_at: null, completed_by: null })
    .eq("id", id);
  if (error) return { error: (await errors())("save") };
  refresh();
  return {};
}

// ---------- subtasks ----------

// One level only: the parent must be a top-level task of the same household (RLS + composite FK).
export async function addSubtask(parentId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(parentId)) return { error: t("notFound") };
  const title = requiredText(t, field(fd, "title"), "title", TITLE_MAX);
  if ("error" in title) return title;

  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);
  const { error } = await supabase.from("tasks").insert({ household_id: householdId, parent_id: parentId, title: title.text });
  if (error) return { error: t("save") };
  refresh();
  return { ok: true };
}

// ---------- lists ----------

// The inline add form posts "title"; the list edit form posts "name".
const listName = (t: Errors, fd: FormData) =>
  requiredText(t, field(fd, "name") || field(fd, "title"), "listName", LIST_NAME_MAX);

export async function createList(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const name = listName(t, fd);
  if ("error" in name) return name;

  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);
  const { error } = await supabase.from("task_lists").insert({ household_id: householdId, name: name.text });
  if (error) return { error: t("save") };
  refresh();
  return { ok: true };
}

export async function updateList(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id)) return { error: t("notFound") };
  const name = listName(t, fd);
  if ("error" in name) return name;

  const supabase = await createClient();
  const { data, error } = await supabase.from("task_lists").update({ name: name.text }).eq("id", id).select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect("/tasks/lists");
}

// The list's tasks go back to the inbox (on delete set null).
export async function deleteList(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("notFound") };

  const supabase = await createClient();
  const { data, error } = await supabase.from("task_lists").delete().eq("id", id).select("id");
  if (error) return { error: t("delete") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect("/tasks/lists");
}

// ---------- shopping list ----------

// Optional quantity ("1 kg", "6"), one line.
function quantity(t: Errors, fd: FormData): { error: string } | { value: string | null } {
  const value = field(fd, "quantity").replace(/\s+/g, " ");
  if (value.length > QUANTITY_MAX) return { error: t("titleTooLong", { max: QUANTITY_MAX }) };
  return { value: value || null };
}

function shoppingDone(): never {
  refresh();
  redirect("/tasks/shopping");
}

// Adds an item (name + optional quantity, section "other"). The first item creates the
// household's shopping list.
export async function addShoppingItem(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const title = requiredText(t, field(fd, "title"), "title", TITLE_MAX);
  if ("error" in title) return title;
  const qty = quantity(t, fd);
  if ("error" in qty) return qty;

  const supabase = await createClient();
  const [{ householdId }, existing] = await Promise.all([getHouseholdContext(supabase), findShoppingListId(supabase)]);
  let listId = existing;
  if (!listId) {
    const name = (await getTranslations("Tasks.shopping"))("title");
    const created = await supabase
      .from("task_lists")
      .insert({ household_id: householdId, name, kind: "shopping" })
      .select("id")
      .single();
    if (created.error) return { error: t("saveItem") };
    listId = created.data.id;
  }
  const { error } = await supabase
    .from("tasks")
    .insert({ household_id: householdId, list_id: listId, title: title.text, quantity: qty.value });
  if (error) return { error: t("saveItem") };
  refresh();
  return { ok: true };
}

export async function updateShoppingItem(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id)) return { error: t("itemNotFound") };
  const title = requiredText(t, field(fd, "title"), "title", TITLE_MAX);
  if ("error" in title) return title;
  const qty = quantity(t, fd);
  if ("error" in qty) return qty;
  const section = field(fd, "section");
  if (!isShoppingSection(section)) return { error: t("section") };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({ title: title.text, quantity: qty.value, section: section === "other" ? null : section })
    .eq("id", id)
    .select("id");
  if (error) return { error: t("saveItem") };
  if (!data?.length) return { error: t("itemNotFound") };
  shoppingDone();
}

export async function deleteShoppingItem(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("itemNotFound") };

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) return { error: t("deleteItem") };
  shoppingDone();
}

// "Clear bought": deletes the ticked items of the list (`id` = the shopping list).
export async function clearBought(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("clear") };

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").delete().eq("list_id", id).not("completed_at", "is", null);
  if (error) return { error: t("clear") };
  shoppingDone();
}
