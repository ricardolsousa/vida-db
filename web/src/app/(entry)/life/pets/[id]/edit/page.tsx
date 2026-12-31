import { notFound, redirect } from "next/navigation";

import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { PETS_ENABLED, petAttributes } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { PetForm } from "../../pet-form";

export const dynamic = "force-dynamic";

export default async function EditPet({ params }: { params: Promise<{ id: string }> }) {
  if (!PETS_ENABLED) redirect("/life/pets"); // animals are paused (see lib/life.ts)
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  // RLS: an animal from another household simply isn't returned.
  const [, { data: pet, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("entities").select("id, name, attributes").eq("id", id).eq("kind", "pet").is("archived_at", null).maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the animal.");
  if (!pet) notFound();
  return <PetForm id={pet.id} name={pet.name} attributes={petAttributes(pet.attributes)} />;
}
