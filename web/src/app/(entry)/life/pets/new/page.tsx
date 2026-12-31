import { redirect } from "next/navigation";

import { getHouseholdContext } from "@/lib/household";
import { PETS_ENABLED } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { PetForm } from "../pet-form";

export const dynamic = "force-dynamic";

export default async function NewPet() {
  if (!PETS_ENABLED) redirect("/life/pets"); // animals are paused (see lib/life.ts)
  await getHouseholdContext(await createClient()); // redirects to /login when signed out
  return <PetForm />;
}
