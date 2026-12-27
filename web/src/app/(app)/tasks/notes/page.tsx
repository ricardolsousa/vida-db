import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { icons } from "@/components/vida/icons";
import { PageHeader } from "@/components/vida/page-header";
import type { Locale } from "@/i18n/locales";
import { shortDate } from "@/lib/format";
import { getHouseholdContext } from "@/lib/household";
import { matchesSearch } from "@/lib/notes";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Note = { id: string; title: string; body: string; tags: string[]; pinned: boolean; visibility: string; updated_at: string };

// Notes the user can see (RLS: their private ones and the household's shared ones), pinned
// first, then by last change. Search (?q=, every word in title, text or tags, accents ignored)
// and a tag filter (?tag=) work on the loaded list: personal notes are few.
export default async function Notes({ searchParams }: { searchParams: Promise<{ q?: string; tag?: string }> }) {
  const [{ q = "", tag = "" }, t, locale, supabase] = await Promise.all([
    searchParams,
    getTranslations("Tasks.notes"),
    getLocale(),
    createClient(),
  ]);
  const [, { data, error }] = await Promise.all([
    getHouseholdContext(supabase),
    supabase
      .from("notes")
      .select("id, title, body, tags, pinned, visibility, updated_at")
      .order("pinned", { ascending: false })
      .order("updated_at", { ascending: false }),
  ]);
  if (error) throw new Error("Could not load notes.");

  const query = q.trim().slice(0, 100);
  const allTags = [...new Set(data.flatMap((n) => n.tags))].sort((a, b) => a.localeCompare(b, locale));
  const shown = data.filter((n) => (!tag || n.tags.includes(tag)) && (!query || matchesSearch(n, query)));
  const pinned = shown.filter((n) => n.pinned);
  const recent = shown.filter((n) => !n.pinned);
  const href = (next: { q?: string; tag?: string }) => {
    const qs = new URLSearchParams(Object.entries({ q: query, tag, ...next }).filter(([, v]) => v) as [string, string][]);
    return qs.size ? `/tasks/notes?${qs}` : "/tasks/notes";
  };

  const card = (n: Note) => {
    const Mark = n.visibility === "household" ? icons.people : icons.lock;
    return (
      <Link
        key={n.id}
        href={`/tasks/notes/${n.id}`}
        className="block rounded-2xl bg-card px-4 py-3 outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-[0.99]"
      >
        <div className="type-headline truncate">{n.title || t("untitled")}</div>
        {n.body && <p className="type-body line-clamp-2 text-muted-foreground">{n.body}</p>}
        <div className="type-caption mt-1.5 flex flex-wrap items-center gap-x-1.5 text-muted-foreground">
          <Mark aria-hidden className="size-3.5" />
          <span>{n.visibility === "household" ? t("shared") : t("private")}</span>
          <span aria-hidden>·</span>
          <span>{shortDate(n.updated_at.slice(0, 10), locale as Locale)}</span>
          {n.tags.length > 0 && (
            <>
              <span aria-hidden>·</span>
              <span>{n.tags.join(", ")}</span>
            </>
          )}
        </div>
      </Link>
    );
  };

  return (
    <main className="space-y-4">
      <PageHeader backHref="/tasks" caption={t("count", { count: data.length })} title={t("title")} />

      {data.length > 0 && (
        <>
          {/* A plain GET form: the search lives in the URL, like the task filters. */}
          <form role="search" action="/tasks/notes" className="relative">
            <icons.search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            {tag && <input type="hidden" name="tag" value={tag} />}
            <input
              type="search"
              name="q"
              defaultValue={query}
              aria-label={t("search")}
              placeholder={t("search")}
              maxLength={100}
              className="type-body min-h-tap-target w-full rounded-xl bg-card pr-3 pl-9 outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </form>

          {allTags.length > 0 && (
            <nav aria-label={t("tags")} className="flex flex-wrap gap-1.5">
              {[{ value: "", label: t("allTags") }, ...allTags.map((value) => ({ value, label: value }))].map(({ value, label }) => (
                <Link
                  key={value || "all"}
                  href={href({ tag: value })}
                  aria-current={tag === value ? "page" : undefined}
                  className={cn(
                    "type-label flex min-h-9 items-center rounded-pill px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    tag === value ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground",
                  )}
                >
                  {label}
                </Link>
              ))}
            </nav>
          )}
        </>
      )}

      {data.length === 0 && <p className="type-body text-muted-foreground">{t("empty")}</p>}
      {data.length > 0 && shown.length === 0 && <p className="type-body text-muted-foreground">{t("noResults")}</p>}

      {pinned.length > 0 && (
        <section aria-label={t("pinned")} className="space-y-2">
          <h2 className="type-caption px-1 text-muted-foreground">{t("pinned")}</h2>
          {pinned.map(card)}
        </section>
      )}
      {recent.length > 0 && (
        <section aria-label={t("recent")} className="space-y-2">
          {pinned.length > 0 && <h2 className="type-caption px-1 text-muted-foreground">{t("recent")}</h2>}
          {recent.map(card)}
        </section>
      )}
    </main>
  );
}
