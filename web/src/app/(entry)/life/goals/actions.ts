"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import type { Locale } from "@/i18n/locales";
import { field, UUID } from "@/lib/form";
import { isValidIsoDate, todayIn } from "@/lib/format";
import { GOAL_NAME_MAX, TARGET_TITLE_MAX, TARGET_UNIT_MAX } from "@/lib/goals";
import { getHouseholdContext } from "@/lib/household";
import { parseMoneyInput } from "@/lib/money-input";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/types/actions";

// RLS keeps goals and contributions inside the household; the composite foreign keys reject an
// account or a goal from another household. Contributions are a record of money put aside (or
// taken out); they don't move money between accounts.

const errors = () => getTranslations("Goals.errors");

function refresh() {
  revalidatePath("/life", "layout");
}

// Name, target, optional date, optional monthly amount, optional account.
async function parseGoal(fd: FormData) {
  const [t, locale] = await Promise.all([errors(), getLocale()]);
  const name = field(fd, "name").replace(/\s+/g, " ");
  if (!name) return { error: t("name") };
  if (name.length > GOAL_NAME_MAX) return { error: t("tooLong", { max: GOAL_NAME_MAX }) };
  const target = parseMoneyInput(field(fd, "target_amount"), locale as Locale);
  if (!target || target <= 0) return { error: t("target") };
  const monthlyText = field(fd, "monthly_contribution");
  const monthly = monthlyText ? parseMoneyInput(monthlyText, locale as Locale) : null;
  if (monthlyText && (!monthly || monthly <= 0)) return { error: t("monthly") };
  const date = field(fd, "target_date");
  if (date && !isValidIsoDate(date)) return { error: t("date") };
  const accountId = field(fd, "account_id");
  if (accountId && !UUID.test(accountId)) return { error: t("account") };
  return {
    data: { name, target_amount: target, monthly_contribution: monthly, target_date: date || null, account_id: accountId || null },
  };
}

export async function createGoal(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = await parseGoal(fd);
  if ("error" in parsed) return parsed;
  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);
  const { data, error } = await supabase
    .from("savings_goals")
    .insert({ household_id: householdId, ...parsed.data })
    .select("id")
    .single();
  if (error) return { error: (await errors())("save") };
  refresh();
  redirect(`/life/goals/${data.id}`);
}

export async function updateGoal(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id)) return { error: t("notFound") };
  const parsed = await parseGoal(fd);
  if ("error" in parsed) return parsed;
  const supabase = await createClient();
  const { data, error } = await supabase.from("savings_goals").update(parsed.data).eq("id", id).select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect(`/life/goals/${id}`);
}

// Archived, not deleted: what was put aside stays on record.
export async function archiveGoal(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("notFound") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("savings_goals")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect("/life/goals");
}

// Money put aside (`kind` = "add") or taken out ("withdraw", stored negative), dated today in the
// household's time zone. Stays on the goal's page.
export async function addContribution(goalId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const [t, locale] = await Promise.all([errors(), getLocale()]);
  if (!UUID.test(goalId)) return { error: t("notFound") };
  const amount = parseMoneyInput(field(fd, "amount"), locale as Locale);
  if (!amount || amount <= 0) return { error: t("amount") };
  const sign = field(fd, "kind") === "withdraw" ? -1 : 1;

  const supabase = await createClient();
  const { householdId, timezone } = await getHouseholdContext(supabase);
  const { error } = await supabase
    .from("goal_contributions")
    .insert({ household_id: householdId, goal_id: goalId, amount: sign * amount, contributed_on: todayIn(timezone) });
  if (error) return { error: error.code === "23503" ? t("notFound") : t("save") };
  refresh();
  return { ok: true };
}

// ---------- personal goals (a number and a unit) ----------
// Personal: RLS limits them to the signed-in person (user_id defaults to auth.uid()), and the
// (goal_id, user_id) foreign key rejects a log on someone else's goal.

const targetErrors = () => getTranslations("Goals.targets.errors");

async function parseTarget(fd: FormData) {
  const [t, locale] = await Promise.all([targetErrors(), getLocale()]);
  const title = field(fd, "title").replace(/\s+/g, " ");
  if (!title) return { error: t("name") };
  if (title.length > TARGET_TITLE_MAX) return { error: t("tooLong", { max: TARGET_TITLE_MAX }) };
  const target = parseMoneyInput(field(fd, "target_value"), locale as Locale);
  if (!target || target <= 0) return { error: t("target") };
  const unit = field(fd, "unit").replace(/\s+/g, " ");
  if (!unit) return { error: t("unit") };
  if (unit.length > TARGET_UNIT_MAX) return { error: t("tooLong", { max: TARGET_UNIT_MAX }) };
  const date = field(fd, "target_date");
  if (date && !isValidIsoDate(date)) return { error: t("date") };
  return { data: { title, target_value: target, unit, target_date: date || null } };
}

export async function createTarget(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = await parseTarget(fd);
  if ("error" in parsed) return parsed;
  const supabase = await createClient();
  await getHouseholdContext(supabase); // signed in
  const { data, error } = await supabase.from("personal_goals").insert(parsed.data).select("id").single();
  if (error) return { error: (await targetErrors())("save") };
  refresh();
  redirect(`/life/goals/personal/${data.id}`);
}

export async function updateTarget(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await targetErrors();
  if (!UUID.test(id)) return { error: t("notFound") };
  const parsed = await parseTarget(fd);
  if ("error" in parsed) return parsed;
  const supabase = await createClient();
  const { data, error } = await supabase.from("personal_goals").update(parsed.data).eq("id", id).select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect(`/life/goals/personal/${id}`);
}

export async function archiveTarget(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await targetErrors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("notFound") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("personal_goals")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect("/life/goals");
}

// Logs progress (a negative number fixes a mistake), dated today in the household's time zone.
export async function logTarget(goalId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const [t, locale] = await Promise.all([targetErrors(), getLocale()]);
  if (!UUID.test(goalId)) return { error: t("notFound") };
  const value = parseMoneyInput(field(fd, "amount"), locale as Locale); // accepts "-1" to fix a mistake
  if (!value) return { error: t("amount") };

  const supabase = await createClient();
  const { timezone } = await getHouseholdContext(supabase);
  const { error } = await supabase
    .from("personal_goal_logs")
    .insert({ goal_id: goalId, amount: value, logged_on: todayIn(timezone) });
  if (error) return { error: error.code === "23503" ? t("notFound") : t("save") };
  refresh();
  return { ok: true };
}
