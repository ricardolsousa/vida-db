"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { expenseIncomeRow, field, optionalId, parseCommonFields } from "@/app/(entry)/finance/add/fields";
import type { ActionState } from "@/types/actions";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { transactionListHref } from "@/lib/transaction-list";

// Where to go after saving or deleting: the list with the filters it had, or the budget (validated).
const backTo = (fd: FormData) =>
  transactionListHref({ type: field(fd, "return_type"), month: field(fd, "return_month"), budget: field(fd, "return_budget") });

function revalidateFinance() {
  revalidatePath("/finance", "layout");
  revalidatePath("/");
}

// Edit an expense or income. The user enters a positive amount; the sign comes from the kind.
// Transfers are refused (two legs; changing them safely would need an RPC). RLS decides ownership:
// a row from another household is simply not found.
export async function updateTransaction(_: ActionState, fd: FormData): Promise<ActionState> {
  const [t, te] = await Promise.all([getTranslations("AddTransaction.errors"), getTranslations("EditTransaction.errors")]);

  const id = optionalId(fd, "id");
  if (!id) return { error: te("notFound") };

  const parsed = parseCommonFields(fd);
  if (!parsed.ok) return { error: t(parsed.error) };
  const { kind, amount, occurredOn, accountId } = parsed;
  if (kind === "transfer") return { error: te("transfer") };

  const supabase = await createClient();
  await getHouseholdContext(supabase); // signed in (getUser), or redirects to /login

  const { data: current, error: readError } = await supabase
    .from("transactions")
    .select("id, transfer_id")
    .eq("id", id)
    .maybeSingle();
  if (readError) return { error: t("saveTransaction") };
  if (!current) return { error: te("notFound") };
  if (current.transfer_id) return { error: te("transfer") };

  const { data, error } = await supabase
    .from("transactions")
    .update(expenseIncomeRow(fd, kind, amount, occurredOn, accountId))
    .eq("id", id)
    .is("transfer_id", null) // never touch a transfer leg, even if it changed in between
    .select("id");
  // No row back = RLS refused the write (e.g. a viewer) or it was deleted meanwhile.
  if (error || !data?.length) return { error: t("saveTransaction") };

  revalidateFinance();
  redirect(backTo(fd));
}

// Delete a transaction. A transfer is deleted whole: both legs, by transfer_id.
export async function deleteTransaction(_: ActionState, fd: FormData): Promise<ActionState> {
  const te = await getTranslations("EditTransaction.errors");

  const id = optionalId(fd, "id");
  if (!id) return { error: te("notFound") };

  const supabase = await createClient();
  await getHouseholdContext(supabase);

  const { data: current, error: readError } = await supabase
    .from("transactions")
    .select("id, transfer_id")
    .eq("id", id)
    .maybeSingle();
  if (readError) return { error: te("delete") };
  if (!current) return { error: te("notFound") };

  const remove = supabase.from("transactions").delete();
  const { data, error } = await (current.transfer_id
    ? remove.eq("transfer_id", current.transfer_id)
    : remove.eq("id", id)
  ).select("id");
  if (error || !data?.length) return { error: te("delete") };

  revalidateFinance();
  redirect(backTo(fd));
}
