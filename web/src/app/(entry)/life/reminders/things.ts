import type { SupabaseServerClient } from "@/types/supabase";

// What a reminder can be linked to: the household's things that aren't archived (cars, animals and
// any other kind already in the data), by name, with their kind (to find their page).
export async function loadThings(supabase: SupabaseServerClient) {
  const { data, error } = await supabase.from("entities").select("id, name, kind").is("archived_at", null).order("name");
  if (error) throw new Error("Could not load the household's things.");
  return data;
}
