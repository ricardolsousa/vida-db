"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import type { Locale } from "@/i18n/locales";
import { formatMoneyInput } from "@/lib/money-input";
import { RECURRING_FORM_KINDS, RECURRING_FREQUENCIES } from "@/lib/recurring";
import { useFormAction } from "@/lib/use-form-action";
import type { Frequency, RecurringKind } from "@/types/db";
import { createRecurring, deleteRecurring, updateRecurring } from "./actions";

type Option = { id: string; name: string };
export type RecurringValues = {
  kind: RecurringKind;
  name: string;
  amount: number;
  frequency: Frequency;
  next_due_on: string;
  ends_on: string | null;
  account_id: string | null;
  category_id: string | null;
  remind_days_before: number;
};

// New payment, or edit one (`id` + `values`). Categories follow the type: income ones for
// income, expense ones otherwise. Closes back to the list (new) or to the payment (edit).
export function RecurringForm({
  id,
  values,
  accounts,
  categories,
  today,
}: {
  id?: string;
  values?: RecurringValues;
  accounts: Option[];
  categories: (Option & { kind: "expense" | "income" })[];
  today: string;
}) {
  const t = useTranslations("Recurring.form");
  const tk = useTranslations("Recurring.kinds");
  const tr = useTranslations("Tasks.repeat");
  const locale = useLocale() as Locale;
  const [kind, setKind] = useState<RecurringKind>(values?.kind ?? "bill");
  const [state, onSubmit, pending] = useFormAction(id ? updateRecurring.bind(null, id) : createRecurring);
  const fits = categories.filter((c) => c.kind === (kind === "income" ? "income" : "expense"));
  const category = values?.category_id && fits.some((c) => c.id === values.category_id) ? values.category_id : "";

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={id ? t("editTitle") : t("titleNew")} href={id ? `/finance/recurring/${id}` : "/finance/recurring"} />

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          <FieldRow label={t("kind")}>
            <select
              name="kind"
              aria-label={t("kind")}
              value={kind}
              onChange={(e) => setKind(e.target.value as RecurringKind)}
              className={fieldInput}
            >
              {RECURRING_FORM_KINDS.map((k) => (
                <option key={k} value={k}>
                  {tk(k)}
                </option>
              ))}
            </select>
          </FieldRow>
          <FieldRow label={t("name")}>
            <input
              name="name"
              aria-label={t("name")}
              defaultValue={values?.name}
              placeholder={t("namePlaceholder")}
              required
              maxLength={60}
              autoComplete="off"
              className={fieldInput}
            />
          </FieldRow>
          <FieldRow label={t("amount")}>
            <input
              name="amount"
              inputMode="decimal"
              aria-label={t("amount")}
              defaultValue={values ? formatMoneyInput(values.amount, locale) : ""}
              placeholder={formatMoneyInput(0, locale)}
              required
              autoComplete="off"
              className={`${fieldInput} w-32`}
            />
          </FieldRow>
          <FieldRow label={t("repeat")}>
            <select name="frequency" aria-label={t("repeat")} defaultValue={values?.frequency ?? "monthly"} className={fieldInput}>
              {RECURRING_FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {tr(f)}
                </option>
              ))}
            </select>
          </FieldRow>
          <FieldRow label={t("nextDue")}>
            <input name="next_due_on" type="date" aria-label={t("nextDue")} defaultValue={values?.next_due_on ?? today} required className={fieldInput} />
          </FieldRow>
        </Card>

        <Card className="gap-0 py-1">
          <FieldRow label={t("account")}>
            <select name="account_id" aria-label={t("account")} defaultValue={values?.account_id ?? ""} required className={fieldInput}>
              <option value="" disabled>
                {t("chooseAccount")}
              </option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </FieldRow>
          <FieldRow label={t("category")}>
            {/* key: a new list of options when the type changes, so the choice starts over. */}
            <select key={kind} name="category_id" aria-label={t("category")} defaultValue={category} className={fieldInput}>
              <option value="">{t("noCategory")}</option>
              {fits.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </FieldRow>
          <FieldRow label={t("remind")}>
            <span className="flex items-center gap-1">
              <input
                name="remind_days_before"
                type="number"
                inputMode="numeric"
                aria-label={t("remind")}
                defaultValue={values?.remind_days_before ?? 3}
                required
                min={0}
                max={60}
                className={`${fieldInput} w-14`}
              />
              <span aria-hidden className="type-body text-muted-foreground">
                {t("daysBefore")}
              </span>
            </span>
          </FieldRow>
          <FieldRow label={t("endsOn")}>
            <input name="ends_on" type="date" aria-label={t("endsOn")} defaultValue={values?.ends_on ?? ""} className={fieldInput} />
          </FieldRow>
        </Card>

        <FormError message={state?.error} />
        <SubmitButton pending={pending} label={id ? t("save") : t("create")} pendingLabel={t("saving")} />
      </form>

      {id && (
        <>
          <ConfirmDeleteButton action={deleteRecurring} id={id} labels={{ idle: t("delete"), armed: t("confirmDelete"), pending: t("deleting") }} />
          <p className="type-caption -mt-2 px-1 text-center text-muted-foreground">{t("deleteHint")}</p>
        </>
      )}
    </main>
  );
}
