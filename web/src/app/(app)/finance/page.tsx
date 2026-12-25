import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { progressTone } from "@/components/ui/progress-tone";
import { HeroCard } from "@/components/vida/hero-card";
import { icons } from "@/components/vida/icons";
import { ListRow } from "@/components/vida/list-row";
import { PageHeader } from "@/components/vida/page-header";
import { activeTotal, loadAccountsWithBalances } from "@/lib/accounts";
import { money, monthName, monthRange, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { SpendingBreakdown } from "./spending-breakdown";
import { TRANSACTION_ROW_SELECT, TransactionRow } from "./transaction-row";

export const dynamic = "force-dynamic";

// Finance summary, top to bottom: how much there is (balance), where to go (accounts,
// transactions), where the money went this month (spending, budgets) and what happened last.
export default async function Finance() {
  const [t, locale, supabase] = await Promise.all([getTranslations("Finance"), getLocale(), createClient()]);
  const { householdId, timezone } = await getHouseholdContext(supabase);
  const month = todayIn(timezone).slice(0, 7); // "today" in the profile's time zone, not UTC
  const range = monthRange(month);

  const [accounts, spending, budgets, latest] = await Promise.all([
    loadAccountsWithBalances(supabase),
    supabase.rpc("spending_by_category", { p_household: householdId, p_from: range.start, p_to: range.end }),
    // Current-month budgets, most used first. (The view takes "this month" from the database clock, UTC.)
    supabase.from("v_budget_progress").select("budget_id, category_name, budget, spent, pct").order("pct", { ascending: false }).limit(3),
    supabase
      .from("transactions")
      .select(TRANSACTION_ROW_SELECT)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(3),
  ]);
  if (spending.error || budgets.error || latest.error) throw new Error("Could not load the finance summary.");

  const activeCount = accounts.filter((a) => !a.archived_at).length;
  const Forward = icons.forward;
  const chevron = <Forward className="size-5 text-muted-foreground" aria-hidden />;

  return (
    <main className="space-y-4">
      <PageHeader caption={monthName(month, locale)} title={t("title")} />

      <HeroCard label={t("totalBalance")} value={money(activeTotal(accounts), locale)} />

      <Card variant="list">
        <ListRow
          icon="coin"
          tone="ok"
          title={t("accounts")}
          subtitle={t("accountsCount", { count: activeCount })}
          end={chevron}
          href="/finance/accounts"
        />
        <ListRow
          icon="doc"
          tone="blue"
          title={t("transactions")}
          subtitle={t("transactionsHint")}
          end={chevron}
          href="/finance/transactions"
        />
      </Card>

      <Card aria-labelledby="spending-title" role="group">
        <h2 id="spending-title" className="type-headline">{t("spending")}</h2>
        <SpendingBreakdown rows={spending.data} />
      </Card>

      {budgets.data.length > 0 && (
        <Card aria-labelledby="budgets-title" role="group">
          <h2 id="budgets-title" className="type-headline">{t("budgets")}</h2>
          {budgets.data.map((b) => {
            const pct = Number(b.pct ?? 0);
            return (
              <div key={b.budget_id} className="space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="type-headline truncate">{b.category_name}</span>
                  <span className="type-caption shrink-0 text-muted-foreground">
                    {t("budgetOf", { spent: money(Number(b.spent ?? 0), locale), budget: money(Number(b.budget ?? 0), locale) })}
                  </span>
                </div>
                <Progress value={pct} tone={progressTone(pct)} aria-label={b.category_name ?? undefined} />
              </div>
            );
          })}
        </Card>
      )}

      <section aria-labelledby="latest-title" className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <h2 id="latest-title" className="type-headline">{t("latest")}</h2>
          <Link
            href="/finance/transactions"
            className="type-caption flex min-h-tap-target items-center font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t("seeAll")}
          </Link>
        </div>
        <Card variant="list">
          {latest.data.length > 0 ? (
            latest.data.map((row) => <TransactionRow key={row.id} row={row} href={`/finance/transactions/${row.id}`} />)
          ) : (
            <p className="type-body px-2 py-1.5 text-muted-foreground">{t("noTransactions")}</p>
          )}
        </Card>
      </section>
    </main>
  );
}
