import { getLocale, getTranslations } from "next-intl/server";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HeroCard } from "@/components/vida/hero-card";
import { ListRow } from "@/components/vida/list-row";
import { LocaleSwitcher } from "@/components/vida/locale-switcher";
import { money } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function Today() {
  const [t, locale, supabase] = await Promise.all([getTranslations("Today"), getLocale(), createClient()]);
  const { data: { user } } = await supabase.auth.getUser();

  const [profile, activeAccounts, balances, budgets, alerts, tasks] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user!.id).single(),
    supabase.from("accounts").select("id").is("archived_at", null),
    supabase.from("v_account_balances").select("account_id, balance"),
    supabase.from("v_budget_progress").select("budget, spent"),
    supabase.from("v_today_alerts").select("source, source_id, title, days_left").order("days_left").limit(5),
    supabase.from("tasks").select("id, title").is("completed_at", null).lte("due_on", new Date().toISOString().slice(0, 10)).limit(5),
  ]);

  // Total of active accounts only, as on the Accounts screen (archived ones keep their history).
  const active = new Set((activeAccounts.data ?? []).map((a) => a.id));
  const total = (balances.data ?? []).filter((r) => r.account_id && active.has(r.account_id)).reduce((s, r) => s + Number(r.balance), 0);
  const budget = (budgets.data ?? []).reduce((s, r) => s + Number(r.budget), 0);
  const spent = (budgets.data ?? []).reduce((s, r) => s + Number(r.spent), 0);
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : undefined;
  const name = profile.data?.display_name?.split(" ")[0] || "";

  return (
    <main className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="type-caption truncate text-muted-foreground">{name ? t("greetingNamed", { name }) : t("greeting")}</p>
          <h1 className="type-title">{t("title")}</h1>
        </div>
        <div className="flex items-center gap-1">
          <LocaleSwitcher />
          <form action={signOut}>
            <Button variant="ghost" size="sm">{t("signOut")}</Button>
          </form>
        </div>
      </header>

      <HeroCard
        label={t("totalBalance")}
        value={money(total, locale)}
        progress={pct}
        progressLabel={t("budgetSpent")}
        start={pct !== undefined ? t("spent", { amount: money(spent, locale) }) : undefined}
        end={pct !== undefined ? t("budget", { amount: money(budget, locale) }) : undefined}
      />

      <section className="space-y-2">
        <h2 className="type-headline">{t("needsAttention")}</h2>
        {alerts.data?.length ? (
          <Card>
            {alerts.data.map((a) => {
              const days = a.days_left ?? 0;
              return (
                <ListRow
                  key={`${a.source}-${a.source_id}`}
                  title={a.title}
                  end={
                    <Badge variant={days < 0 ? "warn" : "amber"}>
                      {days < 0 ? t("overdue", { days: -days }) : t("dueIn", { days })}
                    </Badge>
                  }
                />
              );
            })}
          </Card>
        ) : (
          <Card><p className="type-body text-muted-foreground">{t("allCaughtUp")}</p></Card>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="type-headline">{t("todaysTasks")}</h2>
        {tasks.data?.length ? (
          <Card>
            {tasks.data.map((task) => (
              <ListRow key={task.id} title={task.title} />
            ))}
          </Card>
        ) : (
          <Card><p className="type-body text-muted-foreground">{t("noTasks")}</p></Card>
        )}
      </section>
    </main>
  );
}
