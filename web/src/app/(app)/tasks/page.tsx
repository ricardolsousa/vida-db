import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ListRow } from "@/components/vida/list-row";
import { icons } from "@/components/vida/icons";
import { PageHeader } from "@/components/vida/page-header";
import { LinkIcon } from "@/components/vida/pending";
import { addDays, shortDate, startOfDayIso, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { LISTS_ENABLED, loadTaskLists } from "@/lib/task-lists";
import { cn } from "@/lib/utils";
import { FilterPanel } from "./filter-panel";
import { parseFilters, viewHref, VIEWS, type TaskSearchParams } from "./filters";
import { TaskCheck } from "./task-check";

export const dynamic = "force-dynamic";

// Chip colour per priority (Badge tones); overdue uses the solid "destructive" chip.
const PRIORITY_TONE = { high: "warn", medium: "amber", low: "blue" } as const;

// Views set the date window: Today = due today or earlier (done = done today), Week = due within
// 6 days (overdue counts as today), All = no window. A chosen day replaces the window.
// Filters (status, priorities, day, list) and the sort come from the URL (see filters.ts).
export default async function Tasks({ searchParams }: { searchParams: Promise<TaskSearchParams> }) {
  const f = parseFilters(await searchParams);
  const { view } = f;
  const [t, locale, supabase] = await Promise.all([getTranslations("Tasks"), getLocale(), createClient()]);
  const [{ timezone }, lists] = await Promise.all([getHouseholdContext(supabase), loadTaskLists(supabase)]);
  const listName = new Map(lists.map((l) => [l.id, l.name]));
  const today = todayIn(timezone);
  const doneToday = `completed_at.gte.${startOfDayIso(today, timezone)}`;

  let query = supabase
    .from("tasks")
    .select("id, title, due_on, priority, completed_at, list_id, repeat_frequency")
    .is("parent_id", null);
  if (f.date) query = query.eq("due_on", f.date);
  else if (view === "today") query = query.lte("due_on", today);
  else if (view === "week") query = query.lte("due_on", addDays(today, 6));

  const todayWindow = view === "today" && !f.date;
  if (f.status === "open") query = query.is("completed_at", null);
  if (f.status === "done") query = todayWindow ? query.or(doneToday) : query.not("completed_at", "is", null);
  if (f.status === "any" && todayWindow) query = query.or(`completed_at.is.null,${doneToday}`);
  if (f.priorities.length) query = query.in("priority", f.priorities);
  if (f.list === "inbox") query = query.is("list_id", null);
  else if (f.list) query = query.eq("list_id", f.list);

  if (f.byPriority) query = query.order("priority", { ascending: false }); // enum order: low < medium < high
  query = query.order("due_on", { ascending: true, nullsFirst: false }).order("created_at", { ascending: true });
  const { data, error } = await query;
  if (error) throw new Error("Could not load tasks.");
  // Only the inbox and task lists: shopping items live on /tasks/shopping.
  const tasks = data.filter((task) => !task.list_id || listName.has(task.list_id));

  // Subtask progress ("2/5") for the tasks shown.
  const subs = tasks.length
    ? await supabase.from("tasks").select("parent_id, completed_at").in("parent_id", tasks.map((x) => x.id))
    : { data: [], error: null };
  if (subs.error) throw new Error("Could not load subtasks.");
  const progress = new Map<string, { done: number; total: number }>();
  for (const s of subs.data) {
    const p = progress.get(s.parent_id!) ?? { done: 0, total: 0 };
    progress.set(s.parent_id!, { done: p.done + Number(Boolean(s.completed_at)), total: p.total + 1 });
  }
  const Repeat = icons.repeat;

  // Days for the week view (overdue grouped with today), in date order; one unnamed group otherwise.
  const byDay = new Map<string, typeof tasks>();
  for (const task of tasks) {
    const day = view === "week" && !f.date ? (task.due_on && task.due_on > today ? task.due_on : today) : "";
    byDay.set(day, [...(byDay.get(day) ?? []), task]);
  }
  const groups = [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, rows]) => ({ label: day ? (day === today ? t("views.today") : shortDate(day, locale)) : undefined, rows }));

  const done = tasks.filter((task) => task.completed_at).length;
  const caption =
    f.active > 0
      ? t("count", { count: tasks.length })
      : view === "today" && tasks.length
        ? t("progress", { done, total: tasks.length })
        : t("openCount", { count: tasks.length - done });

  return (
    <main className="space-y-4">
      <PageHeader
        caption={caption}
        title={t("title")}
        end={
          <>
            <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={t("notes.open")}>
              <Link href="/tasks/notes">
                <LinkIcon icon="note" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={t("habits.open")}>
              <Link href="/tasks/habits">
                <LinkIcon icon="flame" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={t("shopping.open")}>
              <Link href="/tasks/shopping">
                <LinkIcon icon="cart" />
              </Link>
            </Button>
            {LISTS_ENABLED && (
              <Button asChild variant="ghost" size="icon" className="bg-card" aria-label={t("lists.title")}>
                <Link href="/tasks/lists">
                  <LinkIcon icon="list" />
                </Link>
              </Button>
            )}
            <FilterPanel f={f} lists={lists} />
          </>
        }
      />

      {/* Links, not client tabs: each view has its own URL, opens instantly and works with Back. */}
      <nav aria-label={t("viewsLabel")} className="flex rounded-lg bg-muted p-1">
        {VIEWS.map((v) => (
          <Link
            key={v}
            href={viewHref(v, f)}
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

      {tasks.length === 0 && (
        <p className="type-body text-muted-foreground">{f.active > 0 ? t("empty.filtered") : t(`empty.${view}`)}</p>
      )}

      {groups.map((group) => (
        <Card key={group.label ?? "all"} variant="list" role={group.label ? "group" : undefined} aria-label={group.label}>
          {group.label && <h2 className="type-caption px-2 pt-1.5 text-muted-foreground">{group.label}</h2>}
          {group.rows.map((task) => {
            const isDone = Boolean(task.completed_at);
            const overdue = !isDone && task.due_on !== null && task.due_on < today;
            const date = !task.due_on ? t("noDate") : task.due_on === today ? t("views.today") : shortDate(task.due_on, locale);
            // The date is left out where the view already says it (Today's tasks, a day in Week).
            const showDate = !f.date && (view === "all" || (view === "today" && task.due_on !== today));
            const sub = progress.get(task.id);
            // Date and list as one line of text ("Today · Home"); the list is left out when filtering by it.
            const meta = [
              !overdue && showDate ? date : null,
              LISTS_ENABLED && task.list_id && f.list !== task.list_id ? listName.get(task.list_id) : null,
            ].filter(Boolean).join(" · ");
            const subtitle = (
              <span className={cn("mt-1 flex flex-wrap items-center gap-1.5", isDone && "opacity-60")}>
                {overdue && <Badge variant="destructive">{t("overdue", { date })}</Badge>}
                <Badge variant={PRIORITY_TONE[task.priority]}>{t(`priority.${task.priority}`)}</Badge>
                {sub && <Badge>{t("subtasks.progress", sub)}</Badge>}
                {task.repeat_frequency && (
                  <Badge aria-label={t(`repeat.${task.repeat_frequency}`)}>
                    <Repeat aria-hidden />
                    {t(`repeatShort.${task.repeat_frequency}`)}
                  </Badge>
                )}
                {meta && <span>{meta}</span>}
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
