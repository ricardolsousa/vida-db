import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DueBadge } from "@/components/vida/due-badge";
import { HeroCard } from "@/components/vida/hero-card";
import { ListRow } from "@/components/vida/list-row";
import { LinkIcon } from "@/components/vida/pending";
import { PRIORITY_TONE } from "@/components/vida/tones";
import type { Locale } from "@/i18n/locales";
import { activeTotal, loadAccountsWithBalances } from "@/lib/accounts";
import { loadAttention, type AttentionItem } from "@/lib/attention";
import { formatQuantity } from "@/lib/goals";
import { addDays, money, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { TaskCheck } from "./tasks/task-check";

export const dynamic = "force-dynamic";

export default async function Today() {
  const [t, tt, tg, nav, locale, supabase] = await Promise.all([
    getTranslations("Today"),
    getTranslations("Tasks"),
    getTranslations("Goals"),
    getTranslations("Nav"),
    getLocale(),
    createClient(),
  ]);
  const context = await getHouseholdContext(supabase);
  const today = todayIn(context.timezone);
  const [accounts, budgets, attention, tasks] = await Promise.all([
    loadAccountsWithBalances(supabase),
    supabase.from("v_budget_progress").select("budget, spent"),
    loadAttention(supabase, today),
    // Due today and still open (overdue ones are under "Needs attention").
    supabase.from("tasks").select("id, title, priority").is("completed_at", null).is("parent_id", null).eq("due_on", today).order("created_at"),
  ]);
  if (tasks.error) throw new Error("Could not load today's tasks.");

  const total = activeTotal(accounts);
  const budget = (budgets.data ?? []).reduce((s, r) => s + Number(r.budget), 0);
  const spent = (budgets.data ?? []).reduce((s, r) => s + Number(r.spent), 0);
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : undefined;
  const name = context.displayName?.split(" ")[0] || "";
  const eur = (n: number) => money(n, locale as Locale);

  const due = (days: number) => <DueBadge days={days} date={addDays(today, days)} />;

  const row = (item: AttentionItem) => {
    const key = `${item.kind}-${item.id}`;
    switch (item.kind) {
      case "task":
        return <ListRow key={key} href={`/tasks/${item.id}`} icon="check" tone="warn" title={item.title} subtitle={t("task")} end={due(item.days)} />;
      case "payment":
        return (
          <ListRow
            key={key}
            href={`/finance/recurring/${item.id}`}
            icon="coin"
            tone="amber"
            title={item.title}
            subtitle={`${eur(item.amount)} · ${t("payment")}`}
            end={due(item.days)}
          />
        );
      case "reminder":
      case "document":
        return (
          <ListRow
            key={key}
            href={item.kind === "reminder" ? `/life/reminders/${item.id}` : undefined}
            className={item.kind === "reminder" ? undefined : "px-2 py-1.5"}
            icon={item.kind === "document" ? "doc" : "bolt"}
            tone="blue"
            title={item.title}
            subtitle={t(item.kind)}
            end={due(item.days)}
          />
        );
      case "goal":
        return (
          <ListRow
            key={key}
            href={`/life/goals/personal/${item.id}`}
            icon="flame"
            tone="ok"
            title={item.title}
            subtitle={tg("targets.progress", {
              done: formatQuantity(item.done, locale as Locale),
              target: formatQuantity(item.target, locale as Locale),
              unit: item.unit,
            })}
            end={due(item.days)}
          />
        );
      case "budget":
        return (
          <ListRow
            key={key}
            href="/finance/budgets"
            icon="coin"
            tone={item.pct >= 100 ? "warn" : "amber"}
            title={item.title}
            subtitle={t("budgetOf", { spent: eur(item.spent), budget: eur(item.budget) })}
            end={<Badge variant={item.pct >= 100 ? "warn" : "amber"}>{item.pct}%</Badge>}
          />
        );
      case "habits":
        return (
          <ListRow
            key={key}
            href="/tasks/habits"
            icon="flame"
            tone="info"
            title={t("habitsLeft", { count: item.names.length })}
            subtitle={item.names.join(", ")}
          />
        );
    }
  };

  return (
    <main className="space-y-4">
      <header className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="type-caption truncate text-muted-foreground">{name ? t("greetingNamed", { name }) : t("greeting")}</p>
          <h1 className="type-title">{t("title")}</h1>
        </div>
        {/* The account (email, language, sign out) lives here since Search took its tab. */}
        <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={nav("account")}>
          <Link href="/account">
            <LinkIcon icon="person" />
          </Link>
        </Button>
      </header>

      <HeroCard
        label={t("totalBalance")}
        value={eur(total)}
        progress={pct}
        progressLabel={t("budgetSpent")}
        start={pct !== undefined ? t("spent", { amount: eur(spent) }) : undefined}
        end={pct !== undefined ? t("budget", { amount: eur(budget) }) : undefined}
      />

      <section aria-labelledby="attention-title" className="space-y-2">
        <h2 id="attention-title" className="type-headline">
          {t("needsAttention")}
        </h2>
        <Card variant="list">
          {attention.length ? attention.map(row) : <p className="type-body px-2 py-1.5 text-muted-foreground">{t("allCaughtUp")}</p>}
        </Card>
      </section>

      <section aria-labelledby="today-tasks-title" className="space-y-2">
        <h2 id="today-tasks-title" className="type-headline">
          {t("todaysTasks")}
        </h2>
        <Card variant="list">
          {tasks.data.length ? (
            tasks.data.map((task) => (
              <div key={task.id} className="flex items-center">
                <TaskCheck id={task.id} title={task.title} done={false} />
                <ListRow
                  href={`/tasks/${task.id}`}
                  className="min-w-0 flex-1"
                  title={task.title}
                  end={<Badge variant={PRIORITY_TONE[task.priority]}>{tt(`priority.${task.priority}`)}</Badge>}
                />
              </div>
            ))
          ) : (
            <p className="type-body px-2 py-1.5 text-muted-foreground">{t("noTasks")}</p>
          )}
        </Card>
      </section>
    </main>
  );
}
