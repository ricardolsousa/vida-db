import { getLocale, getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { ListRow } from "@/components/vida/list-row";
import { PageHeader } from "@/components/vida/page-header";
import type { Locale } from "@/i18n/locales";
import { dayMonth, money, signedMoney, todayIn } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { formatQuantity } from "@/lib/goals";
import { entityLook, SEARCH_LOOK, SEARCH_MIN, SEARCH_SECTIONS, searchHref, sectionOf, splitMatch, type SearchSection } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { isRecurringKind } from "@/types/db";
import { SearchBox } from "./search-box";

export const dynamic = "force-dynamic";

const PER_KIND = 5;
const isAmount = (q: string) => /^[0-9]{1,9}([.,][0-9]{1,2})?\s*€?$/.test(q);

// The text that matched, on a light tint (the title truncates, so an underline would be cut off).
function Match({ text, q }: { text: string; q: string }) {
  const parts = splitMatch(text, q);
  if (parts.length === 1) return text;
  return (
    <>
      {parts[0]}
      <mark className="rounded-sm bg-primary/15 text-foreground">{parts[1]}</mark>
      {parts[2]}
    </>
  );
}

// Search tab: one field, results grouped by kind (at most 5 of each, by search_all), each opening
// its own screen. RLS decides what shows: the household's data, never someone else's private notes.
export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const [t, tk, locale, supabase] = await Promise.all([getTranslations("Search"), getTranslations("Recurring.kinds"), getLocale(), createClient()]);
  const l = locale as Locale;
  const ready = q.length >= SEARCH_MIN || isAmount(q);

  const [{ timezone }, { data, error }] = await Promise.all([
    getHouseholdContext(supabase),
    ready ? supabase.rpc("search_all", { q, per_kind: PER_KIND }) : Promise.resolve({ data: [], error: null }),
  ]);
  if (error) throw new Error("Could not search.");
  const year = todayIn(timezone).slice(0, 4);
  const date = (d: string) => `${dayMonth(d, l)}${d.slice(0, 4) === year ? "" : ` ${d.slice(0, 4)}`}`;

  const groups = new Map<SearchSection, NonNullable<typeof data>>();
  for (const row of data ?? []) {
    const section = sectionOf(row.kind);
    if (!section || !searchHref(row.kind, row.id, row.extra)) continue;
    groups.set(section, [...(groups.get(section) ?? []), row]);
  }

  const subtitle = (r: NonNullable<typeof data>[number]): string | undefined => {
    switch (r.kind) {
      case "transaction":
        return [r.on_date && date(r.on_date), r.snippet].filter(Boolean).join(" · ");
      case "payment":
        return [r.extra && isRecurringKind(r.extra) ? tk(r.extra) : null, r.on_date && date(r.on_date)].filter(Boolean).join(" · ");
      case "task":
        return r.extra === "done" ? t("done") : r.on_date ? date(r.on_date) : (r.snippet ?? undefined);
      case "reminder":
        return [r.snippet, r.on_date && date(r.on_date)].filter(Boolean).join(" · ");
      case "personal_goal":
        return r.amount != null ? `${formatQuantity(Number(r.amount), l)} ${r.snippet ?? ""}`.trim() : undefined;
      case "goal":
        return r.on_date ? date(r.on_date) : undefined;
      default:
        return r.snippet ?? undefined;
    }
  };
  const end = (r: NonNullable<typeof data>[number]) => {
    if (r.amount == null || (r.kind !== "transaction" && r.kind !== "payment" && r.kind !== "goal")) return undefined;
    const amount = Number(r.amount);
    return (
      <span className={cn("tabular-nums", (r.kind === "transaction" ? amount > 0 : r.extra === "income") && "text-brand")}>
        {r.kind === "transaction" ? signedMoney(amount, l) : money(amount, l)}
      </span>
    );
  };

  return (
    <main className="space-y-4">
      <PageHeader title={t("title")} />
      <SearchBox initial={q} />

      {!ready && <p className="type-body px-1 text-muted-foreground">{t("hint")}</p>}
      {ready && groups.size === 0 && <p className="type-body px-1 text-muted-foreground">{t("nothing", { q })}</p>}

      {SEARCH_SECTIONS.filter((s) => groups.has(s)).map((s) => (
        <section key={s} aria-labelledby={`search-${s}`} className="space-y-2">
          <h2 id={`search-${s}`} className="type-headline px-1">
            {t(`sections.${s}`)}
          </h2>
          <Card variant="list">
            {groups.get(s)!.map((r) => {
              const look = r.kind === "entity" ? entityLook(r.extra) : SEARCH_LOOK[s];
              return (
                <ListRow
                  key={`${r.kind}-${r.id}`}
                  href={searchHref(r.kind, r.id, r.extra)!}
                  icon={look.icon}
                  tone={look.tone}
                  title={<Match text={r.title ?? t("untitled")} q={q} />}
                  subtitle={subtitle(r)}
                  end={end(r)}
                />
              );
            })}
          </Card>
        </section>
      ))}
    </main>
  );
}
