import type { IconName } from "@/components/vida/icons";
import type { Tone } from "@/components/vida/tones";
import type { Frequency, RecurringKind } from "@/types/db";

// Recurring payments (Finance → Payments): bills, subscriptions, instalments and income.
// Every one is marked by hand for now ("Mark as paid"); `auto_post` waits for the cron job.

/** Columns the list and the page use. */
export const RECURRING_SELECT =
  "id, kind, name, amount, frequency, interval_count, next_due_on, ends_on, remind_days_before, paused_at, account_id, category_id, accounts(name)";

/** Order in the form's type switch. */
export const RECURRING_FORM_KINDS = ["bill", "subscription", "installment", "income"] as const satisfies readonly RecurringKind[];

/** How often an item can repeat in the form (daily makes no sense for a payment). */
export const RECURRING_FREQUENCIES = ["weekly", "monthly", "quarterly", "yearly"] as const satisfies readonly Frequency[];

/** Icon and tone of each kind in lists. */
export const KIND_LOOK: Record<RecurringKind, { icon: IconName; tone: Tone }> = {
  bill: { icon: "doc", tone: "blue" },
  subscription: { icon: "repeat", tone: "info" },
  installment: { icon: "coin", tone: "amber" },
  income: { icon: "coin", tone: "ok" },
};

type Schedule = { frequency: Frequency; interval_count: number; next_due_on: string; ends_on: string | null; paused_at: string | null };

/** Past its end date: nothing more to pay. */
export const isEnded = (r: Schedule) => !!r.ends_on && r.next_due_on > r.ends_on;

/** Shows in Payments/Income and can be paid (not paused, not ended). */
export const isActive = (r: Schedule) => !r.paused_at && !isEnded(r);

const MONTHS: Partial<Record<Frequency, number>> = { monthly: 1, quarterly: 3, yearly: 12 };

/**
 * The next due date, like the database's add_period: a short month keeps its last day
 * (31 Jan + 1 month = 28 Feb). Dates are "YYYY-MM-DD".
 */
export function addPeriod(date: string, frequency: Frequency, n = 1) {
  const [y, m, d] = date.split("-").map(Number);
  const months = MONTHS[frequency];
  if (!months) {
    const days = (frequency === "weekly" ? 7 : 1) * n;
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
  }
  const first = new Date(Date.UTC(y, m - 1 + months * n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return first.toISOString().slice(0, 10);
}

const PER_MONTH: Record<Frequency, number> = { daily: 365 / 12, weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 };

/** What an item costs (or brings in) per month on average: 120 € a year = 10 € a month. */
export const monthlyAmount = (r: { amount: number | string; frequency: Frequency; interval_count: number }) =>
  (Number(r.amount) * PER_MONTH[r.frequency]) / r.interval_count;
