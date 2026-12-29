import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { BudgetForm } from "../budget-form";

export const dynamic = "force-dynamic";

// Offers the top-level expense categories that don't have a budget yet (spending in their
// subcategories counts towards the parent's budget).
export default async function NewBudget() {
  const supabase = await createClient();
  const [, categories, budgets] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("categories").select("id, name").eq("kind", "expense").is("parent_id", null).is("archived_at", null).order("sort_order").order("name"),
    supabase.from("budgets").select("category_id").is("ends_on", null),
  ]);
  if (categories.error || budgets.error) throw new Error("Could not load categories.");
  const taken = new Set(budgets.data.map((b) => b.category_id));
  return <BudgetForm categories={categories.data.filter((c) => !taken.has(c.id))} />;
}
