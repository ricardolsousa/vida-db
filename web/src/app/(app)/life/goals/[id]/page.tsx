import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/vida/page-header";
import { LinkIcon } from "@/components/vida/pending";
import type { Locale } from "@/i18n/locales";
import { UUID } from "@/lib/form";
import { dayMonth, signedMoney, todayIn } from "@/lib/format";
import { loadGoals } from "@/lib/goals";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { GoalSummary } from "../goal-summary";
import { ContributionForm } from "./contribution-form";

export const dynamic = "force-dynamic";

// A savings goal: progress and when it gets there, a form to put money aside or take it out,
// and everything recorded so far (newest first). The pencil edits or archives the goal.
export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [t, locale, supabase] = await Promise.all([getTranslations("Goals"), getLocale(), createClient()]);
  // RLS: a goal from another household simply isn't returned.
  const [{ timezone }, goals, contributions] = await Promise.all([
    getHouseholdContext(supabase),
    loadGoals(supabase, id),
    supabase
      .from("goal_contributions")
      .select("id, amount, contributed_on")
      .eq("goal_id", id)
      .order("contributed_on", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);
  if (contributions.error) throw new Error("Could not load the goal.");
  const goal = goals[0];
  if (!goal) notFound();

  return (
    <main className="space-y-4">
      <PageHeader
        backHref="/life/goals"
        title={goal.name}
        end={
          <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={t("edit")}>
            <Link href={`/life/goals/${id}/edit`}>
              <LinkIcon icon="edit" />
            </Link>
          </Button>
        }
      />

      <Card>
        <GoalSummary goal={goal} today={todayIn(timezone)} showName={false} />
      </Card>

      <ContributionForm goalId={goal.id} />

      <section aria-labelledby="contributions" className="space-y-2">
        <h2 id="contributions" className="type-headline">
          {t("contributions")}
        </h2>
        <Card variant="list">
          {contributions.data.length ? (
            contributions.data.map((c) => {
              const amount = Number(c.amount);
              return (
                <div key={c.id} className="flex min-h-tap-target items-center justify-between gap-3 px-2 py-1.5">
                  <div className="min-w-0">
                    <div className="type-body">{amount < 0 ? t("tookOut") : t("putAside")}</div>
                    <div className="type-caption text-muted-foreground">{dayMonth(c.contributed_on, locale as Locale)}</div>
                  </div>
                  <span className={cn("type-headline tabular-nums", amount > 0 ? "text-brand" : "text-foreground")}>
                    {signedMoney(amount, locale as Locale)}
                  </span>
                </div>
              );
            })
          ) : (
            <p className="type-body px-2 py-1.5 text-muted-foreground">{t("contributionsEmpty")}</p>
          )}
        </Card>
      </section>
    </main>
  );
}
