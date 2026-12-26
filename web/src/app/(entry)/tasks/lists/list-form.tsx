"use client";

import { useTranslations } from "next-intl";

import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import { useFormAction } from "@/lib/use-form-action";
import { deleteList, updateList } from "../actions";

// Rename or delete a list. Deleting moves its tasks to the inbox.
export function ListForm({ id, name }: { id: string; name: string }) {
  const t = useTranslations("Tasks");
  const [state, onSubmit, pending] = useFormAction(updateList.bind(null, id));

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={t("lists.editTitle")} href={"/tasks/lists"} />

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          <FieldRow label={t("lists.name")}>
            <input
              name="name"
              aria-label={t("lists.name")}
              defaultValue={name}
              required
              maxLength={60}
              autoComplete="off"
              className={`${fieldInput} w-48`}
            />
          </FieldRow>
        </Card>
        <FormError message={state?.error} />
        <SubmitButton pending={pending} label={t("form.save")} pendingLabel={t("form.saving")} />
      </form>

      <p className="type-caption px-1 text-muted-foreground">{t("lists.deleteHint")}</p>
      <ConfirmDeleteButton
        action={deleteList}
        id={id}
        labels={{ idle: t("lists.delete"), armed: t("form.confirmDelete"), pending: t("form.deleting") }}
      />
    </main>
  );
}
