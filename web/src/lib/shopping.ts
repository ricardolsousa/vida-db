import type { SupabaseServerClient } from "@/types/supabase";

// Aisles of the shopping list, in shop order. Stored as the key in `tasks.section`
// (null or an unknown value counts as "other"); labels live in Tasks.shopping.sections.
export const SHOPPING_SECTIONS = ["produce", "bakery", "dairy", "meat", "pantry", "frozen", "drinks", "household", "other"] as const;
export type ShoppingSection = (typeof SHOPPING_SECTIONS)[number];

export const isShoppingSection = (value: unknown): value is ShoppingSection =>
  (SHOPPING_SECTIONS as readonly unknown[]).includes(value);

export const sectionOf = (value: string | null): ShoppingSection => (isShoppingSection(value) ? value : "other");

export const QUANTITY_MAX = 30;

// The household's shopping list (a task list of kind "shopping"), or null before the first item.
// The first item creates it (see addShoppingItem), so reading a page never writes.
export async function findShoppingListId(supabase: SupabaseServerClient) {
  const { data, error } = await supabase
    .from("task_lists")
    .select("id")
    .eq("kind", "shopping")
    .is("archived_at", null)
    .order("created_at")
    .limit(1);
  if (error) throw new Error("Could not load the shopping list.");
  return data[0]?.id ?? null;
}
