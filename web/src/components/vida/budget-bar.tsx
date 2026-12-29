import { Progress } from "@/components/ui/progress";
import { budgetTone } from "@/components/ui/progress-tone";

// One budget: category, "spent of budget" (or any caption), and the bar coloured by its warning %.
export function BudgetBar({ name, caption, pct, warnAt }: { name: string; caption: string; pct: number; warnAt: number }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="type-headline truncate">{name}</span>
        <span className="type-caption shrink-0 text-muted-foreground">{caption}</span>
      </div>
      <Progress value={Math.min(100, pct)} tone={budgetTone(pct, warnAt)} aria-label={name} />
    </div>
  );
}
