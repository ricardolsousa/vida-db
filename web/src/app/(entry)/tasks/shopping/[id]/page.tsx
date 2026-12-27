import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { sectionOf } from "@/lib/shopping";
import { createClient } from "@/lib/supabase/server";
import { ShoppingItemForm } from "../item-form";

export const dynamic = "force-dynamic";

export default async function EditShoppingItem({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  // RLS: an item from another household simply isn't returned.
  const [, { data: item, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("tasks").select("id, title, quantity, section").eq("id", id).maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the item.");
  if (!item) notFound();
  return <ShoppingItemForm id={item.id} title={item.title} quantity={item.quantity ?? ""} section={sectionOf(item.section)} />;
}
