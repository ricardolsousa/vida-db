"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { field, UUID } from "@/lib/form";
import { isValidIsoDate, todayIn } from "@/lib/format";
import { HABIT_NAME_MAX, TARGET_MAX, WEEKDAYS } from "@/lib/habits";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/types/actions";
import { errors, requiredText } from "../validate";

// Habits are personal: RLS limits habits and habit_logs to the signed-in user (user_id defaults
// to auth.uid()), and the (habit_id, user_id) foreign key rejects a log on someone else's habit.

// Name, weekdays (checkboxes named "days", ISO 1–7) and times per day.
async function parseHabit(fd: FormData) {
  const t = await errors();
  const name = requiredText(t, field(fd, "name"), "habitName", HABIT_NAME_MAX);
  if ("error" in name) return name;

  const days = [...new Set(fd.getAll("days").map(Number))].sort((a, b) => a - b);
  if (!days.length || !days.every((d) => (WEEKDAYS as readonly number[]).includes(d))) return { error: t("days") };

  const target = Number(field(fd, "target_per_day"));
  if (!Number.isInteger(target) || target < 1 || target > TARGET_MAX) return { error: t("target", { max: TARGET_MAX }) };

  return { data: { name: name.text, days_of_week: days, target_per_day: target } };
}

function done(): never {
  revalidatePath("/tasks", "layout");
  redirect("/tasks/habits");
}

export async function createHabit(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = await parseHabit(fd);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { timezone } = await getHouseholdContext(supabase);
  // Starts today in the household's time zone (the column default is the server's date).
  const { error } = await supabase.from("habits").insert({ ...parsed.data, starts_on: todayIn(timezone) });
  if (error) return { error: (await errors())("saveHabit") };
  done();
}

export async function updateHabit(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id)) return { error: t("habitNotFound") };
  const parsed = await parseHabit(fd);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { data, error } = await supabase.from("habits").update(parsed.data).eq("id", id).select("id");
  if (error) return { error: t("saveHabit") };
  if (!data?.length) return { error: t("habitNotFound") };
  done();
}

// Deleting a habit deletes its logs (on delete cascade).
export async function deleteHabit(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("habitNotFound") };

  const supabase = await createClient();
  const { error } = await supabase.from("habits").delete().eq("id", id);
  if (error) return { error: t("deleteHabit") };
  done();
}

// How many times the habit was done on a day (today or a past day): 0 removes the log.
export async function setHabitTimes(habitId: string, day: string, times: number): Promise<{ error?: string }> {
  const t = await errors();
  if (!UUID.test(habitId) || !isValidIsoDate(day) || !Number.isInteger(times) || times < 0 || times > TARGET_MAX) {
    return { error: t("logDay") };
  }
  const supabase = await createClient();
  const { timezone } = await getHouseholdContext(supabase);
  if (day > todayIn(timezone)) return { error: t("logDay") };

  const { error } = times
    ? await supabase.from("habit_logs").upsert({ habit_id: habitId, log_date: day, times }, { onConflict: "habit_id,log_date" })
    : await supabase.from("habit_logs").delete().eq("habit_id", habitId).eq("log_date", day);
  if (error) return { error: t("logDay") };
  revalidatePath("/tasks/habits");
  return {};
}
