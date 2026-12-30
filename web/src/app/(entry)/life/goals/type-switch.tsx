import Link from "next/link";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

// Top of "new goal": choose savings (money) or a goal with a number and a unit.
export function GoalTypeSwitch({ current }: { current: "savings" | "target" }) {
  const t = useTranslations("Goals.targets");
  const options = [
    { key: "savings", href: "/life/goals/new", label: t("kindSavings") },
    { key: "target", href: "/life/goals/personal/new", label: t("kindTarget") },
  ] as const;
  return (
    <nav aria-label={t("kind")} className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
      {options.map((o) => (
        <Link
          key={o.key}
          href={o.href}
          replace
          aria-current={o.key === current ? "page" : undefined}
          className={cn(
            "type-label flex min-h-10 items-center justify-center rounded-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            o.key === current ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
          )}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}
