import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { icons } from "@/components/vida/icons";
import { PRIORITIES } from "@/types/db";
import { STATUSES, type Filters } from "./filters";

// Chip look for a radio/checkbox label (same as the filter chips in Transactions).
const chip =
  "type-label inline-flex min-h-9 cursor-pointer items-center rounded-pill bg-muted px-3.5 text-foreground transition-colors has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring";

// Filters and sort as a plain GET form inside <details>: no client code, the URL holds the state.
// Open by default only when a filter is active, so it's clear why the list is shorter.
export async function FilterPanel({ f }: { f: Filters }) {
  const t = await getTranslations("Tasks");
  const Down = icons.down;
  return (
    <details className="group rounded-2xl bg-card" open={f.active > 0}>
      <summary className="type-headline flex min-h-tap-target cursor-pointer list-none items-center justify-between px-4 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {f.active ? t("filters.titleActive", { count: f.active }) : t("filters.title")}
        <Down aria-hidden className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>

      <form action="/tasks" className="space-y-4 px-4 pb-4">
        {f.view !== "today" && <input type="hidden" name="view" value={f.view} />}

        <fieldset className="space-y-2">
          <legend className="type-caption mb-2 text-muted-foreground">{t("filters.status")}</legend>
          <div className="flex flex-wrap gap-2">
            {STATUSES.map((s) => (
              <label key={s} className={chip}>
                <input type="radio" name="status" value={s} defaultChecked={f.status === s} className="sr-only" />
                {t(`filters.statuses.${s}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="type-caption mb-2 text-muted-foreground">{t("filters.priority")}</legend>
          <div className="flex flex-wrap gap-2">
            {[...PRIORITIES].reverse().map((p) => (
              <label key={p} className={chip}>
                <input type="checkbox" name="priority" value={p} defaultChecked={f.priorities.includes(p)} className="sr-only" />
                {t(`priority.${p}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex min-h-tap-target items-center justify-between gap-3">
          <span className="type-caption text-muted-foreground">{t("filters.date")}</span>
          <input
            type="date"
            name="date"
            defaultValue={f.date ?? ""}
            className="min-h-tap-target rounded-sm bg-transparent text-right font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>

        <label className="flex min-h-tap-target cursor-pointer items-center justify-between gap-3">
          <span className="type-caption text-muted-foreground">{t("filters.sortByPriority")}</span>
          <input type="checkbox" name="sort" value="priority" defaultChecked={f.byPriority} className="size-5 accent-primary" />
        </label>

        <div className="flex gap-2">
          <Button type="submit" className="flex-1">
            {t("filters.apply")}
          </Button>
          <Button asChild variant="ghost" className="flex-1">
            <Link href={f.view === "today" ? "/tasks" : `/tasks?view=${f.view}`}>{t("filters.clear")}</Link>
          </Button>
        </div>
      </form>
    </details>
  );
}
