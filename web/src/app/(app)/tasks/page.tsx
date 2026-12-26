import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ListRow } from "@/components/vida/list-row";
import { PageHeader } from "@/components/vida/page-header";
import { addDays, shortDate, startOfDayIso, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { TaskCheck } from "./task-check";

export const dynamic = "force-dynamic";

const VIEWS = ["today", "week", "all"] as const;
// Chip colour per priority (Badge tones); overdue uses the solid "destructive" chip.
const PRIORITY_TONE = { high: "warn", medium: "amber", low: "blue" } as const;
type View = (typeof VIEWS)[number];

// Today: open tasks due today or earlier, plus the ones done today (for "3 of 6").
// Week: open tasks due in the next 7 days, by day (overdue ones count as today).
// All: every open task, dated first.
export default async function Tasks({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const sp = await searchParams;
  const view: View = VIEWS.includes(sp.view as View) ? (sp.view as View) : "today";
  const [t, locale, supabase] = await Promise.all([getTranslations("Tasks"), getLocale(), createClient()]);
  const { timezone } = await getHouseholdContext(supabase);
  const today = todayIn(timezone);

  let query = supabase
    .from("tasks")
    .select("id, title, due_on, priority, completed_at")
    .is("parent_id", null)
    .order("due_on", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });
  if (view === "today") query = query.lte("due_on", today).or(`completed_at.is.null,completed_at.gte.${startOfDayIso(today, timezone)}`);
  if (view === "week") query = query.lte("due_on", addDays(today, 6)).is("completed_at", null);
  if (view === "all") query = query.is("completed_at", null);
  const { data: tasks, error } = await query;
  if (error) throw new Error("Could not load tasks.");

  // Days for the week view (overdue grouped with today); one unnamed group otherwise.
  const groups: { label?: string; rows: typeof tasks }[] = [];
  for (const task of tasks) {
    const day = view === "week" && task.due_on && task.due_on > today ? task.due_on : today;
    const label = view === "week" ? (day === today ? t("views.today") : shortDate(day, locale)) : undefined;
    if (groups.at(-1)?.label !== label || !groups.length) groups.push({ label, rows: [] });
    groups.at(-1)!.rows.push(task);
  }

  const done = tasks.filter((task) => task.completed_at).length;
  const caption =
    view === "today" && tasks.length ? t("progress", { done, total: tasks.length }) : t("openCount", { count: tasks.length - done });

  return (
    <main className="space-y-4">
      <PageHeader caption={caption} title={t("title")} />

      {/* Links, not client tabs: each view has its own URL, opens instantly and works with Back. */}
      <nav aria-label={t("viewsLabel")} className="flex rounded-lg bg-muted p-1">
        {VIEWS.map((v) => (
          <Link
            key={v}
            href={v === "today" ? "/tasks" : `/tasks?view=${v}`}
            aria-current={v === view ? "page" : undefined}
            className={cn(
              "flex h-9 flex-1 items-center justify-center rounded-sm text-[13px] font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              v === view ? "bg-card text-foreground" : "text-muted-foreground",
            )}
          >
            {t(`views.${v}`)}
          </Link>
        ))}
      </nav>

      {tasks.length === 0 && <p className="type-body text-muted-foreground">{t(`empty.${view}`)}</p>}

      {groups.map((group) => (
        <Card key={group.label ?? "all"} variant="list" role={group.label ? "group" : undefined} aria-label={group.label}>
          {group.label && <h2 className="type-caption px-2 pt-1.5 text-muted-foreground">{group.label}</h2>}
          {group.rows.map((task) => {
            const isDone = Boolean(task.completed_at);
            const overdue = !isDone && task.due_on !== null && task.due_on < today;
            const date = !task.due_on ? t("noDate") : task.due_on === today ? t("views.today") : shortDate(task.due_on, locale);
            // The date is left out where the view already says it (Today's tasks, a day in Week).
            const showDate = view === "all" || (view === "today" && task.due_on !== today);
            const subtitle = (
              <span className={cn("mt-1 flex flex-wrap items-center gap-1.5", isDone && "opacity-60")}>
                {overdue && <Badge variant="destructive">{t("overdue", { date })}</Badge>}
                <Badge variant={PRIORITY_TONE[task.priority]}>{t(`priority.${task.priority}`)}</Badge>
                {!overdue && showDate && <span>{date}</span>}
              </span>
            );
            return (
              <div key={task.id} className="flex items-center">
                <TaskCheck id={task.id} title={task.title} done={isDone} />
                <ListRow
                  href={`/tasks/${task.id}`}
                  className="min-w-0 flex-1"
                  title={<span className={cn(isDone && "text-muted-foreground line-through")}>{task.title}</span>}
                  subtitle={subtitle}
                />
              </div>
            );
          })}
        </Card>
      ))}
    </main>
  );
}
