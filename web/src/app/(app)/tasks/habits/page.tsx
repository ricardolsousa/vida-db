import { getLocale, getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { ListRow } from "@/components/vida/list-row";
import { PageHeader } from "@/components/vida/page-header";
import { shortDate, todayIn } from "@/lib/format";
import { isoWeekday, isScheduled, lastWeek, weekdayName } from "@/lib/habits";
import { getHouseholdContext } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";
import { HabitCard } from "./habit-card";

export const dynamic = "force-dynamic";

// The signed-in user's habits (personal, not shared): those due today as cards (mark, streak,
// last 7 days), the others under "Not today". New ones come from the floating + button.
export default async function Habits() {
  const [t, locale, supabase] = await Promise.all([getTranslations("Tasks.habits"), getLocale(), createClient()]);
  const { timezone } = await getHouseholdContext(supabase);
  const today = todayIn(timezone);
  const week = lastWeek(today);

  const [habits, logs] = await Promise.all([
    supabase.from("habits").select("id, name, target_per_day, days_of_week, starts_on").is("archived_at", null).order("created_at"),
    supabase.from("habit_logs").select("habit_id, log_date, times").gte("log_date", week[0]),
  ]);
  if (habits.error || logs.error) throw new Error("Could not load habits.");
  // Streaks in the household's time zone (the function's default date is the server's).
  const streaks = await Promise.all(habits.data.map((h) => supabase.rpc("habit_streak", { p_habit: h.id, p_as_of: today })));

  const timesOf = (habitId: string) =>
    Object.fromEntries(logs.data.filter((l) => l.habit_id === habitId).map((l) => [l.log_date, l.times]));
  const rows = habits.data.map((h, i) => ({ ...h, streak: streaks[i].data ?? 0, times: timesOf(h.id) }));
  const dueToday = rows.filter((h) => isScheduled(h, today));
  const notToday = rows.filter((h) => !isScheduled(h, today));
  const doneToday = dueToday.filter((h) => (h.times[today] ?? 0) >= h.target_per_day).length;
  const daysText = (d: number[]) => (d.length === 7 ? t("everyDay") : d.map((n) => weekdayName(n, locale, "short")).join(", "));

  return (
    <main className="space-y-4">
      <PageHeader
        backHref="/tasks"
        caption={dueToday.length ? t("todayCount", { done: doneToday, total: dueToday.length }) : undefined}
        title={t("title")}
      />

      {rows.length === 0 && <p className="type-body text-muted-foreground">{t("empty")}</p>}

      {dueToday.map((h) => (
        <HabitCard
          key={h.id}
          id={h.id}
          name={h.name}
          target={h.target_per_day}
          streak={h.streak}
          times={h.times}
          days={week.map((date) => ({
            date,
            initial: weekdayName(isoWeekday(date), locale, "narrow"),
            label: shortDate(date, locale),
            scheduled: isScheduled(h, date),
          }))}
        />
      ))}

      {notToday.length > 0 && (
        <Card variant="list" role="group" aria-label={t("notToday")}>
          <h2 className="type-caption px-2 pt-1.5 text-muted-foreground">{t("notToday")}</h2>
          {notToday.map((h) => (
            <ListRow
              key={h.id}
              href={`/tasks/habits/${h.id}`}
              title={h.name}
              subtitle={`${daysText(h.days_of_week)} · ${t("streak", { count: h.streak })}`}
            />
          ))}
        </Card>
      )}
    </main>
  );
}
