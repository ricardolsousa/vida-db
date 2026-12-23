import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { addTransaction } from "./actions";
import { TransactionForm } from "./form";
import { loadFormOptions } from "./options";

export const dynamic = "force-dynamic";

export default async function Add({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ timezone }, { accounts, categories, entities }] = await Promise.all([
    getHouseholdContext(supabase),
    loadFormOptions(supabase),
  ]);

  const initialKind = sp.type === "income" ? "income" : sp.type === "transfer" ? "transfer" : "expense";

  return (
    <TransactionForm
      mode="add"
      action={addTransaction}
      initialKind={initialKind}
      today={todayIn(timezone)}
      accounts={accounts}
      categories={categories}
      entities={entities}
    />
  );
}
