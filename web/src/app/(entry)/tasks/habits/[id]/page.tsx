import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { HabitForm } from "../habit-form";

export const dynamic = "force-dynamic";

export default async function EditHabit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  // RLS: someone else's habit simply isn't returned.
  const [, { data: h, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("habits").select("id, name, days_of_week, target_per_day").eq("id", id).maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the habit.");
  if (!h) notFound();
  return <HabitForm id={h.id} initial={{ name: h.name, days: h.days_of_week, target: h.target_per_day }} />;
}
