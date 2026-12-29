import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { loadGoalAccounts } from "../accounts";
import { GoalForm } from "../goal-form";
import { GoalTypeSwitch } from "../type-switch";

export const dynamic = "force-dynamic";

export default async function NewGoal() {
  const supabase = await createClient();
  const [, accounts] = await Promise.all([getHouseholdContext(supabase), loadGoalAccounts(supabase)]);
  return (
    <GoalForm accounts={accounts}>
      <GoalTypeSwitch current="savings" />
    </GoalForm>
  );
}
