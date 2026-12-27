"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { Card } from "@/components/ui/card";
import { EntryHeader } from "@/components/vida/entry-header";
import { FieldRow, fieldInput } from "@/components/vida/field-row";
import { FormError } from "@/components/vida/form-error";
import { SubmitButton } from "@/components/vida/pending";
import { formatMoneyInput } from "@/lib/money-input";
import { useFormAction } from "@/lib/use-form-action";
import { ACCOUNT_TYPES, type AccountType } from "@/types/db";
import { createAccount, updateAccount } from "./actions";
import { ArchiveButton } from "./archive-button";

// Initial values, already as text in the UI language (money with the locale's decimal separator).
type AccountFormValues = {
  name: string;
  type: AccountType;
  institution: string;
  openingBalance: string;
  last4: string;
  creditLimit: string;
  statementDay: string;
};

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1));

// Inputs get a fixed width so long labels ("Limite de crédito") stay on one line at 375px.
const textField = `${fieldInput} w-40`;

const empty: AccountFormValues = {
  name: "",
  type: "checking",
  institution: "",
  openingBalance: "",
  last4: "",
  creditLimit: "",
  statementDay: "",
};

// Shared by /finance/accounts/new (no `id`) and /finance/accounts/[id].
export function AccountForm({
  id,
  initial = empty,
  archived = false,
}: {
  id?: string;
  initial?: AccountFormValues;
  archived?: boolean;
}) {
  const t = useTranslations("Accounts");
  const locale = useLocale();
  const [state, onSubmit, pending] = useFormAction(id ? updateAccount.bind(null, id) : createAccount);
  const [type, setType] = useState<AccountType>(initial.type);
  const [name, setName] = useState(initial.name);
  const isCard = type === "credit_card";

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={id ? t("form.titleEdit") : t("form.titleNew")} href={"/finance/accounts"} />

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <Card className="gap-0 py-1">
          <FieldRow label={t("form.name")}>
            <input
              name="name"
              aria-label={t("form.name")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("form.namePlaceholder")}
              required
              maxLength={60}
              autoComplete="off"
              className={`${fieldInput} w-48`}
            />
          </FieldRow>
          <FieldRow label={t("form.type")}>
            <select
              name="type"
              aria-label={t("form.type")}
              value={type}
              onChange={(e) => setType(e.target.value as AccountType)}
              className={fieldInput}
            >
              {ACCOUNT_TYPES.map((v) => (
                <option key={v} value={v}>
                  {t(`types.${v}`)}
                </option>
              ))}
            </select>
          </FieldRow>
          <FieldRow label={t("form.institution")}>
            <input
              name="institution"
              aria-label={t("form.institution")}
              defaultValue={initial.institution}
              placeholder={t("form.optional")}
              maxLength={60}
              autoComplete="off"
              className={textField}
            />
          </FieldRow>
          <FieldRow label={t("form.openingBalance")}>
            {/* Full keyboard: numeric pads on iOS have no minus sign, and the balance may be negative. */}
            <input
              name="opening_balance"
              aria-label={t("form.openingBalance")}
              aria-describedby="opening-balance-hint"
              defaultValue={initial.openingBalance}
              placeholder={formatMoneyInput(0, locale)}
              maxLength={20}
              autoComplete="off"
              className={textField}
            />
          </FieldRow>
        </Card>
        <p id="opening-balance-hint" className="type-caption -mt-1.5 px-1 text-muted-foreground">
          {t("form.openingBalanceHint")}
        </p>

        {isCard && (
          <section aria-labelledby="card-details" className="space-y-2">
            <h2 id="card-details" className="type-caption px-1 text-muted-foreground">
              {t("form.cardDetails")}
            </h2>
            <Card className="gap-0 py-1">
              <FieldRow label={t("form.last4")}>
                <input
                  name="last4"
                  aria-label={t("form.last4")}
                  defaultValue={initial.last4}
                  placeholder={t("form.optional")}
                  inputMode="numeric"
                  pattern="[0-9]{4}"
                  maxLength={4}
                  autoComplete="off"
                  className={textField}
                />
              </FieldRow>
              <FieldRow label={t("form.creditLimit")}>
                <input
                  name="credit_limit"
                  aria-label={t("form.creditLimit")}
                  defaultValue={initial.creditLimit}
                  placeholder={t("form.optional")}
                  inputMode="decimal"
                  maxLength={20}
                  autoComplete="off"
                  className={textField}
                />
              </FieldRow>
              <FieldRow label={t("form.statementDay")}>
                <select
                  name="statement_day"
                  aria-label={t("form.statementDay")}
                  defaultValue={initial.statementDay}
                  className={fieldInput}
                >
                  <option value="">{t("form.none")}</option>
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </FieldRow>
            </Card>
          </section>
        )}

        <FormError message={state?.error} />

        <SubmitButton
          pending={pending}
          disabled={!name.trim()}
          label={id ? t("form.save") : t("form.create")}
          pendingLabel={t("form.saving")}
        />
      </form>

      {id && !archived && (
        <div className="mt-2 space-y-2">
          <ArchiveButton id={id} name={initial.name} mode="archive" />
          <p className="type-caption px-1 text-center text-muted-foreground">{t("form.archiveHint")}</p>
        </div>
      )}
      {id && archived && <ArchiveButton id={id} name={initial.name} mode="restore" className="items-center" />}
    </main>
  );
}
