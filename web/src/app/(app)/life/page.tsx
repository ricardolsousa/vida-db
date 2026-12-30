import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { icons } from "@/components/vida/icons";
import { ListRow } from "@/components/vida/list-row";
import { addDays, todayIn } from "@/lib/format";
import { isReached, isTargetReached, loadGoals, loadPersonalGoals } from "@/lib/goals";
import { getHouseholdContext } from "@/lib/household";
import { PETS_ENABLED, REMINDER_WINDOW_DAYS, THING_KINDS, type ThingKind } from "@/lib/life";
import { createClient } from "@/lib/supabase/server";
import { REMINDER_ROW_SELECT, ReminderRow } from "./reminder-row";
import { ThingTile } from "./thing-tile";

export const dynamic = "force-dynamic";

// Life: open reminders due in the next 60 days (overdue ones too), Goals, then the sections
// (cars, animals; more later), each with its own page.
export default async function Life() {
  const [t, tg, tc, supabase] = await Promise.all([
    getTranslations("Life"),
    getTranslations("Goals"),
    getTranslations("Common"),
    createClient(),
  ]);
  const { timezone } = await getHouseholdContext(supabase);
  const today = todayIn(timezone);
  const [reminders, things, savings, targets] = await Promise.all([
    supabase
      .from("reminders")
      .select(REMINDER_ROW_SELECT)
      .is("completed_at", null)
      .lte("due_on", addDays(today, REMINDER_WINDOW_DAYS))
      .order("due_on"),
    supabase.from("entities").select("kind").in("kind", ["vehicle", "pet"]).is("archived_at", null),
    loadGoals(supabase),
    loadPersonalGoals(supabase),
  ]);
  if (reminders.error || things.error) throw new Error("Could not load the Life tab.");
  const Forward = icons.forward;
  const count = (kind: ThingKind) => things.data.filter((e) => e.kind === kind).length;
  const openGoals = savings.filter((g) => !isReached(g)).length + targets.filter((g) => !isTargetReached(g)).length;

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
          subtitle={openGoals ? tg("hint", { count: openGoals }) : tg("none")}
          end={<Forward aria-hidden className="size-5 text-muted-foreground" />}
        />
      </Card>

      <nav aria-label={t("sections.label")} className="grid grid-cols-2 gap-2">
        <ThingTile
          href="/life/cars"
          icon={THING_KINDS.vehicle.icon}
          tone={THING_KINDS.vehicle.tone}
          title={t("sections.cars")}
          subtitle={t("sections.carsCount", { count: count("vehicle") })}
        />
        <ThingTile
          href="/life/pets"
          icon={THING_KINDS.pet.icon}
          tone={THING_KINDS.pet.tone}
          title={t("sections.pets")}
          subtitle={PETS_ENABLED ? t("sections.petsCount", { count: count("pet") }) : tc("comingSoon")}
        />
      </nav>
    </main>
  );
}
