import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { NoteForm } from "../note-form";

export const dynamic = "force-dynamic";

export default async function NewNote() {
  await getHouseholdContext(await createClient()); // redirects to /login when signed out
  return <NoteForm />;
}
