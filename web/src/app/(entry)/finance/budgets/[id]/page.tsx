import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { BudgetForm } from "../budget-form";

export const dynamic = "force-dynamic";

export default async function EditBudget({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  // RLS: a budget from another household simply isn't returned.
  const [, { data: b, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("budgets").select("id, amount, warn_at_pct, categories(name)").eq("id", id).maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the budget.");
  if (!b) notFound();
  return <BudgetForm id={b.id} category={b.categories?.name ?? ""} amount={Number(b.amount)} warnAt={b.warn_at_pct} />;
}
