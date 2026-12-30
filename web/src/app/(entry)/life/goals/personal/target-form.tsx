"use client";

import { useLocale, useTranslations } from "next-intl";

import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import type { Locale } from "@/i18n/locales";
import { formatQuantity, TARGET_TITLE_MAX, TARGET_UNIT_MAX, type PersonalGoal } from "@/lib/goals";
import { useFormAction } from "@/lib/use-form-action";
import { archiveTarget, createTarget, updateTarget } from "../actions";

// New personal goal (no `goal`; `children` = the type switch) or edit one: name, target and
// unit, by when (optional). Archive when editing.
export function TargetForm({ goal, children }: { goal?: PersonalGoal; children?: React.ReactNode }) {
  const t = useTranslations("Goals.targets.form");
  const locale = useLocale() as Locale;
  const [state, onSubmit, pending] = useFormAction(goal ? updateTarget.bind(null, goal.id) : createTarget);

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={goal ? t("editTitle") : t("titleNew")} href={goal ? `/life/goals/personal/${goal.id}` : "/life/goals"} />
      {children}

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          <FieldRow label={t("name")}>
            <input
              name="title"
              aria-label={t("name")}
              defaultValue={goal?.title}
              placeholder={t("namePlaceholder")}
              required
              maxLength={TARGET_TITLE_MAX}
              autoComplete="off"
              className={`${fieldInput} w-48`}
            />
          </FieldRow>
          <FieldRow label={t("target")}>
            <input
              name="target_value"
              inputMode="decimal"
              aria-label={t("target")}
              defaultValue={goal ? formatQuantity(goal.target, locale) : ""}
              placeholder="12"
              required
              autoComplete="off"
              className={`${fieldInput} w-24`}
            />
          </FieldRow>
          <FieldRow label={t("unit")}>
            <input
              name="unit"
              aria-label={t("unit")}
              defaultValue={goal?.unit}
              placeholder={t("unitPlaceholder")}
              required
              maxLength={TARGET_UNIT_MAX}
              autoComplete="off"
              className={`${fieldInput} w-36`}
            />
          </FieldRow>
          <FieldRow label={t("targetDate")}>
            <input type="date" name="target_date" aria-label={t("targetDate")} defaultValue={goal?.targetDate ?? ""} className={fieldInput} />
          </FieldRow>
        </Card>
        <FormError message={state?.error} />
        <SubmitButton pending={pending} label={goal ? t("save") : t("create")} pendingLabel={t("saving")} />
      </form>

      {goal && (
        <>
          <p className="type-caption px-1 text-muted-foreground">{t("archiveHint")}</p>
          <ConfirmDeleteButton
            action={archiveTarget}
            id={goal.id}
            labels={{ idle: t("archive"), armed: t("confirmArchive"), pending: t("archiving") }}
          />
        </>
      )}
    </main>
  );
}
