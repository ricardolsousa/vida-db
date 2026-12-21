"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import type { Database } from "@/lib/database.types";
import { getHouseholdContext } from "@/lib/household";
import { parseMoneyInput } from "@/lib/money-input";
import { createClient } from "@/lib/supabase/server";

export type AccountState = { error?: string } | null;

type AccountType = Database["public"]["Enums"]["account_type"];
type AccountFields = Pick<
  Database["public"]["Tables"]["accounts"]["Insert"],
  "name" | "type" | "institution" | "opening_balance" | "last4" | "credit_limit" | "statement_day"
>;

const ACCOUNT_TYPES: readonly AccountType[] = ["checking", "savings", "credit_card", "cash", "investment"];
const NAME_MAX = 60;
const INSTITUTION_MAX = 60;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function field(fd: FormData, k: string) {
  return String(fd.get(k) ?? "").trim();
}

// Validates the shared form. Card fields are only kept for credit cards (cleared otherwise).
async function parseAccount(fd: FormData): Promise<{ data: AccountFields } | { error: string }> {
  const [t, locale] = await Promise.all([getTranslations("Accounts.errors"), getLocale()]);

  const name = field(fd, "name").replace(/\s+/g, " ");
  if (!name) return { error: t("name") };
  if (name.length > NAME_MAX) return { error: t("nameTooLong", { max: NAME_MAX }) };

  const type = field(fd, "type") as AccountType;
  if (!ACCOUNT_TYPES.includes(type)) return { error: t("type") };

  const institution = field(fd, "institution").replace(/\s+/g, " ");
  if (institution.length > INSTITUTION_MAX) return { error: t("institution", { max: INSTITUTION_MAX }) };

  const openingBalance = parseMoneyInput(field(fd, "opening_balance"), locale, 0);
  if (openingBalance === undefined) return { error: t("openingBalance") };

  const data: AccountFields = {
    name,
    type,
    institution: institution || null,
    opening_balance: openingBalance,
    last4: null,
    credit_limit: null,
    statement_day: null,
  };

  if (type === "credit_card") {
    const last4 = field(fd, "last4");
    if (last4 && !/^\d{4}$/.test(last4)) return { error: t("last4") };

    const creditLimit = parseMoneyInput(field(fd, "credit_limit"), locale);
    if (creditLimit === undefined || (creditLimit !== null && creditLimit < 0)) return { error: t("creditLimit") };

    const dayText = field(fd, "statement_day");
    const day = dayText ? Number(dayText) : null;
    if (day !== null && !(Number.isInteger(day) && day >= 1 && day <= 31)) return { error: t("statementDay") };

    Object.assign(data, { last4: last4 || null, credit_limit: creditLimit, statement_day: day });
  }

  return { data };
}

function done(): never {
  revalidatePath("/finance", "layout"); // accounts list, Add screen, transactions
  revalidatePath("/"); // Today's total balance
  redirect("/finance/accounts");
}

export async function createAccount(_: AccountState, fd: FormData): Promise<AccountState> {
  const parsed = await parseAccount(fd);
  if ("error" in parsed) return parsed;

  const t = await getTranslations("Accounts.errors");
  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);

  // New accounts go to the end of this household's list (someone can belong to several households).
  const { data: last } = await supabase
    .from("accounts")
    .select("sort_order")
    .eq("household_id", householdId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("accounts").insert({
    ...parsed.data,
    household_id: householdId,
    sort_order: (last?.sort_order ?? 0) + 1,
  });
  if (error) return { error: t("save") };

  done();
}

export async function updateAccount(id: string, _: AccountState, fd: FormData): Promise<AccountState> {
  const t = await getTranslations("Accounts.errors");
  if (!UUID.test(id)) return { error: t("notFound") };

  const parsed = await parseAccount(fd);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  await getHouseholdContext(supabase); // signed in (getUser); RLS limits the update to the household

  const { data, error } = await supabase.from("accounts").update(parsed.data).eq("id", id).select("id");
  if (error) return { error: t("save") };
  if (!data?.length) return { error: t("notFound") };

  done();
}

// Accounts with transactions can't be deleted (on delete restrict): archive instead.
export async function archiveAccount(id: string, _: AccountState): Promise<AccountState> {
  return setArchived(id, true);
}

export async function restoreAccount(id: string, _: AccountState): Promise<AccountState> {
  return setArchived(id, false);
}

async function setArchived(id: string, archived: boolean): Promise<AccountState> {
  const t = await getTranslations("Accounts.errors");
  const failed = archived ? t("archive") : t("restore");
  if (!UUID.test(id)) return { error: t("notFound") };

  const supabase = await createClient();
  await getHouseholdContext(supabase);

  const { data, error } = await supabase
    .from("accounts")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error) return { error: failed };
  if (!data?.length) return { error: t("notFound") };

  done();
}
