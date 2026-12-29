import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { carAttributes } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { CarForm } from "../../car-form";

export const dynamic = "force-dynamic";

export default async function EditCar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  // RLS: a car from another household simply isn't returned.
  const [, { data: car, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("entities").select("id, name, attributes").eq("id", id).eq("kind", "vehicle").is("archived_at", null).maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the car.");
  if (!car) notFound();
  return <CarForm id={car.id} name={car.name} attributes={carAttributes(car.attributes)} />;
}
