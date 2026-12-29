import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { loadGoals } from "@/lib/goals";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { loadGoalAccounts } from "../../accounts";
import { GoalForm } from "../../goal-form";

export const dynamic = "force-dynamic";

export default async function EditGoal({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  // RLS: a goal from another household simply isn't returned.
  const [, goals, accounts] = await Promise.all([getHouseholdContext(supabase), loadGoals(supabase, id), loadGoalAccounts(supabase)]);
  if (!goals[0]) notFound();
  return <GoalForm goal={goals[0]} accounts={accounts} />;
}
