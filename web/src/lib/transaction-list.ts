// Filters of the transaction list (`?type=` and `?month=`), carried to the detail screen and back.
export type ListFilters = { type?: string; month?: string };

// Keeps only valid values, so they can be echoed in links, forms and redirects safely.
export function cleanListFilters(f: ListFilters): { type?: "expenses" | "income"; month?: string } {
  return {
    type: f.type === "expenses" || f.type === "income" ? f.type : undefined,
    month: f.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(f.month) ? f.month : undefined,
  };
}

// "?type=expenses&month=2026-11" (or "" when there is nothing to keep).
export function listQuery(f: ListFilters) {
  const { type, month } = cleanListFilters(f);
  const p = new URLSearchParams();
  if (type) p.set("type", type);
  if (month) p.set("month", month);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const transactionListHref = (f: ListFilters = {}) => `/finance/transactions${listQuery(f)}`;
