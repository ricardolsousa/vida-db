import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/vida/page-header";
import { todayIn } from "@/lib/format";
import { isReached, isTargetReached, loadGoals, loadPersonalGoals, type Goal, type PersonalGoal } from "@/lib/goals";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { GoalSummary } from "./goal-summary";
import { TargetSummary } from "./target-summary";

export const dynamic = "force-dynamic";

// Goals (Life tab): savings goals (the household's) and personal goals (a number and a unit,
// only the signed-in person's), open ones first, then the ones already reached.
// Tap one to log progress; the floating + adds a goal of either type.
export default async function Goals() {
  const [t, supabase] = await Promise.all([getTranslations("Goals"), createClient()]);
  const [{ timezone }, savings, targets] = await Promise.all([getHouseholdContext(supabase), loadGoals(supabase), loadPersonalGoals(supabase)]);
  const today = todayIn(timezone);

  const card = (href: string, key: string, children: React.ReactNode) => (
    <Link
      key={key}
      href={href}
      className="block rounded-2xl bg-card px-4 py-3.5 outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-[0.99]"
    >
      {children}
    </Link>
  );
  const saving = (g: Goal) => card(`/life/goals/${g.id}`, g.id, <GoalSummary goal={g} today={today} />);
  const target = (g: PersonalGoal) => card(`/life/goals/personal/${g.id}`, g.id, <TargetSummary goal={g} today={today} />);
  const sections = [
    { id: "savings", title: t("savings"), items: savings.filter((g) => !isReached(g)).map(saving) },
    { id: "targets", title: t("targets.section"), items: targets.filter((g) => !isTargetReached(g)).map(target) },
    { id: "reached", title: t("doneSection"), items: [...savings.filter(isReached).map(saving), ...targets.filter(isTargetReached).map(target)] },
  ].filter((s) => s.items.length);

  return (
    <main className="space-y-4">
      <PageHeader backHref="/life" title={t("title")} />
      {sections.length === 0 && <p className="type-body text-muted-foreground">{t("empty")}</p>}
      {sections.map((s) => (
        <section key={s.id} aria-labelledby={s.id} className="space-y-2">
          <h2 id={s.id} className="type-caption px-1 text-muted-foreground">
            {s.title}
          </h2>
          {s.items}
        </section>
      ))}
    </main>
  );
}
