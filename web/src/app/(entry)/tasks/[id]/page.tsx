import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { loadTaskLists } from "@/lib/task-lists";
import { Subtasks } from "../subtasks";
import { TaskForm } from "../task-form";

export const dynamic = "force-dynamic";

export default async function EditTask({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  // In parallel: the context check (redirects if signed out), the row (RLS: another household's is
  // "not found"), the lists and the subtasks.
  const [, { data: task, error }, lists, subtasks] = await Promise.all([
    getHouseholdContext(supabase),
    supabase
      .from("tasks")
      .select("id, title, due_on, priority, notes, list_id, repeat_frequency, parent_id")
      .eq("id", id)
      .maybeSingle(),
    loadTaskLists(supabase),
    supabase.from("tasks").select("id, title, completed_at").eq("parent_id", id).order("created_at"),
  ]);
  if (error || subtasks.error) throw new Error("Could not load the task.");
  if (!task) notFound();

  return (
    <TaskForm
      id={task.id}
      lists={lists}
      parentId={task.parent_id}
      initial={{
        title: task.title,
        dueOn: task.due_on ?? "",
        priority: task.priority,
        notes: task.notes ?? "",
        listId: task.list_id ?? "",
        repeat: task.repeat_frequency ?? "",
      }}
    >
      {!task.parent_id && <Subtasks parentId={task.id} rows={subtasks.data} />}
    </TaskForm>
  );
}
