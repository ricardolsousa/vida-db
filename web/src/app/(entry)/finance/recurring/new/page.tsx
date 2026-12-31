import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { loadRecurringOptions } from "../options";
import { RecurringForm } from "../recurring-form";

export const dynamic = "force-dynamic";

export default async function NewRecurring() {
  const supabase = await createClient();
  const [{ timezone }, options] = await Promise.all([getHouseholdContext(supabase), loadRecurringOptions(supabase)]);
  return <RecurringForm {...options} today={todayIn(timezone)} />;
}
