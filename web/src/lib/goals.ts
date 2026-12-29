import type { Locale } from "@/i18n/locales";
import { monthName } from "@/lib/format";
import type { SupabaseServerClient } from "@/types/supabase";

// Savings goals (savings_goals + goal_contributions). Progress = sum of contributions
// (withdrawals are negative); a goal is reached when that sum meets the target.

export const GOAL_NAME_MAX = 60;

export type Goal = {
  id: string;
  name: string;
  target: number;
  targetDate: string | null;
  monthly: number | null;
  accountId: string | null;
  saved: number;
};

/** The household's goals that aren't archived, with what's been saved, oldest first. */
export async function loadGoals(supabase: SupabaseServerClient, id?: string): Promise<Goal[]> {
  let goals = supabase
    .from("savings_goals")
    .select("id, name, target_amount, target_date, monthly_contribution, account_id")
    .is("archived_at", null)
    .order("created_at");
  let progress = supabase.from("v_goal_progress").select("goal_id, saved");
  if (id) {
    goals = goals.eq("id", id);
    progress = progress.eq("goal_id", id);
  }
  const [g, p] = await Promise.all([goals, progress]);
  if (g.error || p.error) throw new Error("Could not load goals.");
  const saved = new Map(p.data.map((r) => [r.goal_id, Number(r.saved)]));
  return g.data.map((r) => ({
    id: r.id,
    name: r.name,
    target: Number(r.target_amount),
    targetDate: r.target_date,
    monthly: r.monthly_contribution === null ? null : Number(r.monthly_contribution),
    accountId: r.account_id,
    saved: saved.get(r.id) ?? 0,
  }));
}

export const isReached = (g: Goal) => g.saved >= g.target;
export const goalPct = (g: Goal) => Math.max(0, Math.min(100, Math.round((100 * g.saved) / g.target)));

/** "2027-08" plus n months. */
export function addMonths(ym: string, n: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Whole months from `fromYm` to `toYm` (0 when it's the same month). */
const monthsBetween = (fromYm: string, toYm: string) =>
  (Number(toYm.slice(0, 4)) - Number(fromYm.slice(0, 4))) * 12 + Number(toYm.slice(5, 7)) - Number(fromYm.slice(5, 7));

/** "August 2027" / "agosto de 2027" (lower case mid-sentence in Portuguese). */
export function monthYear(ym: string, locale: Locale) {
  const name = monthName(ym, locale);
  return locale === "pt-PT" ? `${name.toLowerCase()} de ${ym.slice(0, 4)}` : `${name} ${ym.slice(0, 4)}`;
}

/**
 * When the goal will be reached, from `today`:
 * - "reached";
 * - with a target date in the future: how much a month is needed ("needed"), counting this month;
 * - with a target date that has passed: "late";
 * - with only a monthly amount: the month it gets there at that pace ("pace");
 * - with neither: null.
 */
export type Projection =
  | { kind: "reached" }
  | { kind: "needed"; perMonth: number; month: string }
  | { kind: "late"; left: number }
  | { kind: "pace"; month: string; perMonth: number }
  | null;

export function projection(g: Goal, today: string): Projection {
  const left = Math.round((g.target - g.saved) * 100) / 100;
  if (left <= 0) return { kind: "reached" };
  const thisMonth = today.slice(0, 7);
  if (g.targetDate) {
    if (g.targetDate < today) return { kind: "late", left };
    const month = g.targetDate.slice(0, 7);
    const months = monthsBetween(thisMonth, month) + 1;
    return { kind: "needed", perMonth: Math.ceil((left / months) * 100) / 100, month };
  }
  if (g.monthly) return { kind: "pace", month: addMonths(thisMonth, Math.ceil(left / g.monthly)), perMonth: g.monthly };
  return null;
}

// ---------- personal goals (a number and a unit; personal, RLS on user_id) ----------

export const TARGET_TITLE_MAX = 80;
export const TARGET_UNIT_MAX = 20;

export type PersonalGoal = { id: string; title: string; target: number; unit: string; targetDate: string | null; done: number };

/** The signed-in person's goals that aren't archived, with what's been done, oldest first. */
export async function loadPersonalGoals(supabase: SupabaseServerClient, id?: string): Promise<PersonalGoal[]> {
  let goals = supabase
    .from("personal_goals")
    .select("id, title, target_value, unit, target_date")
    .is("archived_at", null)
    .order("created_at");
  let progress = supabase.from("v_personal_goal_progress").select("goal_id, done");
  if (id) {
    goals = goals.eq("id", id);
    progress = progress.eq("goal_id", id);
  }
  const [g, p] = await Promise.all([goals, progress]);
  if (g.error || p.error) throw new Error("Could not load goals.");
  const done = new Map(p.data.map((r) => [r.goal_id, Number(r.done)]));
  return g.data.map((r) => ({
    id: r.id,
    title: r.title,
    target: Number(r.target_value),
    unit: r.unit,
    targetDate: r.target_date,
    done: done.get(r.id) ?? 0,
  }));
}

export const isTargetReached = (g: PersonalGoal) => g.done >= g.target;
export const targetPct = (g: PersonalGoal) => Math.max(0, Math.min(100, Math.round((100 * g.done) / g.target)));

/** 12 → "12", 8.5 → "8,5" / "8.5": numbers in a goal's unit, up to 2 decimals. */
export const formatQuantity = (n: number, locale: Locale) =>
  new Intl.NumberFormat(locale === "pt-PT" ? "pt-PT" : "en-IE", { maximumFractionDigits: 2 }).format(n);

/** Like `projection` for savings, in the goal's unit: reached, needed per month (with a date), late, or just what's left. */
export type TargetProjection =
  | { kind: "reached" }
  | { kind: "needed"; perMonth: number; month: string }
  | { kind: "late"; left: number }
  | { kind: "left"; left: number };

export function targetProjection(g: PersonalGoal, today: string): TargetProjection {
  const left = Math.round((g.target - g.done) * 100) / 100;
  if (left <= 0) return { kind: "reached" };
  if (!g.targetDate) return { kind: "left", left };
  if (g.targetDate < today) return { kind: "late", left };
  const month = g.targetDate.slice(0, 7);
  const months = monthsBetween(today.slice(0, 7), month) + 1;
  return { kind: "needed", perMonth: Math.round((left / months) * 100) / 100, month };
}
