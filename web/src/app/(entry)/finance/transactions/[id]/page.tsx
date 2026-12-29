import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { FieldRow } from "@/components/vida/field-row";
import { UUID } from "@/app/(entry)/finance/add/fields";
import { TransactionForm } from "@/app/(entry)/finance/add/form";
import { EntryHeader } from "@/components/vida/entry-header";
import { loadFormOptions } from "@/app/(entry)/finance/add/options";
import { money, shortDate } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { cleanListFilters, transactionListHref, type ListFilters } from "@/lib/transaction-list";
import { updateTransaction } from "./actions";
import { DeleteTransactionButton } from "./delete-button";

export const dynamic = "force-dynamic";

const accountLabel = (a: { name: string; last4: string | null } | null) =>
  a ? (a.last4 ? `${a.name} •• ${a.last4}` : a.name) : "—";

// Positive amount in the keypad's format: "850", "34.90".
function keypadAmount(n: number) {
  const abs = Math.abs(n);
  return Number.isInteger(abs) ? String(abs) : abs.toFixed(2);
}

export default async function EditTransactionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<ListFilters>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  // In parallel: the context check (redirects if signed out) and the row.
  // RLS: a row from another household reads as "not found".
  const [, { data: txn, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase
      .from("transactions")
      .select("id, kind, amount, occurred_on, account_id, category_id, entity_id, transfer_id, merchant")
      .eq("id", id)
      .maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the transaction.");
  if (!txn) notFound();

  // Where it was opened from (the list's filters or a budget), kept on the close link and after saving/deleting.
  const filters = cleanListFilters(sp);
  const back = transactionListHref(filters);
  const hidden = { return_type: filters.type ?? "", return_month: filters.month ?? "", return_budget: filters.budget ?? "" };

  if (txn.transfer_id || txn.kind === "transfer") {
    return <TransferSummary id={txn.id} transferId={txn.transfer_id} back={back} hidden={hidden} />;
  }

  const options = await loadFormOptions(supabase, {
    accountId: txn.account_id,
    categoryId: txn.category_id,
    entityId: txn.entity_id,
  });

  return (
    <TransactionForm
      mode="edit"
      action={updateTransaction}
      closeHref={back}
      hidden={hidden}
      transaction={{
        id: txn.id,
        kind: txn.kind === "income" ? "income" : "expense",
        amount: keypadAmount(Number(txn.amount)),
        accountId: txn.account_id,
        categoryId: txn.category_id,
        entityId: txn.entity_id,
        occurredOn: txn.occurred_on,
        merchant: txn.merchant,
      }}
      {...options}
      footer={<DeleteTransactionButton id={txn.id} hidden={hidden} className="mt-3" />}
    />
  );
}

// Transfers are read-only (two legs): summary plus delete, which removes both legs.
async function TransferSummary({
  id,
  transferId,
  back,
  hidden,
}: {
  id: string;
  transferId: string | null;
  back: string;
  hidden: Record<string, string>;
}) {
  const [t, ta, locale, supabase] = await Promise.all([
    getTranslations("EditTransaction"),
    getTranslations("AddTransaction"),
    getLocale(),
    createClient(),
  ]);

  const { data: legs } = transferId
    ? await supabase
        .from("transactions")
        .select("id, amount, occurred_on, description, accounts(name, last4)")
        .eq("transfer_id", transferId)
    : { data: [] };
  if (!legs?.length) notFound();

  const from = legs.find((l) => Number(l.amount) < 0);
  const to = legs.find((l) => Number(l.amount) > 0);
  const leg = from ?? to ?? legs[0];
  const note = legs.find((l) => l.description)?.description;

  return (
    <main className="flex flex-col gap-3.5">
      <EntryHeader title={t("titleTransfer")} href={back} />

      <p className="type-display-xl py-1.5 text-center">
        <span className="sr-only">{t("amount")}: </span>
        {money(Math.abs(Number(leg.amount)), locale)}
      </p>

      <Card className="gap-0 py-1">
        <FieldRow label={ta("date")}>{shortDate(leg.occurred_on, locale)}</FieldRow>
        <FieldRow label={ta("from")}>{accountLabel(from?.accounts ?? null)}</FieldRow>
        <FieldRow label={ta("to")}>{accountLabel(to?.accounts ?? null)}</FieldRow>
        {note && (
          <FieldRow label={ta("note")}>
            <span className="line-clamp-2 break-words">{note}</span>
          </FieldRow>
        )}
      </Card>

      <p className="type-caption px-1 text-muted-foreground">{t("transferReadOnly")}</p>

      <DeleteTransactionButton id={id} transfer hidden={hidden} />
    </main>
  );
}
