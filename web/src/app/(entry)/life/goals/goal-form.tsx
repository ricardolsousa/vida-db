"use client";

import { useLocale, useTranslations } from "next-intl";

import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import type { Locale } from "@/i18n/locales";
import { GOAL_NAME_MAX, type Goal } from "@/lib/goals";
import { formatMoneyInput } from "@/lib/money-input";
import { useFormAction } from "@/lib/use-form-action";
import { archiveGoal, createGoal, updateGoal } from "./actions";

// New savings goal (no `goal`) or edit one: name, target, by when and per month (both optional,
// they drive the forecast), and the account the money is kept in (optional). Archive when editing.
// `children` = the type switch on "new".
export function GoalForm({ goal, accounts, children }: { goal?: Goal; accounts: { id: string; name: string }[]; children?: React.ReactNode }) {
  const t = useTranslations("Goals.form");
  const locale = useLocale() as Locale;
  const [state, onSubmit, pending] = useFormAction(goal ? updateGoal.bind(null, goal.id) : createGoal);
  const amount = (name: "target_amount" | "monthly_contribution", label: string, value: number | null | undefined, required: boolean) => (
    <FieldRow label={label}>
      <input
        name={name}
        inputMode="decimal"
        aria-label={label}
        defaultValue={value ? formatMoneyInput(value, locale) : ""}
        placeholder={required ? formatMoneyInput(0, locale) : t("optional")}
        required={required}
        autoComplete="off"
        className={`${fieldInput} w-32`}
      />
    </FieldRow>
  );

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={goal ? t("editTitle") : t("titleNew")} href={goal ? `/life/goals/${goal.id}` : "/life/goals"} />
      {children}

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          <FieldRow label={t("name")}>
            <input
              name="name"
              aria-label={t("name")}
              defaultValue={goal?.name}
              placeholder={t("namePlaceholder")}
              required
              maxLength={GOAL_NAME_MAX}
              autoComplete="off"
              className={`${fieldInput} w-48`}
            />
          </FieldRow>
          {amount("target_amount", t("target"), goal?.target, true)}
          <FieldRow label={t("targetDate")}>
            <input type="date" name="target_date" aria-label={t("targetDate")} defaultValue={goal?.targetDate ?? ""} className={fieldInput} />
          </FieldRow>
          {amount("monthly_contribution", t("monthly"), goal?.monthly, false)}
          <FieldRow label={t("account")}>
            <select name="account_id" aria-label={t("account")} defaultValue={goal?.accountId ?? ""} className={fieldInput}>
              <option value="">{t("noAccount")}</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </FieldRow>
        </Card>
        <FormError message={state?.error} />
        <SubmitButton pending={pending} label={goal ? t("save") : t("create")} pendingLabel={t("saving")} />
      </form>

      {goal && (
        <>
          <p className="type-caption px-1 text-muted-foreground">{t("archiveHint")}</p>
          <ConfirmDeleteButton
            action={archiveGoal}
            id={goal.id}
            labels={{ idle: t("archive"), armed: t("confirmArchive"), pending: t("archiving") }}
          />
        </>
      )}
    </main>
  );
}
