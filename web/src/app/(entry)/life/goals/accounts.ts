import type { SupabaseServerClient } from "@/types/supabase";

// Accounts a goal's money can be kept in: the household's open ones.
export async function loadGoalAccounts(supabase: SupabaseServerClient) {
  const { data, error } = await supabase.from("accounts").select("id, name").is("archived_at", null).order("sort_order").order("name");
  if (error) throw new Error("Could not load accounts.");
  return data;
}
