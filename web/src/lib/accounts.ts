import type { SupabaseServerClient } from "@/types/supabase";

// Accounts (active and archived) with their balance. Balances are never stored: they come from
// v_account_balances (opening_balance + transactions). RLS limits rows to the user's households.
export async function loadAccountsWithBalances(supabase: SupabaseServerClient) {
  const [accounts, balances] = await Promise.all([
    supabase
      .from("accounts")
      .select("id, name, type, institution, last4, archived_at")
      .order("sort_order")
      .order("name"),
    supabase.from("v_account_balances").select("account_id, balance"),
  ]);
  if (accounts.error || balances.error) throw new Error("Could not load accounts.");

  const balanceOf = new Map(balances.data.map((b) => [b.account_id, Number(b.balance ?? 0)]));
  return accounts.data.map((a) => ({ ...a, balance: balanceOf.get(a.id) ?? 0 }));
}

// Total balance of the active accounts: archived accounts keep their history but don't count.
export function activeTotal(accounts: { archived_at: string | null; balance: number }[]) {
  return accounts.filter((a) => !a.archived_at).reduce((sum, a) => sum + a.balance, 0);
}
