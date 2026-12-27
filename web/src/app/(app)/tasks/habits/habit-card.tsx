"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useOptimistic, useState, useTransition } from "react";

import { setHabitTimes } from "@/app/(entry)/tasks/habits/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormError } from "@/components/vida/form-error";
import { HabitDay } from "@/components/vida/habit-day";
import { icons } from "@/components/vida/icons";
import { TARGET_MAX } from "@/lib/habits";
import { cn } from "@/lib/utils";

export type HabitDayInfo = { date: string; initial: string; label: string; scheduled: boolean };

// A habit due today: tap to mark it (or + / − for a daily goal), streak, and the last 7 days,
// where a tap marks or unmarks a past day. Changes show at once and save in the background;
// the page refresh that follows brings the new streak (or puts things back if the save failed).
export function HabitCard({
  id,
  name,
  target,
  streak,
  days,
  times: saved,
}: {
  id: string;
  name: string;
  target: number;
  streak: number;
  days: HabitDayInfo[]; // oldest first; the last one is today
  times: Record<string, number>;
}) {
  const t = useTranslations("Tasks.habits");
  const [times, setOptimistic] = useOptimistic(saved, (s, [day, n]: [string, number]) => ({ ...s, [day]: n }));
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();
  const today = days[days.length - 1].date;
  const count = times[today] ?? 0;
  const isDone = (day: string) => (times[day] ?? 0) >= target;
  const { tick: Tick, plus: Plus, flame: Flame } = icons;

  const set = (day: string, n: number) =>
    startTransition(async () => {
      setOptimistic([day, n]);
      const res = await setHabitTimes(id, day, n);
      setError(res.error);
    });

  return (
    <Card className="gap-3 px-4 py-3.5">
      <div className="flex items-center gap-3">
        <Link href={`/tasks/habits/${id}`} className="min-w-0 flex-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <div className="type-headline truncate">{name}</div>
          <div className="type-caption flex items-center gap-1 text-muted-foreground">
            <Flame aria-hidden className="size-3.5" />
            {t("streak", { count: streak })}
          </div>
        </Link>
        {target === 1 ? (
          <button
            type="button"
            aria-pressed={count > 0}
            aria-label={count > 0 ? t("markNotDone", { name }) : t("markDone", { name })}
            onClick={() => set(today, count > 0 ? 0 : 1)}
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-full border-2 outline-none transition-[transform,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-90",
              count > 0 ? "border-primary bg-primary text-primary-foreground" : "border-input",
            )}
          >
            {count > 0 && <Tick aria-hidden className="size-5" />}
          </button>
        ) : (
          <div className="flex shrink-0 items-center gap-1">
            {count > 0 && (
              <Button variant="ghost" size="icon" aria-label={t("decrease", { name })} onClick={() => set(today, count - 1)}>
                <span aria-hidden className="text-xl leading-none">−</span>
              </Button>
            )}
            <span className={cn("type-headline min-w-10 text-center tabular-nums", count >= target && "text-primary")}>
              <span className="sr-only">{t("progress", { done: count, target })}</span>
              <span aria-hidden>
                {count}/{target}
              </span>
            </span>
            <Button
              variant="secondary"
              size="icon"
              aria-label={t("increase", { name })}
              disabled={count >= TARGET_MAX}
              onClick={() => set(today, count + 1)}
            >
              <Plus aria-hidden />
            </Button>
          </div>
        )}
      </div>

      <div role="group" aria-label={t("lastDays", { name })} className="flex justify-between">
        {days.map((d) => (
          <HabitDay
            key={d.date}
            label={d.initial}
            done={isDone(d.date)}
            today={d.date === today}
            off={!d.scheduled}
            ariaLabel={t(!d.scheduled ? "dayOff" : isDone(d.date) ? "dayDone" : "dayNotDone", { date: d.label })}
            onClick={() => set(d.date, isDone(d.date) ? 0 : target)}
          />
        ))}
      </div>
      <FormError message={error} />
    </Card>
  );
}
