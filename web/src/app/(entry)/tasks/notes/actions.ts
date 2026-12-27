"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { field, UUID } from "@/lib/form";
import { getHouseholdContext } from "@/lib/household";
import { NOTE_BODY_MAX, NOTE_TITLE_MAX, parseTags, TAG_LEN, TAGS_MAX } from "@/lib/notes";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/types/actions";
import { errors } from "../validate";

// Who sees and changes a note is enforced by the database: RLS (private = author only, shared =
// the household; only the author deletes) and the notes_guard trigger (only the author changes
// who sees it). updated_at is set by a trigger.

// Title, text, pinned, tags; and `visibility` when the form has the Share switch (author only).
async function parseNote(fd: FormData) {
  const t = await errors();
  const title = field(fd, "title").replace(/\s+/g, " ");
  const body = String(fd.get("body") ?? "").replace(/\s+$/, "");
  if (!title && !body.trim()) return { error: t("noteEmpty") };
  if (title.length > NOTE_TITLE_MAX) return { error: t("titleTooLong", { max: NOTE_TITLE_MAX }) };
  if (body.length > NOTE_BODY_MAX) return { error: t("noteTooLong", { max: NOTE_BODY_MAX }) };
  const tags = parseTags(field(fd, "tags"));
  if (!tags) return { error: t("tags", { max: TAGS_MAX, len: TAG_LEN }) };

  const data: { title: string; body: string; pinned: boolean; tags: string[]; visibility?: "private" | "household" } = {
    title,
    body,
    pinned: fd.get("pinned") === "on",
    tags,
  };
  if (fd.has("share_field")) data.visibility = fd.get("share") === "on" ? "household" : "private";
  return { data };
}

function done(): never {
  revalidatePath("/tasks/notes");
  redirect("/tasks/notes");
}

export async function createNote(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = await parseNote(fd);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { householdId } = await getHouseholdContext(supabase);
  // author_id defaults to auth.uid(); a new note is private unless shared.
  const { error } = await supabase.from("notes").insert({ household_id: householdId, visibility: "private", ...parsed.data });
  if (error) return { error: (await errors())("saveNote") };
  done();
}

export async function updateNote(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  if (!UUID.test(id)) return { error: t("noteNotFound") };
  const parsed = await parseNote(fd);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { data, error } = await supabase.from("notes").update(parsed.data).eq("id", id).select("id");
  if (error) return { error: t("saveNote") };
  if (!data?.length) return { error: t("noteNotFound") };
  done();
}

export async function deleteNote(_: ActionState, fd: FormData): Promise<ActionState> {
  const t = await errors();
  const id = field(fd, "id");
  if (!UUID.test(id)) return { error: t("noteNotFound") };

  const supabase = await createClient();
  // RLS lets only the author delete: for anyone else no row matches.
  const { data, error } = await supabase.from("notes").delete().eq("id", id).select("id");
  if (error) return { error: t("deleteNote") };
  if (!data?.length) return { error: t("noteNotFound") };
  done();
}
