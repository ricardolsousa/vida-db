import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { TaskForm } from "../task-form";

export const dynamic = "force-dynamic";

// New tasks are due today by default, so they show up in the Today view (the date can be cleared).
export default async function NewTask() {
  const { timezone } = await getHouseholdContext(await createClient());
  return <TaskForm initial={{ title: "", dueOn: todayIn(timezone), priority: "medium", notes: "" }} />;
}
