"use client";

import { useTranslations } from "next-intl";

import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import { REMINDER_TITLE_MAX } from "@/lib/life";
import { useFormAction } from "@/lib/use-form-action";
import { FREQUENCIES, REMINDER_CATEGORIES, type Frequency, type ReminderCategory } from "@/types/db";
import { createReminder, deleteReminder, updateReminder } from "../actions";

export type ReminderFormValues = {
  title: string;
  category: ReminderCategory;
  dueOn: string;
  warnDays: number;
  repeat: Frequency | null;
  entityId: string | null;
};

const WARN_CHOICES = [0, 1, 3, 7, 14, 30, 60];

// New reminder or edit one. `things` = what it can be linked to (optional); `fromCar` sends the
// user back to the car's page after saving (else to Life).
export function ReminderForm({
  id,
  initial,
  things,
  fromCar,
}: {
  id?: string;
  initial: ReminderFormValues;
  things: { id: string; name: string }[];
  fromCar: boolean;
}) {
  const t = useTranslations("Life");
  const tt = useTranslations("Tasks");
  const [state, onSubmit, pending] = useFormAction(id ? updateReminder.bind(null, id) : createReminder);
  const close = fromCar && initial.entityId ? `/life/cars/${initial.entityId}` : "/life";
  const warnChoices = WARN_CHOICES.includes(initial.warnDays) ? WARN_CHOICES : [...WARN_CHOICES, initial.warnDays].sort((a, b) => a - b);
  const returnTo = fromCar ? <input type="hidden" name="return_to" value="car" /> : null;

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={id ? t("reminder.editTitle") : t("reminder.titleNew")} href={close} />

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        {returnTo}
        <Card className="gap-0 py-1">
          <FieldRow label={t("reminder.title")}>
            <input
              name="title"
              aria-label={t("reminder.title")}
              defaultValue={initial.title}
              placeholder={t("reminder.titlePlaceholder")}
              required
              maxLength={REMINDER_TITLE_MAX}
              autoComplete="off"
              className={`${fieldInput} w-48`}
            />
          </FieldRow>
          <FieldRow label={t("reminder.category")}>
            <select name="category" aria-label={t("reminder.category")} defaultValue={initial.category} className={fieldInput}>
              {REMINDER_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(`categories.${c}`)}
                </option>
              ))}
            </select>
          </FieldRow>
          <FieldRow label={t("reminder.dueOn")}>
            <input type="date" name="due_on" aria-label={t("reminder.dueOn")} defaultValue={initial.dueOn} required className={fieldInput} />
          </FieldRow>
          <FieldRow label={t("reminder.warn")}>
            <select name="remind_days_before" aria-label={t("reminder.warn")} defaultValue={initial.warnDays} className={fieldInput}>
              {warnChoices.map((d) => (
                <option key={d} value={d}>
                  {t("reminder.warnDays", { days: d })}
                </option>
              ))}
            </select>
          </FieldRow>
          <FieldRow label={t("reminder.repeat")}>
            <select name="repeat" aria-label={t("reminder.repeat")} defaultValue={initial.repeat ?? ""} className={fieldInput}>
              <option value="">{tt("repeat.never")}</option>
              {FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {tt(`repeat.${f}`)}
                </option>
              ))}
            </select>
          </FieldRow>
          <FieldRow label={t("reminder.linkedTo")}>
            <select name="entity_id" aria-label={t("reminder.linkedTo")} defaultValue={initial.entityId ?? ""} className={fieldInput}>
              <option value="">{t("reminder.nothing")}</option>
              {things.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </FieldRow>
        </Card>
        <FormError message={state?.error} />
        <SubmitButton pending={pending} label={id ? t("reminder.save") : t("reminder.create")} pendingLabel={t("reminder.saving")} />
      </form>

      {id && (
        <ConfirmDeleteButton
          action={deleteReminder}
          id={id}
          hidden={fromCar ? { return_to: "car" } : undefined}
          labels={{ idle: t("reminder.delete"), armed: t("reminder.confirmDelete"), pending: t("reminder.deleting") }}
        />
      )}
    </main>
  );
}
