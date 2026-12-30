import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { PetForm } from "../pet-form";

export const dynamic = "force-dynamic";

export default async function NewPet() {
  await getHouseholdContext(await createClient()); // redirects to /login when signed out
  return <PetForm />;
}
