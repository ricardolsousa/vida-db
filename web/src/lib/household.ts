import { redirect } from "next/navigation";

import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

// Utilizador autenticado (validado com getUser), agregado ativo e fuso do perfil.
export async function getHouseholdContext(supabase: Client) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("default_household_id, timezone")
    .eq("id", user.id)
    .single();
  if (!profile?.default_household_id) throw new Error("Perfil sem agregado ativo.");

  return { user, householdId: profile.default_household_id, timezone: profile.timezone };
}
