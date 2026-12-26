"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { FieldRow } from "@/components/vida/field-row";
import { LinkIcon, Spinner } from "@/components/vida/pending";
import type { TaskListOption } from "@/lib/task-lists";
import { useFormAction } from "@/lib/use-form-action";
import { FREQUENCIES, PRIORITIES, type Frequency, type Priority } from "@/types/db";
import { createTask, deleteTask, updateTask } from "./actions";

export type TaskFormValues = { title: string; dueOn: string; priority: Priority; notes: string; listId: string; repeat: Frequency | "" };

// Native field aligned right inside a FieldRow (same as the account form).
const nativeField =
  "min-h-tap-target max-w-[13rem] truncate rounded-sm bg-transparent text-right outline-none placeholder:font-medium placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring";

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
  const tc = useTranslations("Common");
  const [state, onSubmit, pending] = useFormAction(id ? updateTask.bind(null, id) : createTask);

  return (
    <main className="flex flex-col gap-3.5">
      <header className="flex items-center justify-between">
        <h1 className="type-title-sm">{id ? t("form.titleEdit") : t("form.titleNew")}</h1>
        <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={tc("close")}>
          <Link href={parentId ? `/tasks/${parentId}` : "/tasks"}>
            <LinkIcon icon="close" />
          </Link>
        </Button>
      </header>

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
              className={`${nativeField} w-52`}
            />
          </FieldRow>
          <FieldRow label={t("form.dueOn")}>
            <input type="date" name="due_on" aria-label={t("form.dueOn")} defaultValue={initial.dueOn} className={nativeField} />
          </FieldRow>
          <FieldRow label={t("form.priority")}>
            <select name="priority" aria-label={t("form.priority")} defaultValue={initial.priority} className={nativeField}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {t(`priority.${p}`)}
                </option>
              ))}
            </select>
          </FieldRow>
          {!parentId && (
            <>
              <FieldRow label={t("form.list")}>
                <select name="list_id" aria-label={t("form.list")} defaultValue={initial.listId} className={nativeField}>
                  <option value="">{t("inbox")}</option>
                  {lists.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </FieldRow>
              <FieldRow label={t("form.repeat")}>
                <select name="repeat" aria-label={t("form.repeat")} defaultValue={initial.repeat} className={nativeField}>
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

        {state?.error && (
          <p role="alert" className="type-body rounded-xl bg-coral-tint px-3 py-2 text-coral-ink">
            {state.error}
          </p>
        )}

        <Button type="submit" disabled={pending} className="w-full">
          {pending && <Spinner />}
          {pending ? t("form.saving") : id ? t("form.save") : t("form.create")}
        </Button>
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
