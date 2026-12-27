import { notFound } from "next/navigation";

import { UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { NoteForm } from "../note-form";

export const dynamic = "force-dynamic";

export default async function EditNote({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  // RLS: someone else's private note simply isn't returned.
  const [{ userId }, { data: n, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("notes").select("id, title, body, tags, pinned, visibility, author_id").eq("id", id).maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the note.");
  if (!n) notFound();
  return (
    <NoteForm
      id={n.id}
      isAuthor={n.author_id === userId}
      initial={{ title: n.title, body: n.body, tags: n.tags, pinned: n.pinned, shared: n.visibility === "household" }}
    />
  );
}
