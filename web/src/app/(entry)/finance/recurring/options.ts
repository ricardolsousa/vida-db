import type { SupabaseServerClient } from "@/types/supabase";

// What the payment form offers: the household's open accounts and every category with its kind
// (the form shows the ones that fit the chosen type).
export async function loadRecurringOptions(supabase: SupabaseServerClient) {
  const [accounts, categories] = await Promise.all([
    supabase.from("accounts").select("id, name").is("archived_at", null).order("sort_order").order("name"),
    supabase.from("categories").select("id, name, kind").order("sort_order").order("name"),
  ]);
  if (accounts.error || categories.error) throw new Error("Could not load the payment form.");
  return { accounts: accounts.data, categories: categories.data };
}
