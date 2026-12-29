import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { icons } from "@/components/vida/icons";
import { ListRow } from "@/components/vida/list-row";
import type { Locale } from "@/i18n/locales";
import { addDays, money, todayIn } from "@/lib/format";
import { loadGoals } from "@/lib/goals";
import { getHouseholdContext } from "@/lib/household";
import { REMINDER_WINDOW_DAYS } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { REMINDER_ROW_SELECT, ReminderRow } from "./reminder-row";

export const dynamic = "force-dynamic";

// Life: open reminders due in the next 60 days (overdue ones too), Goals, then the household's cars.
// Other kinds of things (home, pets…) come in later parts; their reminders already show here.
export default async function Life() {
  const [t, tg, locale, supabase] = await Promise.all([getTranslations("Life"), getTranslations("Goals"), getLocale(), createClient()]);
  const { timezone } = await getHouseholdContext(supabase);
  const today = todayIn(timezone);
  const [reminders, cars, goals] = await Promise.all([
    supabase
      .from("reminders")
      .select(REMINDER_ROW_SELECT)
      .is("completed_at", null)
      .lte("due_on", addDays(today, REMINDER_WINDOW_DAYS))
      .order("due_on"),
    supabase.from("entities").select("id, name, subtitle").eq("kind", "vehicle").is("archived_at", null).order("created_at"),
    loadGoals(supabase),
  ]);
  if (reminders.error || cars.error) throw new Error("Could not load the Life tab.");
  const Car = icons.car;
  const Plus = icons.plus;
  const Forward = icons.forward;

  return (
    <main className="space-y-4">
      <h1 className="type-title">{t("title")}</h1>

      <section aria-labelledby="upcoming" className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <h2 id="upcoming" className="type-headline">
            {t("upcoming")}
          </h2>
          <Link href="/life/reminders/new" className="type-label rounded-sm text-brand outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {t("newReminder")}
          </Link>
        </div>
        <Card variant="list">
          {reminders.data.length ? (
            reminders.data.map((r) => <ReminderRow key={r.id} r={r} today={today} />)
          ) : (
            <p className="type-body px-2 py-1.5 text-muted-foreground">{t("upcomingEmpty")}</p>
          )}
        </Card>
      </section>

      <Card variant="list">
        <ListRow
          href="/life/goals"
          icon="coin"
          tone="ok"
          title={tg("title")}
          subtitle={
            goals.length
              ? tg("hint", {
                  count: goals.length,
                  saved: money(goals.reduce((s, g) => s + g.saved, 0), locale as Locale),
                  target: money(goals.reduce((s, g) => s + g.target, 0), locale as Locale),
                })
              : tg("none")
          }
          end={<Forward aria-hidden className="size-5 text-muted-foreground" />}
        />
      </Card>

      <section aria-labelledby="cars" className="space-y-2">
        <h2 id="cars" className="type-headline">
          {t("cars")}
        </h2>
        {cars.data.length === 0 && <p className="type-body text-muted-foreground">{t("noCars")}</p>}
        <div className="grid grid-cols-2 gap-2">
          {cars.data.map((c) => (
            <Link
              key={c.id}
              href={`/life/cars/${c.id}`}
              className="rounded-2xl bg-card p-3 outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-[0.98]"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-blue-tint text-blue-ink">
                <Car aria-hidden className="size-5" />
              </span>
              <div className="type-headline mt-2 truncate">{c.name}</div>
              {c.subtitle && <div className="type-caption truncate text-muted-foreground">{c.subtitle}</div>}
            </Link>
          ))}
          <Link
            href="/life/cars/new"
            className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-border text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus aria-hidden className="size-5" />
            <span className="type-caption">{t("addCar")}</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
