"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";

import { markPaid, setPaused, skipRecurring } from "@/app/(entry)/finance/recurring/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { Spinner, SubmitButton } from "@/components/vida/pending";
import type { Locale } from "@/i18n/locales";
import { formatMoneyInput } from "@/lib/money-input";
import { useFormAction } from "@/lib/use-form-action";
import type { ActionState } from "@/types/actions";

// A secondary button that runs a server action with no fields (skip, pause, resume).
export function ActionButton({
  action,
  label,
  pendingLabel,
  primary = false,
}: {
  action: () => Promise<ActionState>;
  label: string;
  pendingLabel: string;
  primary?: boolean;
}) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form action={run} className="flex flex-col gap-2">
      <Button type="submit" variant={primary ? "default" : "secondary"} disabled={pending} className="w-full">
        {pending && <Spinner />}
        {pending ? pendingLabel : label}
      </Button>
      <FormError message={state?.error} />
    </form>
  );
}

// Pay (or receive) the next one: amount, date and account start from what's expected and can be
// changed (the electricity bill is never the same). Below it, skip this one or pause.
// Keyed by the due date on the page, so it starts over once the date moves on.
export function PayPanel({
  id,
  due,
  income,
  amount,
  accountId,
  accounts,
  today,
  dueLabel,
  nextLabel,
}: {
  id: string;
  due: string;
  income: boolean;
  amount: number;
  accountId: string | null;
  accounts: { id: string; name: string }[];
  today: string;
  dueLabel: string;
  nextLabel: string;
}) {
  const t = useTranslations("Recurring");
  const locale = useLocale() as Locale;
  const [state, onSubmit, pending] = useFormAction(markPaid.bind(null, id, due));
  const account = accountId && accounts.some((a) => a.id === accountId) ? accountId : "";

  return (
    <div className="space-y-3">
      <form onSubmit={onSubmit} className="space-y-2">
        <Card className="gap-0 py-3">
          <p className="type-caption text-center text-muted-foreground">{t("next", { date: dueLabel })}</p>
          <FieldRow label={income ? t("amountReceived") : t("amountPaid")}>
            <input
              name="amount"
              inputMode="decimal"
              aria-label={income ? t("amountReceived") : t("amountPaid")}
              defaultValue={formatMoneyInput(amount, locale)}
              required
              autoComplete="off"
              className={`${fieldInput} w-32`}
            />
          </FieldRow>
          <FieldRow label={t("date")}>
            <input name="occurred_on" type="date" aria-label={t("date")} defaultValue={today} required className={fieldInput} />
          </FieldRow>
          <FieldRow label={t("account")}>
            <select name="account_id" aria-label={t("account")} defaultValue={account} required className={fieldInput}>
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
        </Card>
        <FormError message={state?.error} />
        <SubmitButton pending={pending} label={income ? t("markReceived") : t("markPaid")} pendingLabel={t("marking")} />
        <p className="type-caption text-center text-muted-foreground">
          {income ? t("receivedHint", { date: nextLabel }) : t("paidHint", { date: nextLabel })}
        </p>
      </form>

      <div className="grid grid-cols-2 gap-2">
        <ActionButton action={skipRecurring.bind(null, id, due)} label={t("skip")} pendingLabel={t("skipping")} />
        <ActionButton action={setPaused.bind(null, id, true)} label={t("pause")} pendingLabel={t("pausing")} />
      </div>
    </div>
  );
}
