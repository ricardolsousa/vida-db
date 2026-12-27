"use client";

import { useLocale, useTranslations } from "next-intl";

import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import type { Locale } from "@/i18n/locales";
import { HABIT_NAME_MAX, TARGET_MAX, WEEKDAYS, weekdayName } from "@/lib/habits";
import { useFormAction } from "@/lib/use-form-action";
import { createHabit, deleteHabit, updateHabit } from "./actions";

type HabitFormValues = { name: string; days: number[]; target: number };
const empty: HabitFormValues = { name: "", days: [...WEEKDAYS], target: 1 };

// Shared by /tasks/habits/new (no `id`) and /tasks/habits/[id]: name, weekdays, times per day.
export function HabitForm({ id, initial = empty }: { id?: string; initial?: HabitFormValues }) {
  const t = useTranslations("Tasks");
  const locale = useLocale() as Locale;
  const [state, onSubmit, pending] = useFormAction(id ? updateHabit.bind(null, id) : createHabit);

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={id ? t("habits.editTitle") : t("habits.titleNew")} href="/tasks/habits" />

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          <FieldRow label={t("habits.name")}>
            <input
              name="name"
              aria-label={t("habits.name")}
              defaultValue={initial.name}
              placeholder={t("habits.namePlaceholder")}
              required
              maxLength={HABIT_NAME_MAX}
              autoComplete="off"
              className={`${fieldInput} w-48`}
            />
          </FieldRow>
          <FieldRow label={t("habits.timesPerDay")}>
            <input
              name="target_per_day"
              type="number"
              inputMode="numeric"
              aria-label={t("habits.timesPerDay")}
              defaultValue={initial.target}
              required
              min={1}
              max={TARGET_MAX}
              className={`${fieldInput} w-16`}
            />
          </FieldRow>
        </Card>

        {/* Weekdays as toggle chips: native checkboxes, so the form posts them as "days". */}
        <fieldset className="space-y-2">
          <legend className="type-caption px-1 text-muted-foreground">{t("habits.days")}</legend>
          <div className="flex justify-between">
            {WEEKDAYS.map((d) => (
              <label key={d} className="relative">
                <input type="checkbox" name="days" value={d} defaultChecked={initial.days.includes(d)} className="peer sr-only" />
                <span className="sr-only">{weekdayName(d, locale, "long")}</span>
                <span
                  aria-hidden
                  className="type-label flex size-11 cursor-pointer items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
                >
                  {weekdayName(d, locale, "narrow")}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <FormError message={state?.error} />
        <SubmitButton
          pending={pending}
          label={id ? t("form.save") : t("habits.create")}
          pendingLabel={t("form.saving")}
        />
      </form>

      {id && (
        <>
          <p className="type-caption px-1 text-muted-foreground">{t("habits.deleteHint")}</p>
          <ConfirmDeleteButton
            action={deleteHabit}
            id={id}
            labels={{ idle: t("habits.delete"), armed: t("form.confirmDelete"), pending: t("form.deleting") }}
          />
        </>
      )}
    </main>
  );
}
