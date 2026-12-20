"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { parseAmount } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";

export type AddState = { error?: string } | null;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function field(fd: FormData, k: string) {
  return String(fd.get(k) ?? "").trim();
}
function optionalId(fd: FormData, k: string) {
  const v = field(fd, k);
  return UUID.test(v) ? v : null;
}

// Nova despesa, receita ou transferência. O utilizador escreve sempre um valor positivo;
// o sinal é aplicado aqui. Transferências só via create_transfer.
export async function addTransaction(_: AddState, fd: FormData): Promise<AddState> {
  const kind = field(fd, "kind");
  if (kind !== "expense" && kind !== "income" && kind !== "transfer") return { error: "Tipo de movimento inválido." };

  const amount = parseAmount(field(fd, "amount"));
  if (amount === null) return { error: "Escreve um valor maior que zero." };

  const occurredOn = field(fd, "occurred_on");
  if (!DATE.test(occurredOn) || Number.isNaN(Date.parse(occurredOn))) return { error: "Escolhe uma data válida." };

  const accountId = optionalId(fd, "account_id");
  if (!accountId) return { error: "Escolhe uma conta." };

  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);

  if (kind === "transfer") {
    const toId = optionalId(fd, "to_account_id");
    if (!toId) return { error: "Escolhe a conta de destino." };
    if (toId === accountId) return { error: "As contas de origem e destino têm de ser diferentes." };
    const { error } = await supabase.rpc("create_transfer", {
      p_household: householdId,
      p_from: accountId,
      p_to: toId,
      p_amount: amount,
      p_on: occurredOn,
      p_note: field(fd, "merchant") || undefined,
    });
    if (error) return { error: "Não foi possível guardar a transferência. Tenta outra vez." };
  } else {
    const { error } = await supabase.from("transactions").insert({
      household_id: householdId,
      account_id: accountId,
      kind,
      amount: kind === "expense" ? -amount : amount,
      occurred_on: occurredOn,
      category_id: optionalId(fd, "category_id"),
      entity_id: optionalId(fd, "entity_id"),
      merchant: field(fd, "merchant").slice(0, 120) || null,
    });
    if (error) return { error: "Não foi possível guardar o movimento. Tenta outra vez." };
  }

  revalidatePath("/financas", "layout");
  revalidatePath("/");
  redirect("/financas/movimentos");
}
