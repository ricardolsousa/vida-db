"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import type { Locale } from "@/i18n/locales";
import { field, UUID } from "@/lib/form";
import { isValidIsoDate } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { parseMoneyInput } from "@/lib/money-input";
import { addPeriod, RECURRING_FREQUENCIES } from "@/lib/recurring";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/types/actions";
import type { SupabaseServerClient } from "@/types/supabase";
import { isRecurringKind } from "@/types/db";

// RLS keeps payments inside the household; the composite foreign keys reject an account or
// category from another household. Paying goes through mark_recurring_paid, which adds the
// transaction and moves the date on in one step.

const NAME_MAX = 60;
const errors = () => getTranslations("Recurring.errors");

function refresh(id?: string) {
  revalidatePath("/finance", "layout");
  revalidatePath("/");
  if (id) revalidatePath(`/finance/recurring/${id}`);
}

async function parseItem(fd: FormData) {
  const [t, locale] = await Promise.all([errors(), getLocale()]);
  const kind = field(fd, "kind");
  if (!isRecurringKind(kind)) return { error: t("kind") };
  const name = field(fd, "name").replace(/\s+/g, " ");
  if (!name) return { error: t("name") };
  if (name.length > NAME_MAX) return { error: t("tooLong", { max: NAME_MAX }) };
  const amount = parseMoneyInput(field(fd, "amount"), locale as Locale);
  if (!amount || amount <= 0) return { error: t("amount") };
  const frequency = field(fd, "frequency");
  if (!(RECURRING_FREQUENCIES as readonly string[]).includes(frequency)) return { error: t("repeat") };
  const next = field(fd, "next_due_on");
  if (!isValidIsoDate(next)) return { error: t("date") };
  const ends = field(fd, "ends_on");
  if (ends && !isValidIsoDate(ends)) return { error: t("date") };
  if (ends && ends < next) return { error: t("endsOn") };
  const account = field(fd, "account_id");
  if (!UUID.test(account)) return { error: t("account") };
  const category = field(fd, "category_id");
  if (category && !UUID.test(category)) return { error: t("category") };
  const remind = Number(field(fd, "remind_days_before"));
  if (!Number.isInteger(remind) || remind < 0 || remind > 60) return { error: t("remind") };
  return {
    data: {
      kind,
      name,
      amount,
      frequency: frequency as (typeof RECURRING_FREQUENCIES)[number],
      next_due_on: next,
      ends_on: ends || null,
      account_id: account,
      category_id: category || null,
      remind_days_before: remind,
    },
  };
}

// The category must match the kind: income categories for income, expense ones otherwise.
async function categoryFits(supabase: SupabaseServerClient, categoryId: string | null, kind: string) {
  if (!categoryId) return true;
  const { data } = await supabase.from("categories").select("kind").eq("id", categoryId).maybeSingle();
  return data?.kind === (kind === "income" ? "income" : "expense");
}

export async function createRecurring(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const item = await parseItem(fd);
  if ("error" in item) return item;
  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);
  if (!(await categoryFits(supabase, item.data.category_id, item.data.kind))) return { error: t("category") };
  const { data, error } = await supabase
    .from("recurring_items")
    .insert({ household_id: householdId, ...item.data })
    .select("id")
    .single();
  if (error) return { error: error.code === "23503" ? t("account") : t("save") };
  refresh();
  redirect(`/finance/recurring/${data.id}`);
}

export async function updateRecurring(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id)) return { error: t("notFound") };
  const item = await parseItem(fd);
  if ("error" in item) return item;
  const supabase = await createClient();
  if (!(await categoryFits(supabase, item.data.category_id, item.data.kind))) return { error: t("category") };
  const { data, error } = await supabase.from("recurring_items").update(item.data).eq("id", id).select("id");
  if (error) return { error: error.code === "23503" ? t("account") : t("save") };
  if (!data?.length) return { error: t("notFound") };
  refresh(id);
  redirect(`/finance/recurring/${id}`);
}

export async function deleteRecurring(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("notFound") };
  const supabase = await createClient();
  // Its transactions stay (recurring_id is set to null by the foreign key).
  const { data, error } = await supabase.from("recurring_items").delete().eq("id", id).select("id");
  if (error) return { error: t("delete") };
  if (!data?.length) return { error: t("notFound") };
  refresh();
  redirect("/finance/recurring");
}

// "Mark as paid / received": `due` is the date the page showed, so a second tap (or another
// member who already paid it) is refused instead of paying twice.
export async function markPaid(id: string, due: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const [t, locale] = await Promise.all([errors(), getLocale()]);
  if (!UUID.test(id) || !isValidIsoDate(due)) return { error: t("notFound") };
  const amount = parseMoneyInput(field(fd, "amount"), locale as Locale);
  if (!amount || amount <= 0) return { error: t("amount") };
  const on = field(fd, "occurred_on");
  if (!isValidIsoDate(on)) return { error: t("date") };
  const account = field(fd, "account_id");
  if (!UUID.test(account)) return { error: t("account") };

  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_recurring_paid", { p_id: id, p_due: due, p_amount: amount, p_on: on, p_account: account });
  if (error) {
    if (error.code === "VR001") {
      refresh(id);
      return { error: t("stale") };
    }
    return { error: error.code === "P0002" ? t("notFound") : error.code === "23503" ? t("account") : t("save") };
  }
  refresh(id);
  return { ok: true };
}

// "Skip this one": moves on one period without a transaction (same double-tap guard).
export async function skipRecurring(id: string, due: string): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id) || !isValidIsoDate(due)) return { error: t("notFound") };
  const supabase = await createClient();
  const { data: item } = await supabase.from("recurring_items").select("frequency, interval_count").eq("id", id).maybeSingle();
  if (!item) return { error: t("notFound") };
  const { data, error } = await supabase
    .from("recurring_items")
    .update({ next_due_on: addPeriod(due, item.frequency, item.interval_count) })
    .eq("id", id)
    .eq("next_due_on", due)
    .select("id");
  if (error) return { error: t("save") };
  refresh(id);
  if (!data?.length) return { error: t("stale") };
  return { ok: true };
}

// Pause (stops showing in Today and in this month's total) or resume.
export async function setPaused(id: string, paused: boolean): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id)) return { error: t("notFound") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recurring_items")
    .update({ paused_at: paused ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };
  refresh(id);
  return { ok: true };
}
