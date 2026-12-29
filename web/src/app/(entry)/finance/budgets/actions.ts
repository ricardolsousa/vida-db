"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import type { Locale } from "@/i18n/locales";
import { field, UUID } from "@/lib/form";
import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { parseMoneyInput } from "@/lib/money-input";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/types/actions";

// RLS keeps budgets inside the household; the (category_id, household_id) foreign key rejects a
// category from another household. One budget per category: the category can't change once set
// (delete and add another), and a new amount applies to this month on (only this month is shown).

// Monthly amount (> 0, in the UI language's format) and warning % (1–100).
async function parseLimits(fd: FormData): Promise<{ data: { amount: number; warn_at_pct: number } } | { error: string }> {
  const [t, locale] = await Promise.all([getTranslations("Budgets.errors"), getLocale()]);
  const amount = parseMoneyInput(field(fd, "amount"), locale as Locale);
  if (!amount || amount <= 0) return { error: t("amount") };
  const warn = Number(field(fd, "warn_at_pct"));
  if (!Number.isInteger(warn) || warn < 1 || warn > 100) return { error: t("warn") };
  return { data: { amount, warn_at_pct: warn } };
}

function done(): never {
  revalidatePath("/finance", "layout");
  revalidatePath("/");
  redirect("/finance/budgets");
}

export async function createBudget(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await getTranslations("Budgets.errors");
  const categoryId = field(fd, "category_id");
  if (!UUID.test(categoryId)) return { error: t("category") };
  const limits = await parseLimits(fd);
  if ("error" in limits) return limits;

  const supabase = await createClient();
  const { householdId, timezone } = await getHouseholdContext(supabase);
  const existing = await supabase.from("budgets").select("id").eq("category_id", categoryId).is("ends_on", null).limit(1);
  if (existing.error) return { error: t("save") };
  if (existing.data.length) return { error: t("duplicate") };

  // Starts this month in the household's time zone.
  const { error } = await supabase
    .from("budgets")
    .insert({ household_id: householdId, category_id: categoryId, starts_on: `${todayIn(timezone).slice(0, 8)}01`, ...limits.data });
  if (error) return { error: error.code === "23505" ? t("duplicate") : t("save") };
  done();
}

export async function updateBudget(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await getTranslations("Budgets.errors");
  if (!UUID.test(id)) return { error: t("notFound") };
  const limits = await parseLimits(fd);
  if ("error" in limits) return limits;

  const supabase = await createClient();
  const { data, error } = await supabase.from("budgets").update(limits.data).eq("id", id).select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  done();
}

export async function deleteBudget(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await getTranslations("Budgets.errors");
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("notFound") };

  const supabase = await createClient();
  const { data, error } = await supabase.from("budgets").delete().eq("id", id).select("id");
  if (error) return { error: t("delete") };
  if (!data?.length) return { error: t("notFound") };
  done();
}
