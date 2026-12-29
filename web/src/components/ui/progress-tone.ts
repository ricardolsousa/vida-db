// Plain module (no "use client") so server components can pick a tone too.
export type ProgressTone = "default" | "warn" | "danger";


// Budgets follow their own warning (warn_at_pct): brand below it, amber from it, coral from 100%.
export function budgetTone(pct: number, warnAt: number): ProgressTone {
  return pct >= 100 ? "danger" : pct >= warnAt ? "warn" : "default";
}
