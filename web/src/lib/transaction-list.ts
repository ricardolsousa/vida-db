import { UUID } from "@/lib/form";

// Where a transaction was opened from, carried to the detail screen and back: the transaction
// list's filters (`?type=`, `?month=`), or a budget (`?budget=<id>`, its screen lists them too).
export type ListFilters = { type?: string; month?: string; budget?: string };

// Keeps only valid values, so they can be echoed in links, forms and redirects safely.
export function cleanListFilters(f: ListFilters): { type?: "expenses" | "income"; month?: string; budget?: string } {
  return {
    type: f.type === "expenses" || f.type === "income" ? f.type : undefined,
    month: f.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(f.month) ? f.month : undefined,
    budget: f.budget && UUID.test(f.budget) ? f.budget : undefined,
  };
}

// "?type=expenses&month=2026-11" (or "" when there is nothing to keep).
function listQuery(f: ListFilters) {
  const { type, month } = cleanListFilters(f);
  const p = new URLSearchParams();
  if (type) p.set("type", type);
  if (month) p.set("month", month);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function transactionListHref(f: ListFilters = {}) {
  const { budget } = cleanListFilters(f);
  return budget ? `/finance/budgets/${budget}` : `/finance/transactions${listQuery(f)}`;
}

/** Rows already sorted by date, grouped by day in the same order. */
export function groupByDay<T extends { occurred_on: string }>(rows: T[]) {
  const days: { date: string; rows: T[] }[] = [];
  for (const row of rows) {
    const last = days.at(-1);
    if (last?.date === row.occurred_on) last.rows.push(row);
    else days.push({ date: row.occurred_on, rows: [row] });
  }
  return days;
}
