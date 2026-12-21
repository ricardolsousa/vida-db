"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/types/actions";
import { expenseIncomeRow, field, optionalId, parseCommonFields } from "./fields";

// New expense, income or transfer. The user always enters a positive amount;
// the sign is applied here. Transfers only via create_transfer.
export async function addTransaction(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await getTranslations("AddTransaction.errors");

  const parsed = parseCommonFields(fd);
  if (!parsed.ok) return { error: t(parsed.error) };
  const { kind, amount, occurredOn, accountId } = parsed;

  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);

  if (kind === "transfer") {
    const toId = optionalId(fd, "to_account_id");
    if (!toId) return { error: t("destination") };
    if (toId === accountId) return { error: t("sameAccount") };
    const { error } = await supabase.rpc("create_transfer", {
      p_household: householdId,
      p_from: accountId,
      p_to: toId,
      p_amount: amount,
      p_on: occurredOn,
      p_note: field(fd, "merchant") || undefined,
    });
    if (error) return { error: t("saveTransfer") };
  } else {
    const { error } = await supabase.from("transactions").insert({
      household_id: householdId,
      ...expenseIncomeRow(fd, kind, amount, occurredOn, accountId),
    });
    if (error) return { error: t("saveTransaction") };
  }

  revalidatePath("/finance", "layout");
  revalidatePath("/");
  redirect("/finance/transactions");
}
