import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { ReminderForm } from "../reminder-form";
import { loadThings } from "../things";

export const dynamic = "force-dynamic";

// `?from=car` (opened from a car's page) returns there after saving or deleting.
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
      fromCar={from === "car" && Boolean(r.entity_id)}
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
