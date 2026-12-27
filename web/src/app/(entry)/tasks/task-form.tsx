"use client";

import { useTranslations } from "next-intl";

import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import { LISTS_ENABLED, type TaskListOption } from "@/lib/task-lists";
import { useFormAction } from "@/lib/use-form-action";
import { FREQUENCIES, PRIORITIES, type Frequency, type Priority } from "@/types/db";
import { createTask, deleteTask, updateTask } from "./actions";

type TaskFormValues = { title: string; dueOn: string; priority: Priority; notes: string; listId: string; repeat: Frequency | "" };

// Shared by /tasks/new (no `id`) and /tasks/[id]. Subtasks (`parentId`) have no list or repeat
// and close back to their parent. `children` (the subtasks section) goes above the delete button.
export function TaskForm({
  id,
  initial,
  lists,
  parentId,
  children,
}: {
  id?: string;
  initial: TaskFormValues;
  lists: TaskListOption[];
  parentId?: string | null;
  children?: React.ReactNode;
}) {
  const t = useTranslations("Tasks");
  const [state, onSubmit, pending] = useFormAction(id ? updateTask.bind(null, id) : createTask);

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={id ? t("form.titleEdit") : t("form.titleNew")} href={parentId ? `/tasks/${parentId}` : "/tasks"} />

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          <FieldRow label={t("form.title")}>
            <input
              name="title"
              aria-label={t("form.title")}
              defaultValue={initial.title}
              placeholder={t("form.titlePlaceholder")}
              required
              maxLength={200}
              autoComplete="off"
              autoFocus={!id}
              className={`${fieldInput} w-52`}
            />
          </FieldRow>
          <FieldRow label={t("form.dueOn")}>
            <input type="date" name="due_on" aria-label={t("form.dueOn")} defaultValue={initial.dueOn} className={fieldInput} />
          </FieldRow>
          <FieldRow label={t("form.priority")}>
            <select name="priority" aria-label={t("form.priority")} defaultValue={initial.priority} className={fieldInput}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {t(`priority.${p}`)}
                </option>
              ))}
            </select>
          </FieldRow>
          {!parentId && (
            <>
              {LISTS_ENABLED ? (
                <FieldRow label={t("form.list")}>
                  <select name="list_id" aria-label={t("form.list")} defaultValue={initial.listId} className={fieldInput}>
                    <option value="">{t("inbox")}</option>
                    {lists.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </FieldRow>
              ) : (
                // Lists are paused: the task keeps the list it has.
                <input type="hidden" name="list_id" value={initial.listId} />
              )}
              <FieldRow label={t("form.repeat")}>
                <select name="repeat" aria-label={t("form.repeat")} defaultValue={initial.repeat} className={fieldInput}>
                  <option value="">{t("repeat.never")}</option>
                  {FREQUENCIES.map((fr) => (
                    <option key={fr} value={fr}>
                      {t(`repeat.${fr}`)}
                    </option>
                  ))}
                </select>
              </FieldRow>
            </>
          )}
        </Card>

        <Textarea
          name="notes"
          aria-label={t("form.notes")}
          defaultValue={initial.notes}
          placeholder={`${t("form.notes")} · ${t("form.notesPlaceholder")}`}
          maxLength={2000}
          className="border-0"
        />

        <FormError message={state?.error} />

        <SubmitButton
          pending={pending}
          label={id ? t("form.save") : t("form.create")}
          pendingLabel={t("form.saving")}
        />
      </form>

      {children}

      {id && (
        <ConfirmDeleteButton
          action={deleteTask}
          id={id}
          labels={{ idle: t("form.delete"), armed: t("form.confirmDelete"), pending: t("form.deleting") }}
        />
      )}
    </main>
  );
}
