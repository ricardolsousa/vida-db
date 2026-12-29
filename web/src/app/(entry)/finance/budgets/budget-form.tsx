"use client";

import { useLocale, useTranslations } from "next-intl";

import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/vida/confirm-delete-button";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import type { Locale } from "@/i18n/locales";
import { formatMoneyInput } from "@/lib/money-input";
import { useFormAction } from "@/lib/use-form-action";
import { createBudget, deleteBudget, updateBudget } from "./actions";

type Category = { id: string; name: string };

// New budget (`categories` = expense categories without one) or edit (`id` + `category`, locked).
export function BudgetForm({
  id,
  category,
  categories = [],
  amount,
  warnAt = 80,
  children,
}: {
  id?: string;
  category?: string;
  categories?: Category[];
  amount?: number;
  warnAt?: number;
  children?: React.ReactNode; // shown below the form, before Delete (the month's expenses)
}) {
  const t = useTranslations("Budgets");
  const locale = useLocale() as Locale;
  const [state, onSubmit, pending] = useFormAction(id ? updateBudget.bind(null, id) : createBudget);
  const noneLeft = !id && categories.length === 0;

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={id ? t("editTitle") : t("titleNew")} href="/finance/budgets" />

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          <FieldRow label={t("category")}>
            {id ? (
              <span className="type-body truncate text-muted-foreground">{category}</span>
            ) : (
              <select name="category_id" aria-label={t("category")} required defaultValue="" className={fieldInput}>
                <option value="" disabled>
                  {t("chooseCategory")}
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </FieldRow>
          <FieldRow label={t("amount")}>
            <input
              name="amount"
              inputMode="decimal"
              aria-label={t("amount")}
              defaultValue={amount !== undefined ? formatMoneyInput(amount, locale) : ""}
              placeholder={formatMoneyInput(0, locale)}
              required
              autoComplete="off"
              className={`${fieldInput} w-32`}
            />
          </FieldRow>
          <FieldRow label={t("warnAt")}>
            <span className="flex items-center gap-1">
              <input
                name="warn_at_pct"
                type="number"
                inputMode="numeric"
                aria-label={t("warnAt")}
                defaultValue={warnAt}
                required
                min={1}
                max={100}
                className={`${fieldInput} w-14`}
              />
              <span aria-hidden className="type-body text-muted-foreground">
                %
              </span>
            </span>
          </FieldRow>
        </Card>
        {id && <p className="type-caption px-1 text-muted-foreground">{t("categoryLocked")}</p>}
        {noneLeft && <p className="type-caption px-1 text-muted-foreground">{t("noCategories")}</p>}

        <FormError message={state?.error} />
        <SubmitButton pending={pending} disabled={noneLeft} label={id ? t("save") : t("create")} pendingLabel={t("saving")} />
      </form>

      {children}

      {id && (
        <ConfirmDeleteButton
          action={deleteBudget}
          id={id}
          labels={{ idle: t("delete"), armed: t("confirmDelete"), pending: t("deleting") }}
        />
      )}
    </main>
  );
}
