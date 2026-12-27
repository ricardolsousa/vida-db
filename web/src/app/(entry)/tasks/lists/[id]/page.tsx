import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { LISTS_ENABLED } from "@/lib/task-lists";
import { ListForm } from "../list-form";

export const dynamic = "force-dynamic";

export default async function EditTaskList({ params }: { params: Promise<{ id: string }> }) {
  if (!LISTS_ENABLED) notFound(); // lists are paused (see lib/task-lists.ts)
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const [, { data: list, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("task_lists").select("id, name").eq("id", id).maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the list.");
  if (!list) notFound();
  return <ListForm id={list.id} name={list.name} />;
}
