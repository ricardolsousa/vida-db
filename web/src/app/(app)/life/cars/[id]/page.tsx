import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { TRANSACTION_ROW_SELECT, TransactionRow } from "@/app/(app)/finance/transaction-row";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/vida/page-header";
import { LinkIcon } from "@/components/vida/pending";
import { UUID } from "@/lib/form";
import { todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { carAttributes } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { REMINDER_ROW_SELECT, ReminderRow } from "../../reminder-row";

export const dynamic = "force-dynamic";

const EXPENSES_SHOWN = 10;

// A car: its details, every open reminder, and the latest expenses linked to it (entity_id).
export default async function CarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [t, supabase] = await Promise.all([getTranslations("Life"), createClient()]);
  // RLS: a car from another household simply isn't returned.
  const [{ timezone }, car, reminders, expenses] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("entities").select("id, name, subtitle, attributes").eq("id", id).eq("kind", "vehicle").is("archived_at", null).maybeSingle(),
    supabase.from("reminders").select(REMINDER_ROW_SELECT).eq("entity_id", id).is("completed_at", null).order("due_on"),
    supabase
      .from("transactions")
      .select(TRANSACTION_ROW_SELECT)
      .eq("entity_id", id)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(EXPENSES_SHOWN),
  ]);
  if (car.error || reminders.error || expenses.error) throw new Error("Could not load the car.");
  if (!car.data) notFound();

  const today = todayIn(timezone);
  const a = carAttributes(car.data.attributes);
  const details = [
    [t("car.plate"), a.plate],
    [t("car.makeModel"), [a.make, a.model].filter(Boolean).join(" ") || undefined],
    [t("car.year"), a.year?.toString()],
    [t("car.fuel"), a.fuel ? t(`fuels.${a.fuel}`) : undefined],
  ].filter((d): d is [string, string] => Boolean(d[1]));

  return (
    <main className="space-y-4">
      <PageHeader
        backHref="/life"
        caption={car.data.subtitle ?? undefined}
        title={car.data.name}
        end={
          <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={t("edit")}>
            <Link href={`/life/cars/${id}/edit`}>
              <LinkIcon icon="edit" />
            </Link>
          </Button>
        }
      />

      {details.length > 0 && (
        <Card className="gap-0 py-1" aria-label={t("details")}>
          <dl>
            {details.map(([label, value]) => (
              <div key={label} className="flex min-h-tap-target items-center justify-between gap-3">
                <dt className="type-body text-muted-foreground">{label}</dt>
                <dd className="type-body truncate">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      <section aria-labelledby="car-reminders" className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <h2 id="car-reminders" className="type-headline">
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
            reminders.data.map((r) => <ReminderRow key={r.id} r={r} today={today} fromCar />)
          ) : (
            <p className="type-body px-2 py-1.5 text-muted-foreground">{t("remindersEmpty")}</p>
          )}
        </Card>
      </section>

      <section aria-labelledby="car-expenses" className="space-y-2">
        <h2 id="car-expenses" className="type-headline">
          {t("expenses")}
        </h2>
        <Card variant="list">
          {expenses.data.length ? (
            expenses.data.map((row) => <TransactionRow key={row.id} row={row} href={`/finance/transactions/${row.id}`} />)
          ) : (
            <p className="type-body px-2 py-1.5 text-muted-foreground">{t("expensesEmpty")}</p>
          )}
        </Card>
      </section>
    </main>
  );
}
