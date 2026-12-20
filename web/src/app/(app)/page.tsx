import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HeroCard } from "@/components/vida/hero-card";
import { ListRow } from "@/components/vida/list-row";
import { daysLabel, money } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function Hoje() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [profile, balances, budgets, alerts, tasks] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user!.id).single(),
    supabase.from("v_account_balances").select("balance"),
    supabase.from("v_budget_progress").select("budget, spent"),
    supabase.from("v_today_alerts").select("source, source_id, title, days_left").order("days_left").limit(5),
    supabase.from("tasks").select("id, title").is("completed_at", null).lte("due_on", new Date().toISOString().slice(0, 10)).limit(5),
  ]);

  const total = (balances.data ?? []).reduce((s, r) => s + Number(r.balance), 0);
  const budget = (budgets.data ?? []).reduce((s, r) => s + Number(r.budget), 0);
  const spent = (budgets.data ?? []).reduce((s, r) => s + Number(r.spent), 0);
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : undefined;
  const name = profile.data?.display_name?.split(" ")[0] || "";

  return (
    <main className="space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <p className="type-caption text-muted-foreground">Olá{name ? `, ${name}` : ""}</p>
          <h1 className="type-title">Hoje</h1>
        </div>
        <form action={signOut}>
          <Button variant="ghost" size="sm">Sair</Button>
        </form>
      </header>

      <HeroCard
        label="Saldo total"
        value={money(total)}
        progress={pct}
        progressLabel="Orçamento do mês gasto"
        start={pct !== undefined ? `Gasto ${money(spent)}` : undefined}
        end={pct !== undefined ? `Orçamento ${money(budget)}` : undefined}
      />

      <section className="space-y-2">
        <h2 className="type-headline">Precisa de atenção</h2>
        {alerts.data?.length ? (
          <Card>
            {alerts.data.map((a) => (
              <ListRow
                key={`${a.source}-${a.source_id}`}
                title={a.title}
                end={
                  <Badge variant={(a.days_left ?? 0) < 0 ? "warn" : "amber"}>{daysLabel(a.days_left ?? 0)}</Badge>
                }
              />
            ))}
          </Card>
        ) : (
          <Card><p className="type-body text-muted-foreground">Tudo em dia.</p></Card>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="type-headline">Tarefas de hoje</h2>
        {tasks.data?.length ? (
          <Card>
            {tasks.data.map((t) => (
              <ListRow key={t.id} title={t.title} />
            ))}
          </Card>
        ) : (
          <Card><p className="type-body text-muted-foreground">Sem tarefas para hoje.</p></Card>
        )}
      </section>
    </main>
  );
}
