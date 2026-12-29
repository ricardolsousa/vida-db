import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { loadPersonalGoals } from "@/lib/goals";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { TargetForm } from "../../target-form";

export const dynamic = "force-dynamic";

export default async function EditTarget({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  // RLS: someone else's goal simply isn't returned.
  const [, goals] = await Promise.all([getHouseholdContext(supabase), loadPersonalGoals(supabase, id)]);
  if (!goals[0]) notFound();
  return <TargetForm goal={goals[0]} />;
}
