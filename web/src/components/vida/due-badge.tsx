import { getLocale, getTranslations } from "next-intl/server";

import { Badge } from "@/components/ui/badge";
import type { Locale } from "@/i18n/locales";
import { dayMonth } from "@/lib/format";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// When something is due, `days` from today: late (solid red, "2 days ago"), today or tomorrow
// (coral), within two weeks (amber, "In 5 days"), later (blue, the date: "12 Jan").
export async function DueBadge({ days, date }: { days: number; date: string }) {
  const [t, locale] = await Promise.all([getTranslations("Today"), getLocale()]);
  if (days < 0) return <Badge variant="destructive">{cap(t("late", { days: -days }))}</Badge>;
  if (days <= 1) return <Badge variant="warn">{cap(t("dueIn", { days }))}</Badge>;
  if (days <= 14) return <Badge variant="amber">{cap(t("dueIn", { days }))}</Badge>;
  return <Badge variant="blue">{dayMonth(date, locale as Locale)}</Badge>;
}
