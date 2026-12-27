"use client";

import { useTranslations } from "next-intl";

import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import { NOTE_BODY_MAX, NOTE_TITLE_MAX } from "@/lib/notes";
import { useFormAction } from "@/lib/use-form-action";
import { createNote, deleteNote, updateNote } from "./actions";

type NoteFormValues = { title: string; body: string; tags: string[]; pinned: boolean; shared: boolean };
const empty: NoteFormValues = { title: "", body: "", tags: [], pinned: false, shared: false };

// Shared by /tasks/notes/new (no `id`) and /tasks/notes/[id]. Only the author (`isAuthor`)
// sees the Share switch and the delete button; the database enforces both anyway.
export function NoteForm({ id, initial = empty, isAuthor = true }: { id?: string; initial?: NoteFormValues; isAuthor?: boolean }) {
  const t = useTranslations("Tasks");
  const [state, onSubmit, pending] = useFormAction(id ? updateNote.bind(null, id) : createNote);
  const switchRow = (name: string, label: string, checked: boolean) => (
    <label className="flex min-h-tap-target cursor-pointer items-center justify-between gap-3">
      <span className="type-body">{label}</span>
      <Switch name={name} defaultChecked={checked} />
    </label>
  );

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={id ? t("notes.editTitle") : t("notes.titleNew")} href="/tasks/notes" />

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          <input
            name="title"
            aria-label={t("notes.noteTitle")}
            placeholder={t("notes.noteTitle")}
            defaultValue={initial.title}
            maxLength={NOTE_TITLE_MAX}
            autoComplete="off"
            className="type-headline min-h-tap-target border-b border-border bg-transparent outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Textarea
            name="body"
            aria-label={t("notes.body")}
            placeholder={t("notes.bodyPlaceholder")}
            defaultValue={initial.body}
            maxLength={NOTE_BODY_MAX}
            className="min-h-48 border-0 px-0 shadow-none"
          />
        </Card>

        <Card className="gap-0 py-1">
          {isAuthor ? (
            <>
              {/* Marks that the form sends visibility: only the author may change it. */}
              <input type="hidden" name="share_field" value="1" />
              {switchRow("share", t("notes.share"), initial.shared)}
            </>
          ) : (
            initial.shared && <p className="type-body flex min-h-tap-target items-center text-muted-foreground">{t("notes.sharedBy")}</p>
          )}
          {switchRow("pinned", t("notes.pin"), initial.pinned)}
          <FieldRow label={t("notes.tags")}>
            <input
              name="tags"
              aria-label={t("notes.tags")}
              placeholder={t("notes.tagsPlaceholder")}
              defaultValue={initial.tags.join(", ")}
              maxLength={400}
              autoComplete="off"
              className={`${fieldInput} w-44`}
            />
          </FieldRow>
        </Card>

        <FormError message={state?.error} />
        <SubmitButton pending={pending} label={id ? t("form.save") : t("notes.create")} pendingLabel={t("form.saving")} />
      </form>

      {id &&
        (isAuthor ? (
          <ConfirmDeleteButton
            action={deleteNote}
            id={id}
            labels={{ idle: t("notes.delete"), armed: t("form.confirmDelete"), pending: t("form.deleting") }}
          />
        ) : (
          <p className="type-caption px-1 text-center text-muted-foreground">{t("notes.onlyAuthorDeletes")}</p>
        ))}
    </main>
  );
}
