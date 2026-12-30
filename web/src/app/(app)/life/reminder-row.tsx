import { getTranslations } from "next-intl/server";

import { setReminderDone } from "@/app/(entry)/life/actions";
import { DoneCheck } from "@/components/vida/done-check";
import { DueBadge } from "@/components/vida/due-badge";
import { ListRow } from "@/components/vida/list-row";
import { daysFrom } from "@/lib/attention";
import type { Frequency } from "@/types/db";

export const REMINDER_ROW_SELECT = "id, title, due_on, repeat_frequency, entities(name)";
export type ReminderListRow = { id: string; title: string; due_on: string; repeat_frequency: Frequency | null; entities: { name: string } | null };

// One open reminder: tick to mark it done, tap to edit it, chip with when it's due.
// `onThing` (on a car's or animal's page) hides the thing's name and keeps that page as the place
// to come back to after editing.
export async function ReminderRow({ r, today, onThing = false }: { r: ReminderListRow; today: string; onThing?: boolean }) {
  const [t, tt] = await Promise.all([getTranslations("Life"), getTranslations("Tasks")]);
  const subtitle = [onThing ? null : r.entities?.name, r.repeat_frequency ? tt(`repeat.${r.repeat_frequency}`) : null].filter(Boolean).join(" · ");
  return (
    <div className="flex items-center">
      <DoneCheck id={r.id} done={false} label={t("markDone", { title: r.title })} action={setReminderDone} />
      <ListRow
        href={`/life/reminders/${r.id}${onThing ? "?from=thing" : ""}`}
        className="min-w-0 flex-1"
        title={r.title}
        subtitle={subtitle || undefined}
        end={<DueBadge days={daysFrom(today, r.due_on)} date={r.due_on} />}
      />
    </div>
  );
}
