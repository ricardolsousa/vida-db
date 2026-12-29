import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { TRANSACTION_ROW_SELECT, TransactionRow } from "@/app/(app)/finance/transaction-row";
import { Card } from "@/components/ui/card";
import type { Locale } from "@/i18n/locales";
import { UUID } from "@/lib/form";
import { addDays, money, monthName, monthRange, shortDate, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { groupByDay } from "@/lib/transaction-list";
import { BudgetForm } from "../budget-form";

export const dynamic = "force-dynamic";

// Edit a budget (amount, warning, delete) and see this month's expenses that count towards it:
// its category and the category's subcategories, like v_budget_progress. Each one opens for
// editing and returns here (`?budget=`).
export default async function EditBudget({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [t, tt, locale, supabase] = await Promise.all([getTranslations("Budgets"), getTranslations("Transactions"), getLocale(), createClient()]);
  // RLS: a budget from another household simply isn't returned.
  const [{ timezone }, { data: b, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("budgets").select("id, amount, warn_at_pct, category_id, categories(name)").eq("id", id).maybeSingle(),
  ]);
  if (error) throw new Error("Could not load the budget.");
  if (!b) notFound();

  const today = todayIn(timezone);
  const month = today.slice(0, 7);
  const range = monthRange(month);
  const subs = await supabase.from("categories").select("id").eq("parent_id", b.category_id);
  if (subs.error) throw new Error("Could not load the budget.");
  const { data: rows, error: rowsError } = await supabase
    .from("transactions")
    .select(TRANSACTION_ROW_SELECT)
    .eq("kind", "expense")
    .in("category_id", [b.category_id, ...subs.data.map((c) => c.id)])
    .gte("occurred_on", range.start)
    .lt("occurred_on", range.end)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (rowsError) throw new Error("Could not load the budget's expenses.");
  const total = rows.reduce((s, r) => s + Math.abs(Number(r.amount)), 0);
  // Lower case mid-sentence in Portuguese ("Despesas de dezembro"), capitalised in English.
  const name = monthName(month, locale as Locale);
  const monthLabel = locale === "pt-PT" ? name.toLowerCase() : name;

  return (
    <BudgetForm id={b.id} category={b.categories?.name ?? ""} amount={Number(b.amount)} warnAt={b.warn_at_pct}>
      <section aria-labelledby="budget-expenses" className="space-y-2">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 id="budget-expenses" className="type-headline">
            {t("expensesTitle", { month: monthLabel })}
          </h2>
          {rows.length > 0 && (
            <span className="type-caption shrink-0 text-muted-foreground">
              {t("expensesCount", { count: rows.length, total: money(total, locale as Locale) })}
            </span>
          )}
        </div>
        {rows.length === 0 && (
          <Card>
            <p className="type-body text-muted-foreground">{t("expensesEmpty")}</p>
          </Card>
        )}
        {groupByDay(rows).map((day) => (
          <Card key={day.date} variant="list" aria-labelledby={`d-${day.date}`} role="group">
            <h3 id={`d-${day.date}`} className="type-caption px-2 pt-1.5 text-muted-foreground">
              {day.date === today ? tt("today") : day.date === addDays(today, -1) ? tt("yesterday") : shortDate(day.date, locale as Locale)}
            </h3>
            {day.rows.map((row) => (
              <TransactionRow key={row.id} row={row} href={`/finance/transactions/${row.id}?budget=${b.id}`} />
            ))}
          </Card>
        ))}
      </section>
    </BudgetForm>
  );
}
