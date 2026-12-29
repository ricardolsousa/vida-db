import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { BudgetBar } from "@/components/vida/budget-bar";
import { PageHeader } from "@/components/vida/page-header";
import type { Locale } from "@/i18n/locales";
import { money } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

// This month's budgets (v_budget_progress: spending includes subcategories), most used first.
// Tap one to change its amount or warning; the floating + adds one.
export default async function Budgets() {
  const [t, tf, locale, supabase] = await Promise.all([getTranslations("Budgets"), getTranslations("Finance"), getLocale(), createClient()]);
  const [, { data, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase.from("v_budget_progress").select("budget_id, category_name, budget, spent, remaining, pct, warn_at_pct").order("pct", { ascending: false }),
  ]);
  if (error) throw new Error("Could not load budgets.");

  const eur = (n: number) => money(n, locale as Locale);
  const total = data.reduce((s, b) => s + Number(b.budget), 0);
  const spent = data.reduce((s, b) => s + Number(b.spent), 0);

  return (
    <main className="space-y-4">
      <PageHeader
        backHref="/finance"
        caption={data.length ? t("summary", { spent: eur(spent), budget: eur(total) }) : undefined}
        title={t("title")}
      />

      {data.length === 0 ? (
        <p className="type-body text-muted-foreground">{t("empty")}</p>
      ) : (
        <Card variant="list" className="gap-1">
          {data.map((b) => {
            const remaining = Number(b.remaining);
            return (
              <Link
                key={b.budget_id}
                href={`/finance/budgets/${b.budget_id}`}
                className="block space-y-1 rounded-lg px-2 py-2.5 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring active:bg-muted"
              >
                <BudgetBar
                  name={b.category_name ?? ""}
                  caption={tf("budgetOf", { spent: eur(Number(b.spent)), budget: eur(Number(b.budget)) })}
                  pct={Number(b.pct)}
                  warnAt={Number(b.warn_at_pct)}
                />
                <p className={cn("type-caption", remaining < 0 ? "text-coral-ink" : "text-muted-foreground")}>
                  {remaining < 0 ? t("over", { amount: eur(-remaining) }) : t("left", { amount: eur(remaining) })}
                </p>
              </Link>
            );
          })}
        </Card>
      )}
    </main>
  );
}
