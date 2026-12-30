import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/vida/page-header";
import { LinkIcon } from "@/components/vida/pending";
import type { Locale } from "@/i18n/locales";
import { UUID } from "@/lib/form";
import { dayMonth, todayIn } from "@/lib/format";
import { formatQuantity, loadPersonalGoals } from "@/lib/goals";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { TargetSummary } from "../../target-summary";
import { LogForm } from "./log-form";

export const dynamic = "force-dynamic";

// A personal goal: progress and what's left, a form to log more, and everything logged
// (newest first). The pencil edits or archives it.
export default async function PersonalGoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [t, locale, supabase] = await Promise.all([getTranslations("Goals"), getLocale(), createClient()]);
  // RLS: someone else's goal simply isn't returned.
  const [{ timezone }, goals, logs] = await Promise.all([
    getHouseholdContext(supabase),
    loadPersonalGoals(supabase, id),
    supabase
      .from("personal_goal_logs")
      .select("id, amount, logged_on")
      .eq("goal_id", id)
      .order("logged_on", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);
  if (logs.error) throw new Error("Could not load the goal.");
  const goal = goals[0];
  if (!goal) notFound();

  return (
    <main className="space-y-4">
      <PageHeader
        backHref="/life/goals"
        title={goal.title}
        end={
          <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={t("edit")}>
            <Link href={`/life/goals/personal/${id}/edit`}>
              <LinkIcon icon="edit" />
            </Link>
          </Button>
        }
      />

      <Card>
        <TargetSummary goal={goal} today={todayIn(timezone)} showName={false} />
      </Card>

      <LogForm goalId={goal.id} unit={goal.unit} />

      <section aria-labelledby="logs" className="space-y-2">
        <h2 id="logs" className="type-headline">
          {t("targets.logs")}
        </h2>
        <Card variant="list">
          {logs.data.length ? (
            logs.data.map((l) => {
              const amount = Number(l.amount);
              return (
                <div key={l.id} className="flex min-h-tap-target items-center justify-between gap-3 px-2 py-1.5">
                  <span className="type-body">{dayMonth(l.logged_on, locale as Locale)}</span>
                  <span className={cn("type-headline tabular-nums", amount > 0 ? "text-brand" : "text-foreground")}>
                    {amount > 0 ? "+" : "−"}
                    {formatQuantity(Math.abs(amount), locale as Locale)} {goal.unit}
                  </span>
                </div>
              );
            })
          ) : (
            <p className="type-body px-2 py-1.5 text-muted-foreground">{t("targets.logsEmpty")}</p>
          )}
        </Card>
      </section>
    </main>
  );
}
