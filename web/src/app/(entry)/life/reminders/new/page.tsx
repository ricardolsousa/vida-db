import { UUID } from "@/lib/form";
import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { isThingKind, thingPath } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { ReminderForm } from "../reminder-form";
import { loadThings } from "../things";

export const dynamic = "force-dynamic";

// `?entity=<id>` (from a car's or animal's page) links it to that thing and returns there after saving.
export default async function NewReminder({ searchParams }: { searchParams: Promise<{ entity?: string }> }) {
  const { entity } = await searchParams;
  const supabase = await createClient();
  const [{ timezone }, things] = await Promise.all([getHouseholdContext(supabase), loadThings(supabase)]);
  const thing = entity && UUID.test(entity) ? things.find((e) => e.id === entity) : undefined;
  const entityId = thing?.id ?? null;
  return (
    <ReminderForm
      things={things}
      returnTo={thing && isThingKind(thing.kind) ? thingPath(thing.kind, thing.id) : undefined}
      initial={{ title: "", category: "other", dueOn: todayIn(timezone), warnDays: 7, repeat: null, entityId }}
    />
  );
}
