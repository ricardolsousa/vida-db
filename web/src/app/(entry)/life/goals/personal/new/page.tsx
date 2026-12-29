import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { GoalTypeSwitch } from "../../type-switch";
import { TargetForm } from "../target-form";

export const dynamic = "force-dynamic";

export default async function NewTarget() {
  await getHouseholdContext(await createClient()); // redirects to /login when signed out
  return (
    <TargetForm>
      <GoalTypeSwitch current="target" />
    </TargetForm>
  );
}
