import { getLocale, getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { DueBadge } from "@/components/vida/due-badge";
import { ListRow } from "@/components/vida/list-row";
import { PageHeader } from "@/components/vida/page-header";
import type { Locale } from "@/i18n/locales";
import { daysFrom } from "@/lib/attention";
import { money, monthRange, signedMoney, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { isActive, isEnded, KIND_LOOK, monthlyAmount, RECURRING_SELECT } from "@/lib/recurring";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Every recurring payment, soonest first: Payments (bills, subscriptions, instalments), Income,
// then the paused or ended ones. The caption sums what's still to pay this month and the
// average a month. Tap one to pay it; the floating + adds one.
export default async function RecurringList() {
  const [t, tr, locale, supabase] = await Promise.all([getTranslations("Recurring"), getTranslations("Tasks.repeatShort"), getLocale(), createClient()]);
  const [{ timezone }, { data, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("recurring_items").select(RECURRING_SELECT).order("next_due_on").order("name"),
  ]);
  if (error) throw new Error("Could not load the payments.");
  const today = todayIn(timezone);
  const nextMonth = monthRange(today.slice(0, 7)).end;
  const l = locale as Locale;

  const active = data.filter(isActive);
  const payments = active.filter((r) => r.kind !== "income");
  const income = active.filter((r) => r.kind === "income");
  const inactive = data.filter((r) => !isActive(r));
  const due = payments.filter((r) => r.next_due_on < nextMonth).reduce((s, r) => s + Number(r.amount), 0);
  const monthly = payments.reduce((s, r) => s + monthlyAmount(r), 0);

  const section = (id: string, title: string, rows: typeof data) =>
    rows.length > 0 && (
      <section aria-labelledby={id} className="space-y-2">
        <h2 id={id} className="type-headline px-1">
          {title}
        </h2>
        <Card variant="list">
          {rows.map((r) => {
            const on = isActive(r);
            const amount = Number(r.amount);
            return (
              <ListRow
                key={r.id}
                href={`/finance/recurring/${r.id}`}
                icon={KIND_LOOK[r.kind].icon}
                tone={KIND_LOOK[r.kind].tone}
                title={r.name}
                subtitle={[on ? r.accounts?.name : isEnded(r) ? t("ended") : t("paused"), tr(r.frequency)].filter(Boolean).join(" · ")}
                end={
                  <span className="flex flex-col items-end gap-0.5">
                    <span className={cn("tabular-nums", r.kind === "income" && "text-brand", !on && "text-muted-foreground")}>
                      {r.kind === "income" ? signedMoney(amount, l) : money(amount, l)}
                    </span>
                    {on && <DueBadge days={daysFrom(today, r.next_due_on)} date={r.next_due_on} />}
                  </span>
                }
              />
            );
          })}
        </Card>
      </section>
    );

  return (
    <main className="space-y-4">
      <PageHeader
        backHref="/finance"
        caption={payments.length ? t("summary", { due: money(due, l), monthly: money(monthly, l) }) : undefined}
        title={t("title")}
      />
      {data.length === 0 && <p className="type-body text-muted-foreground">{t("empty")}</p>}
      {section("recurring-payments", t("payments"), payments)}
      {section("recurring-income", t("income"), income)}
      {section("recurring-inactive", t("inactive"), inactive)}
    </main>
  );
}
