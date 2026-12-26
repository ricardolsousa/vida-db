import type { SupabaseServerClient } from "@/types/supabase";

/** The household's task lists (kind "tasks", not archived), for selects, filters and row labels. */
export async function loadTaskLists(supabase: SupabaseServerClient) {
  const { data, error } = await supabase
    .from("task_lists")
    .select("id, name")
    .eq("kind", "tasks")
    .is("archived_at", null)
    .order("sort_order")
    .order("name");
  if (error) throw new Error("Could not load task lists.");
  return data;
}

export type TaskListOption = Awaited<ReturnType<typeof loadTaskLists>>[number];
