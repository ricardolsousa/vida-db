import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { HabitForm } from "../habit-form";

export const dynamic = "force-dynamic";

export default async function NewHabit() {
  await getHouseholdContext(await createClient()); // redirects to /login when signed out
  return <HabitForm />;
}
