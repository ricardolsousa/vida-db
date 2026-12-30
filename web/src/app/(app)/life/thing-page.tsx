import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { TRANSACTION_ROW_SELECT, TransactionRow } from "@/app/(app)/finance/transaction-row";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/vida/page-header";
import { LinkIcon } from "@/components/vida/pending";
import { thingPath, type ThingKind } from "@/lib/life";
import type { SupabaseServerClient } from "@/types/supabase";
import { REMINDER_ROW_SELECT, ReminderRow } from "./reminder-row";

const EXPENSES_SHOWN = 10;

// A thing's page (car, animal…): details, every open reminder, and the latest expenses linked
// to it (entity_id). The kind's page only loads the thing and says which details to show.
export async function ThingPage({
  supabase,
  kind,
  id,
  name,
  subtitle,
  details,
  today,
}: {
  supabase: SupabaseServerClient;
  kind: ThingKind;
  id: string;
  name: string;
  subtitle?: string | null;
  details: [label: string, value: string | undefined][];
  today: string;
}) {
  const [t, reminders, expenses] = await Promise.all([
    getTranslations("Life"),
    supabase.from("reminders").select(REMINDER_ROW_SELECT).eq("entity_id", id).is("completed_at", null).order("due_on"),
    supabase
      .from("transactions")
      .select(TRANSACTION_ROW_SELECT)
      .eq("entity_id", id)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(EXPENSES_SHOWN),
  ]);
  if (reminders.error || expenses.error) throw new Error("Could not load the page.");
  const shown = details.filter((d): d is [string, string] => Boolean(d[1]));

  return (
    <main className="space-y-4">
      <PageHeader
        backHref={thingPath(kind)}
        caption={subtitle ?? undefined}
        title={name}
        end={
          <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={t("edit")}>
            <Link href={`${thingPath(kind, id)}/edit`}>
              <LinkIcon icon="edit" />
            </Link>
          </Button>
        }
      />

      {shown.length > 0 && (
        <Card className="gap-0 py-1" aria-label={t("details")}>
          <dl>
            {shown.map(([label, value]) => (
              <div key={label} className="flex min-h-tap-target items-center justify-between gap-3">
                <dt className="type-body text-muted-foreground">{label}</dt>
                <dd className="type-body truncate">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      <section aria-labelledby="thing-reminders" className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <h2 id="thing-reminders" className="type-headline">
            {t("reminders")}
          </h2>
          <Link
            href={`/life/reminders/new?entity=${id}`}
            className="type-label rounded-sm text-brand outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t("newReminder")}
          </Link>
        </div>
        <Card variant="list">
          {reminders.data.length ? (
            reminders.data.map((r) => <ReminderRow key={r.id} r={r} today={today} onThing />)
          ) : (
            <p className="type-body px-2 py-1.5 text-muted-foreground">{t("remindersEmpty")}</p>
          )}
        </Card>
      </section>

      <section aria-labelledby="thing-expenses" className="space-y-2">
        <h2 id="thing-expenses" className="type-headline">
          {t("expenses")}
        </h2>
        <Card variant="list">
          {expenses.data.length ? (
            expenses.data.map((row) => <TransactionRow key={row.id} row={row} href={`/finance/transactions/${row.id}`} />)
          ) : (
            <p className="type-body px-2 py-1.5 text-muted-foreground">{t("expensesEmpty", { name })}</p>
          )}
        </Card>
      </section>
    </main>
  );
}
