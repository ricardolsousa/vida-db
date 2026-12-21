import { getLocale, getTranslations } from "next-intl/server";

import { intlLocale } from "@/i18n/locales";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

// Categorical slots in fixed order, validated for contrast and colour-vision deficiency on white
// (dataviz validator): coral, violet, amber-ink. Anything past the third category folds into "Other".
const SLOTS = ["bg-coral", "bg-violet", "bg-amber-ink"] as const;
const OTHER = "bg-outline";

type Row = { category_id: string | null; name: string | null; total: number };

// This month's spending: a thin segmented bar (no text) above a list that carries the names,
// amounts and shares. The list is the accessible version; the bar is decorative.
export async function SpendingBreakdown({ rows }: { rows: Row[] }) {
  const [t, tx, locale] = await Promise.all([getTranslations("Finance"), getTranslations("Transactions"), getLocale()]);
  const spent = rows.reduce((sum, r) => sum + Number(r.total), 0);

  if (spent <= 0) {
    return <p className="type-body text-muted-foreground">{t("noSpending")}</p>;
  }

  const top = rows.slice(0, SLOTS.length).map((r, i) => ({
    key: r.category_id ?? "none",
    name: r.name ?? tx("noCategory"),
    total: Number(r.total),
    color: SLOTS[i],
  }));
  const rest = rows.slice(SLOTS.length).reduce((sum, r) => sum + Number(r.total), 0);
  const parts = rest > 0 ? [...top, { key: "other", name: t("other"), total: rest, color: OTHER }] : top;
  const percent = new Intl.NumberFormat(intlLocale[locale], { style: "percent", maximumFractionDigits: 0 });

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <p className="type-caption text-muted-foreground">{t("spentThisMonth")}</p>
        <p className="type-number">{money(spent, locale)}</p>
      </div>

      {/* 2px surface gaps between segments; rounded only at the two ends. */}
      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-xs" aria-hidden>
        {parts.map((p) => (
          <div key={p.key} className={cn("h-full min-w-1", p.color)} style={{ flexGrow: p.total, flexBasis: 0 }} />
        ))}
      </div>

      <ul className="flex flex-col">
        {parts.map((p) => (
          <li key={p.key} className="flex min-h-tap-target items-center gap-3">
            <span className={cn("size-2.5 shrink-0 rounded-full", p.color)} aria-hidden />
            <span className="type-headline min-w-0 flex-1 truncate">{p.name}</span>
            <span className="type-caption w-10 shrink-0 text-right text-muted-foreground tabular-nums">{percent.format(p.total / spent)}</span>
            <span className="shrink-0 text-right text-[15px] font-bold tabular-nums">{money(p.total, locale)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
