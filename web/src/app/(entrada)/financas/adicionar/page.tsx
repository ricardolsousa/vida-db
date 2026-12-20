import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { AddTransactionForm } from "./form";

export const dynamic = "force-dynamic";

export default async function Adicionar({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { timezone } = await getHouseholdContext(supabase);

  const [accounts, categories, entities] = await Promise.all([
    supabase
      .from("accounts")
      .select("id, name, type, last4")
      .is("archived_at", null)
      .order("sort_order")
      .order("name"),
    supabase
      .from("categories")
      .select("id, name, kind, entity_kind")
      .is("archived_at", null)
      .is("parent_id", null)
      .order("sort_order")
      .order("name"),
    supabase
      .from("entities")
      .select("id, name, kind")
      .is("archived_at", null)
      .order("name"),
  ]);

  const initialKind = sp.tipo === "receita" ? "income" : sp.tipo === "transferir" ? "transfer" : "expense";

  return (
    <AddTransactionForm
      initialKind={initialKind}
      today={todayIn(timezone)}
      accounts={accounts.data ?? []}
      categories={categories.data ?? []}
      entities={entities.data ?? []}
    />
  );
}
