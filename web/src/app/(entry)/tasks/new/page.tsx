import { todayIn } from "@/lib/format";
import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { loadTaskLists } from "@/lib/task-lists";
import { TaskForm } from "../task-form";

export const dynamic = "force-dynamic";

// New tasks are due today by default, so they show up in the Today view (the date can be cleared).
// ?list=<id> preselects a list (from a filtered list view).
export default async function NewTask({ searchParams }: { searchParams: Promise<{ list?: string }> }) {
  const { list } = await searchParams;
  const supabase = await createClient();
  const [{ timezone }, lists] = await Promise.all([getHouseholdContext(supabase), loadTaskLists(supabase)]);
  const listId = list && UUID.test(list) && lists.some((l) => l.id === list) ? list : "";
  return (
    <TaskForm
      lists={lists}
      initial={{ title: "", dueOn: todayIn(timezone), priority: "medium", notes: "", listId, repeat: "" }}
    />
  );
}
