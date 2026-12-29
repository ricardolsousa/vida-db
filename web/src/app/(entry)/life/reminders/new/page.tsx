import { UUID } from "@/lib/form";
import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { ReminderForm } from "../reminder-form";
import { loadThings } from "../things";

export const dynamic = "force-dynamic";

// `?entity=<id>` (from a car's page) links it to that car and returns there after saving.
export default async function NewReminder({ searchParams }: { searchParams: Promise<{ entity?: string }> }) {
  const { entity } = await searchParams;
  const supabase = await createClient();
  const [{ timezone }, things] = await Promise.all([getHouseholdContext(supabase), loadThings(supabase)]);
  const entityId = entity && UUID.test(entity) && things.some((e) => e.id === entity) ? entity : null;
  return (
    <ReminderForm
      things={things}
      fromCar={Boolean(entityId)}
      initial={{ title: "", category: "other", dueOn: todayIn(timezone), warnDays: 7, repeat: null, entityId }}
    />
  );
}
