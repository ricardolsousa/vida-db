import { intlLocale, type Locale } from "@/i18n/locales";
import { addDays } from "@/lib/format";

// ISO weekdays as stored in habits.days_of_week: 1 = Monday … 7 = Sunday.
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export const HABIT_NAME_MAX = 60;
export const TARGET_MAX = 20;

/** ISO weekday (1 = Monday … 7 = Sunday) of a YYYY-MM-DD date. */
export const isoWeekday = (isoDate: string) => ((new Date(`${isoDate}T12:00:00Z`).getUTCDay() + 6) % 7) + 1;

type Schedule = { days_of_week: number[]; starts_on: string };

/** Whether the habit is due on that day (one of its weekdays, on or after it started). */
export const isScheduled = (h: Schedule, isoDate: string) => isoDate >= h.starts_on && h.days_of_week.includes(isoWeekday(isoDate));

/** The last 7 days, oldest first, ending today. */
export const lastWeek = (today: string) => [6, 5, 4, 3, 2, 1, 0].map((n) => addDays(today, -n));

// Weekday name of ISO weekday `d`, from a date (1 Jan 2024 was a Monday) so it follows the locale:
// "M" / "S" (narrow), "Mon" / "Seg" (short, three letters like shortDate), "Monday" (long).
export function weekdayName(d: number, locale: Locale, width: "narrow" | "short" | "long") {
  const name = new Intl.DateTimeFormat(intlLocale[locale], { weekday: width, timeZone: "UTC" })
    .format(new Date(Date.UTC(2024, 0, d, 12)))
    .replace(/\.$/, "");
  const word = width === "short" && locale === "pt-PT" ? name.slice(0, 3) : name;
  return word.charAt(0).toUpperCase() + word.slice(1);
}
