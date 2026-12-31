import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { isThingKind, thingPath } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { ReminderForm } from "../reminder-form";
import { loadThings } from "../things";

export const dynamic = "force-dynamic";

// `?from=thing` (opened from a car's or animal's page) returns there after saving or deleting.
// The page of the reminder's thing, when it has one of a kind with a page.
function thingReturn(things: { id: string; kind: string }[], entityId: string | null) {
  const thing = things.find((e) => e.id === entityId);
  return thing && isThingKind(thing.kind) ? thingPath(thing.kind, thing.id) : undefined;
}

export default async function EditReminder({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const [{ id }, { from }] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  // RLS: a reminder from another household simply isn't returned.
  const [, things, { data: r, error }] = await Promise.all([
    getHouseholdContext(supabase),
    loadThings(supabase),
    supabase
      .from("reminders")
      .select("id, title, category, due_on, remind_days_before, repeat_frequency, entity_id")
      .eq("id", id)
      .is("completed_at", null)
      .maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the reminder.");
  if (!r) notFound();
  return (
    <ReminderForm
      id={r.id}
      things={things}
      returnTo={from === "thing" ? thingReturn(things, r.entity_id) : undefined}
      initial={{
        title: r.title,
        category: r.category,
        dueOn: r.due_on,
        warnDays: r.remind_days_before,
        repeat: r.repeat_frequency,
        entityId: r.entity_id,
      }}
    />
  );
}
