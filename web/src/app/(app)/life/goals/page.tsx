import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/vida/page-header";
import { todayIn } from "@/lib/format";
import { isReached, loadGoals } from "@/lib/goals";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { GoalSummary } from "./goal-summary";

export const dynamic = "force-dynamic";

// Goals (Life tab). Part 1: savings goals, open ones first, then the ones already reached.
// Tap one to see what's been put aside and add more; the floating + adds a goal.
export default async function Goals() {
  const [t, supabase] = await Promise.all([getTranslations("Goals"), createClient()]);
  const [{ timezone }, goals] = await Promise.all([getHouseholdContext(supabase), loadGoals(supabase)]);
  const today = todayIn(timezone);
  const open = goals.filter((g) => !isReached(g));
  const reached = goals.filter(isReached);

  const card = (g: (typeof goals)[number]) => (
    <Link
      key={g.id}
      href={`/life/goals/${g.id}`}
      className="block rounded-2xl bg-card px-4 py-3.5 outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-[0.99]"
    >
      <GoalSummary goal={g} today={today} />
    </Link>
  );

  return (
    <main className="space-y-4">
      <PageHeader backHref="/life" title={t("title")} />
      {goals.length === 0 && <p className="type-body text-muted-foreground">{t("empty")}</p>}
      {open.length > 0 && (
        <section aria-labelledby="savings" className="space-y-2">
          <h2 id="savings" className="type-caption px-1 text-muted-foreground">
            {t("savings")}
          </h2>
          {open.map(card)}
        </section>
      )}
      {reached.length > 0 && (
        <section aria-labelledby="reached" className="space-y-2">
          <h2 id="reached" className="type-caption px-1 text-muted-foreground">
            {t("doneSection")}
          </h2>
          {reached.map(card)}
        </section>
      )}
    </main>
  );
}
