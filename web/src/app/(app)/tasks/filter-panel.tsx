import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { icons } from "@/components/vida/icons";
import { LISTS_ENABLED, type TaskListOption } from "@/lib/task-lists";
import { PRIORITIES } from "@/types/db";
import { STATUSES, type Filters } from "./filters";

// Chip look for a radio/checkbox label (same as the filter chips in Transactions).
const chip =
  "type-label inline-flex min-h-9 cursor-pointer items-center rounded-pill bg-muted px-3.5 text-foreground transition-colors has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring";

// Filter button for the page header: a plain <details> whose panel opens over the list, with a
// GET form inside (no client code; the URL holds the state). The count shows how many are active.
export async function FilterPanel({ f, lists }: { f: Filters; lists: TaskListOption[] }) {
  const t = await getTranslations("Tasks");
  const Filter = icons.filter;
  const label = f.active ? t("filters.titleActive", { count: f.active }) : t("filters.title");
  return (
    <details className="group relative">
      <summary
        aria-label={label}
        className="relative flex size-11 cursor-pointer list-none items-center justify-center rounded-lg bg-card outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-95 group-open:bg-primary group-open:text-primary-foreground [&::-webkit-details-marker]:hidden"
      >
        <Filter aria-hidden className="size-5" />
        {f.active > 0 && (
          <span aria-hidden className="type-label absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-coral text-on-coral">
            {f.active}
          </span>
        )}
      </summary>

      <form
        action="/tasks"
        className="absolute right-0 top-full z-20 mt-2 w-[min(calc(100vw-2.5rem),24rem)] space-y-4 rounded-2xl bg-card p-4 shadow-lg ring-1 ring-border"
      >
        <p className="type-headline">{label}</p>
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

        {LISTS_ENABLED && (
          <label className="flex min-h-tap-target items-center justify-between gap-3">
            <span className="type-caption text-muted-foreground">{t("filters.list")}</span>
            <select
              name="list"
              defaultValue={f.list ?? ""}
              className="min-h-tap-target max-w-[12rem] truncate rounded-sm bg-transparent text-right font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">{t("filters.anyList")}</option>
              <option value="inbox">{t("inbox")}</option>
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
        )}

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
