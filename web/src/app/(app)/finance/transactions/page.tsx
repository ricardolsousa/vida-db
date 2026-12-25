import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { icons } from "@/components/vida/icons";
import { PageHeader } from "@/components/vida/page-header";
import { LinkIcon } from "@/components/vida/pending";
import { addDays, monthName, monthRange, shortDate, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { TRANSACTION_ROW_SELECT, TransactionRow } from "../transaction-row";
import { TypeFilterChips, type TypeFilter } from "./filter";

export const dynamic = "force-dynamic";

const MAX_ROWS = 500; // per month; plenty for personal use

export default async function Transactions({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; month?: string }>;
}) {
  const sp = await searchParams;
  const type: TypeFilter = sp.type === "expenses" || sp.type === "income" ? sp.type : "all";

  const [t, locale, supabase] = await Promise.all([getTranslations("Transactions"), getLocale(), createClient()]);
  const { timezone } = await getHouseholdContext(supabase);
  const today = todayIn(timezone);
  const currentMonth = today.slice(0, 7);
  const month = sp.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month) && sp.month <= currentMonth ? sp.month : currentMonth;
  const range = monthRange(month);

  let query = supabase
    .from("transactions")
    .select(TRANSACTION_ROW_SELECT, { count: "exact" })
    .gte("occurred_on", range.start)
    .lt("occurred_on", range.end)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range(0, MAX_ROWS - 1);
  if (type === "expenses") query = query.eq("kind", "expense");
  if (type === "income") query = query.eq("kind", "income");

  const { data, count, error } = await query;
  if (error) throw new Error("Could not load transactions.");

  // Group by day (already sorted).
  const days: { date: string; rows: typeof data }[] = [];
  for (const row of data) {
    const last = days.at(-1);
    if (last?.date === row.occurred_on) last.rows.push(row);
    else days.push({ date: row.occurred_on, rows: [row] });
  }

  const dayLabel = (date: string) =>
    date === today ? t("today") : date === addDays(today, -1) ? t("yesterday") : shortDate(date, locale);

  const total = count ?? data.length;
  const qs = (m: string) => {
    const p = new URLSearchParams();
    if (type !== "all") p.set("type", type);
    if (m !== currentMonth) p.set("month", m);
    const s = p.toString();
    return s ? `?${s}` : "";
  };
  const sameYear = month.slice(0, 4) === currentMonth.slice(0, 4);
  const Forward = icons.forward;
  const empty = type === "expenses" ? t("emptyExpenses") : type === "income" ? t("emptyIncome") : t("empty");

  return (
    <main className="space-y-4">
      {/* Month arrows in the header, so other months are one tap away however long the list is. */}
      <PageHeader
        backHref="/finance"
        caption={`${monthName(month, locale, !sameYear)} · ${t("count", { count: total })}`}
        title={t("title")}
        end={
          <nav aria-label={t("otherMonths")} className="flex items-center">
            <Button asChild variant="ghost" size="icon" aria-label={t("previousMonth", { month: monthName(range.prev, locale, true) })}>
              <Link href={`/finance/transactions${qs(range.prev)}`}>
                <LinkIcon icon="back" />
              </Link>
            </Button>
            {month < currentMonth ? (
              <Button asChild variant="ghost" size="icon" aria-label={t("nextMonth", { month: monthName(range.next, locale, true) })}>
                <Link href={`/finance/transactions${qs(range.next)}`}>
                  <LinkIcon icon="forward" />
                </Link>
              </Button>
            ) : (
              <Button variant="ghost" size="icon" disabled aria-label={t("nextMonth", { month: monthName(range.next, locale, true) })}>
                <Forward aria-hidden />
              </Button>
            )}
          </nav>
        }
      />

      <Suspense>
        <TypeFilterChips value={type} />
      </Suspense>

      {days.length === 0 ? (
        <Card>
          <p className="type-body text-muted-foreground">{empty}</p>
        </Card>
      ) : (
        days.map((day) => (
          <Card key={day.date} variant="list" aria-labelledby={`d-${day.date}`} role="group">
            <h2 id={`d-${day.date}`} className="type-caption px-2 pt-1.5 text-muted-foreground">
              {dayLabel(day.date)}
            </h2>
            {day.rows.map((row) => (
              <TransactionRow key={row.id} row={row} href={`/finance/transactions/${row.id}${qs(month)}`} />
            ))}
          </Card>
        ))
      )}

      {total > data.length && (
        <p className="type-caption text-center text-muted-foreground">
          {t("showingLatest", { shown: data.length, total })}
        </p>
      )}
    </main>
  );
}
