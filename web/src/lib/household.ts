import { redirect } from "next/navigation";
import { cache } from "react";

import type { SupabaseServerClient } from "@/types/supabase";

// Signed-in user's active household, time zone and name, in one round trip (current_context).
// The middleware has already validated the session with getUser(); PostgREST validates the
// token again on this request and the function reads auth.uid() from it, so a missing or
// invalid session gives no row and we send the user to /login.
// cache(): repeated calls with the same client in one request share the result.
export const getHouseholdContext = cache(async (supabase: SupabaseServerClient) => {
  const { data, error } = await supabase.rpc("current_context").maybeSingle();
  if (error || !data?.user_id) redirect("/login");
  if (!data.household_id) throw new Error("Profile has no active household.");

  return {
    userId: data.user_id,
    householdId: data.household_id,
    timezone: data.timezone ?? "Europe/Lisbon",
    displayName: data.display_name,
  };
});
