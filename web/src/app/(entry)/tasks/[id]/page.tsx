import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { TaskForm } from "../task-form";

export const dynamic = "force-dynamic";

export default async function EditTask({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  // In parallel: the context check (redirects if signed out) and the row (RLS: another household's is "not found").
  const [, { data: task, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("tasks").select("id, title, due_on, priority, notes").eq("id", id).maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the task.");
  if (!task) notFound();

  return (
    <TaskForm
      id={task.id}
      initial={{ title: task.title, dueOn: task.due_on ?? "", priority: task.priority, notes: task.notes ?? "" }}
    />
  );
}
