import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { AddTransactionForm } from "./form";
import { loadFormOptions } from "./options";

export const dynamic = "force-dynamic";

export default async function Add({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { timezone } = await getHouseholdContext(supabase);

  const { accounts, categories, entities } = await loadFormOptions(supabase);

  const initialKind = sp.type === "income" ? "income" : sp.type === "transfer" ? "transfer" : "expense";

  return (
    <AddTransactionForm
      initialKind={initialKind}
      today={todayIn(timezone)}
      accounts={accounts}
      categories={categories}
      entities={entities}
    />
  );
}
