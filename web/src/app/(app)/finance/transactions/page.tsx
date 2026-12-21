import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { icons, type IconName } from "@/components/vida/icons";
import { ListRow } from "@/components/vida/list-row";
import type { Tone } from "@/components/vida/tones";
import { addDays, monthName, monthRange, shortDate, signedMoney, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { TypeFilterChips, type TypeFilter } from "./filter";

export const dynamic = "force-dynamic";

const MAX_ROWS = 500; // per month; plenty for personal use

const isIcon = (s: string | null | undefined): s is IconName => !!s && s in icons;
const isTone = (s: string | null | undefined): s is Tone => !!s && ["ok", "warn", "info", "amber", "blue"].includes(s);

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
    .select(
      "id, kind, amount, occurred_on, merchant, description, categories(name, icon, tone), accounts(name), entities(name)",
      { count: "exact" },
    )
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
  const empty = type === "expenses" ? t("emptyExpenses") : type === "income" ? t("emptyIncome") : t("empty");

  return (
    <main className="space-y-4">
      <header>
        <p className="type-caption text-muted-foreground">
          {monthName(month, locale, !sameYear)} · {t("count", { count: total })}
        </p>
        <h1 className="type-title">{t("title")}</h1>
      </header>

      <Suspense>
        <TypeFilterChips value={type} />
      </Suspense>

      {days.length === 0 ? (
        <Card>
          <p className="type-body text-muted-foreground">{empty}</p>
        </Card>
      ) : (
        days.map((day) => (
          <Card key={day.date} aria-labelledby={`d-${day.date}`} role="group">
            <h2 id={`d-${day.date}`} className="type-caption text-muted-foreground">
              {dayLabel(day.date)}
            </h2>
            {day.rows.map((row) => {
              const amount = Number(row.amount);
              const isTransfer = row.kind === "transfer";
              const cat = row.categories;
              const title = isTransfer
                ? (row.description ?? t("transfer"))
                : (row.merchant ?? row.description ?? cat?.name ?? t("noDescription"));
              const subtitle = isTransfer
                ? `${t("transfer")} · ${row.accounts?.name ?? ""}`
                : row.kind === "income"
                  ? (cat?.name ?? row.accounts?.name)
                  : [cat?.name ?? t("noCategory"), row.entities?.name].filter(Boolean).join(" · ");
              return (
                <ListRow
                  key={row.id}
                  href={`/finance/transactions/${row.id}${qs(month)}`}
                  icon={isIcon(cat?.icon) ? cat.icon : "coin"}
                  tone={isTransfer ? "blue" : isTone(cat?.tone) ? cat.tone : "ok"}
                  title={title}
                  subtitle={subtitle}
                  end={
                    <span className={cn(row.kind === "income" && "text-brand", isTransfer && "text-muted-foreground")}>
                      {signedMoney(amount, locale)}
                    </span>
                  }
                />
              );
            })}
          </Card>
        ))
      )}

      {total > data.length && (
        <p className="type-caption text-center text-muted-foreground">
          {t("showingLatest", { shown: data.length, total })}
        </p>
      )}

      <nav aria-label={t("otherMonths")} className="flex gap-2">
        <Button asChild variant="secondary" size="sm" className="flex-1">
          <Link href={`/finance/transactions${qs(range.prev)}`}>‹ {monthName(range.prev, locale)}</Link>
        </Button>
        {month < currentMonth && (
          <Button asChild variant="secondary" size="sm" className="flex-1">
            <Link href={`/finance/transactions${qs(range.next)}`}>{monthName(range.next, locale)} ›</Link>
          </Button>
        )}
      </nav>
    </main>
  );
}
