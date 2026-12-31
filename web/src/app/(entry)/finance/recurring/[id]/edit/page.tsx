import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { loadRecurringOptions } from "../../options";
import { RecurringForm } from "../../recurring-form";

export const dynamic = "force-dynamic";

export default async function EditRecurring({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  // RLS: a payment from another household simply isn't returned.
  const [{ timezone }, options, item] = await Promise.all([
    getHouseholdContext(supabase),
    loadRecurringOptions(supabase),
    supabase
      .from("recurring_items")
      .select("kind, name, amount, frequency, next_due_on, ends_on, account_id, category_id, remind_days_before")
      .eq("id", id)
      .maybeSingle(),
  ]);
  if (item.error) throw new Error("Could not load the payment.");
  if (!item.data) notFound();
  return <RecurringForm id={id} values={{ ...item.data, amount: Number(item.data.amount) }} {...options} today={todayIn(timezone)} />;
}
