import { isTargetReached, loadPersonalGoals } from "@/lib/goals";
import { isScheduled } from "@/lib/habits";
import type { SupabaseServerClient } from "@/types/supabase";

// What the Today screen's "Needs attention" block shows, most urgent first:
// overdue tasks, payments, reminders/documents and personal goals due soon (by date), budgets past their
// warning, then one line for the habits still to do today. Dates are the household's
// (`today`), not the database server's.
export type AttentionItem =
  | { kind: "task"; id: string; title: string; days: number }
  | { kind: "payment"; id: string; title: string; days: number; amount: number }
  | { kind: "reminder" | "document"; id: string; title: string; days: number }
  | { kind: "goal"; id: string; title: string; days: number; done: number; target: number; unit: string }
  | { kind: "budget"; id: string; title: string; pct: number; spent: number; budget: number }
  | { kind: "habits"; id: string; names: string[] };

/** A personal goal with a date shows up this many days before it. */
const GOAL_WARN_DAYS = 30;

/** Whole days from `today` to `isoDate` (negative when it has passed). */
export const daysFrom = (today: string, isoDate: string) =>
  Math.round((Date.parse(`${isoDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);

export async function loadAttention(supabase: SupabaseServerClient, today: string): Promise<AttentionItem[]> {
  const [tasks, payments, alerts, budgets, habits, logs, goals] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, due_on")
      .is("completed_at", null)
      .is("parent_id", null)
      .lt("due_on", today)
      .order("due_on"),
    // Few rows: the "remind N days before" check needs two columns, so it is done here.
    supabase.from("recurring_items").select("id, name, amount, next_due_on, ends_on, remind_days_before").neq("kind", "income").is("paused_at", null),
    // Life tab sources (reminders, expiring documents) come from the view, which already
    // applies each one's warning days.
    supabase.from("v_today_alerts").select("source, source_id, title, due_on").in("source", ["reminder", "document"]),
    supabase.from("v_budget_progress").select("budget_id, category_name, budget, spent, pct, warn_at_pct"),
    supabase.from("habits").select("id, name, target_per_day, days_of_week, starts_on").is("archived_at", null).order("created_at"),
    supabase.from("habit_logs").select("habit_id, times").eq("log_date", today),
    loadPersonalGoals(supabase),
  ]);
  for (const r of [tasks, payments, alerts, budgets, habits, logs]) if (r.error) throw new Error("Could not load what needs attention.");

  const dated: Extract<AttentionItem, { days: number }>[] = [
    ...tasks.data!.map((t) => ({ kind: "task" as const, id: t.id, title: t.title, days: daysFrom(today, t.due_on!) })),
    ...payments
      .data!.filter((p) => (!p.ends_on || p.next_due_on <= p.ends_on) && daysFrom(today, p.next_due_on) <= p.remind_days_before)
      .map((p) => ({ kind: "payment" as const, id: p.id, title: p.name, days: daysFrom(today, p.next_due_on), amount: Number(p.amount) })),
    ...alerts.data!.map((a) => ({
      kind: a.source as "reminder" | "document",
      id: a.source_id!,
      title: a.title!,
      days: daysFrom(today, a.due_on!),
    })),
    // Personal goals with a date in the next GOAL_WARN_DAYS (or already passed) that aren't reached.
    ...goals
      .filter((g) => g.targetDate && !isTargetReached(g) && daysFrom(today, g.targetDate) <= GOAL_WARN_DAYS)
      .map((g) => ({ kind: "goal" as const, id: g.id, title: g.title, days: daysFrom(today, g.targetDate!), done: g.done, target: g.target, unit: g.unit })),
  ].sort((a, b) => a.days - b.days);

  const overBudget = budgets
    .data!.filter((b) => Number(b.pct) >= Number(b.warn_at_pct))
    .sort((a, b) => Number(b.pct) - Number(a.pct))
    .map((b) => ({
      kind: "budget" as const,
      id: b.budget_id!,
      title: b.category_name!,
      pct: Math.round(Number(b.pct)),
      spent: Number(b.spent),
      budget: Number(b.budget),
    }));

  const done = new Map(logs.data!.map((l) => [l.habit_id, l.times]));
  const habitsLeft = habits.data!.filter((h) => isScheduled(h, today) && (done.get(h.id) ?? 0) < h.target_per_day).map((h) => h.name);

  return [...dated, ...overBudget, ...(habitsLeft.length ? [{ kind: "habits" as const, id: "habits", names: habitsLeft }] : [])];
}
