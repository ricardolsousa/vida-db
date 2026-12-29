import { getLocale, getTranslations } from "next-intl/server";

import { Progress } from "@/components/ui/progress";
import type { Locale } from "@/i18n/locales";
import { money } from "@/lib/format";
import { goalPct, monthYear, projection, type Goal } from "@/lib/goals";

// A goal's name, "saved of target", bar and the line that says when it gets there.
// `showName={false}` on the goal's own page, where the header already names it.
export async function GoalSummary({ goal, today, showName = true }: { goal: Goal; today: string; showName?: boolean }) {
  const [t, locale] = await Promise.all([getTranslations("Goals"), getLocale()]);
  const eur = (n: number) => money(n, locale as Locale);
  const p = projection(goal, today);
  const line =
    p === null
      ? t("noPlan")
      : p.kind === "reached"
        ? t("reached")
        : p.kind === "late"
          ? t("late", { amount: eur(p.left) })
          : p.kind === "needed"
            ? t("needed", { month: monthYear(p.month, locale as Locale), amount: eur(p.perMonth) })
            : t("pace", { month: monthYear(p.month, locale as Locale), amount: eur(p.perMonth) });

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        {showName && <h3 className="type-headline truncate">{goal.name}</h3>}
        <span className={showName ? "type-caption shrink-0 text-muted-foreground" : "type-headline"}>
          {t("savedOf", { saved: eur(goal.saved), target: eur(goal.target) })}
        </span>
      </div>
      <Progress value={goalPct(goal)} aria-label={goal.name} />
      <p className={p?.kind === "late" ? "type-caption text-coral-ink" : "type-caption text-muted-foreground"}>{line}</p>
    </div>
  );
}
