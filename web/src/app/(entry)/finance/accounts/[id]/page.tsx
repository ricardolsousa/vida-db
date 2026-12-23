import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";

import { getHouseholdContext } from "@/lib/household";
import { formatMoneyInput } from "@/lib/money-input";
import { createClient } from "@/lib/supabase/server";
import { AccountForm } from "../account-form";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditAccount({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const [locale, supabase] = await Promise.all([getLocale(), createClient()]);
  // In parallel: the context check (redirects if signed out) and the row.
  // RLS: an account from another household simply isn't returned.
  const [, { data: a, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase
      .from("accounts")
      .select("id, name, type, institution, opening_balance, last4, credit_limit, statement_day, archived_at")
      .eq("id", id)
      .maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the account.");
  if (!a) notFound();

  return (
    <AccountForm
      id={a.id}
      archived={!!a.archived_at}
      initial={{
        name: a.name,
        type: a.type,
        institution: a.institution ?? "",
        openingBalance: formatMoneyInput(Number(a.opening_balance), locale),
        last4: a.last4 ?? "",
        creditLimit: a.credit_limit === null ? "" : formatMoneyInput(Number(a.credit_limit), locale),
        statementDay: a.statement_day === null ? "" : String(a.statement_day),
      }}
    />
  );
}
