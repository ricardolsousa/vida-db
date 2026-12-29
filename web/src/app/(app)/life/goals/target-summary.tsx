import { getLocale, getTranslations } from "next-intl/server";

import { Progress } from "@/components/ui/progress";
import type { Locale } from "@/i18n/locales";
import { formatQuantity, monthYear, targetPct, targetProjection, type PersonalGoal } from "@/lib/goals";

// A personal goal's name, "done of target unit", bar and the line about what's left.
// `showName={false}` on the goal's own page, where the header already names it.
export async function TargetSummary({ goal, today, showName = true }: { goal: PersonalGoal; today: string; showName?: boolean }) {
  const [t, locale] = await Promise.all([getTranslations("Goals.targets"), getLocale()]);
  const n = (x: number) => formatQuantity(x, locale as Locale);
  const p = targetProjection(goal, today);
  const line =
    p.kind === "reached"
      ? t("reached")
      : p.kind === "late"
        ? t("late", { amount: n(p.left), unit: goal.unit })
        : p.kind === "needed"
          ? t("needed", { month: monthYear(p.month, locale as Locale), amount: n(p.perMonth), unit: goal.unit })
          : t("left", { amount: n(p.left), unit: goal.unit });

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        {showName && <h3 className="type-headline truncate">{goal.title}</h3>}
        <span className={showName ? "type-caption shrink-0 text-muted-foreground" : "type-headline"}>
          {t("progress", { done: n(goal.done), target: n(goal.target), unit: goal.unit })}
        </span>
      </div>
      <Progress value={targetPct(goal)} aria-label={goal.title} />
      <p className={p.kind === "late" ? "type-caption text-coral-ink" : "type-caption text-muted-foreground"}>{line}</p>
    </div>
  );
}
