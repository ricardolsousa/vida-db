import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { setPaused } from "@/app/(entry)/finance/recurring/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ListRow } from "@/components/vida/list-row";
import { PageHeader } from "@/components/vida/page-header";
import { LinkIcon } from "@/components/vida/pending";
import type { Locale } from "@/i18n/locales";
import { UUID } from "@/lib/form";
import { dayMonth, money, signedMoney, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { addPeriod, isEnded, RECURRING_SELECT } from "@/lib/recurring";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { ActionButton, PayPanel } from "./pay-panel";

export const dynamic = "force-dynamic";

// A recurring payment: mark the next one as paid (or received), skip it or pause, and the
// latest payments made. The pencil edits or deletes it.
export default async function RecurringPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [t, tk, tr, locale, supabase] = await Promise.all([
    getTranslations("Recurring"),
    getTranslations("Recurring.kinds"),
    getTranslations("Tasks.repeat"),
    getLocale(),
    createClient(),
  ]);
  // RLS: a payment from another household simply isn't returned.
  const [{ timezone }, item, accounts, history] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("recurring_items").select(RECURRING_SELECT).eq("id", id).maybeSingle(),
    supabase.from("accounts").select("id, name").is("archived_at", null).order("sort_order").order("name"),
    supabase
      .from("transactions")
      .select("id, amount, occurred_on, accounts(name)")
      .eq("recurring_id", id)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(12),
  ]);
  if (item.error || accounts.error || history.error) throw new Error("Could not load the payment.");
  const r = item.data;
  if (!r) notFound();
  const l = locale as Locale;
  const date = (d: string) => `${dayMonth(d, l)}${d.slice(0, 4) === todayIn(timezone).slice(0, 4) ? "" : ` ${d.slice(0, 4)}`}`;

  return (
    <main className="space-y-4">
      <PageHeader
        backHref="/finance/recurring"
        caption={`${tk(r.kind)} · ${tr(r.frequency)} · ${money(Number(r.amount), l)}`}
        title={r.name}
        end={
          <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={t("edit")}>
            <Link href={`/finance/recurring/${id}/edit`}>
              <LinkIcon icon="edit" />
            </Link>
          </Button>
        }
      />

      {isEnded(r) ? (
        <Card>
          <p className="type-body text-muted-foreground">{t("endedNote", { date: date(r.ends_on!) })}</p>
        </Card>
      ) : r.paused_at ? (
        <>
          <Card>
            <p className="type-body text-muted-foreground">{t("pausedNote")}</p>
          </Card>
          <ActionButton action={setPaused.bind(null, id, false)} label={t("resume")} pendingLabel={t("pausing")} primary />
        </>
      ) : (
        <PayPanel
          key={r.next_due_on}
          id={id}
          due={r.next_due_on}
          income={r.kind === "income"}
          amount={Number(r.amount)}
          accountId={r.account_id}
          accounts={accounts.data}
          today={todayIn(timezone)}
          dueLabel={date(r.next_due_on)}
          nextLabel={date(addPeriod(r.next_due_on, r.frequency, r.interval_count))}
        />
      )}

      <section aria-labelledby="recurring-history" className="space-y-2">
        <h2 id="recurring-history" className="type-headline px-1">
          {t("history")}
        </h2>
        <Card variant="list">
          {history.data.length ? (
            history.data.map((row) => (
              <ListRow
                key={row.id}
                href={`/finance/transactions/${row.id}`}
                title={date(row.occurred_on)}
                subtitle={row.accounts?.name}
                end={<span className={cn("tabular-nums", Number(row.amount) > 0 && "text-brand")}>{signedMoney(Number(row.amount), l)}</span>}
              />
            ))
          ) : (
            <p className="type-body px-2 py-1.5 text-muted-foreground">{t("historyEmpty")}</p>
          )}
        </Card>
      </section>
    </main>
  );
}
