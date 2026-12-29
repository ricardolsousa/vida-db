import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { CarForm } from "../car-form";

export const dynamic = "force-dynamic";

export default async function NewCar() {
  await getHouseholdContext(await createClient()); // redirects to /login when signed out
  return <CarForm />;
}
