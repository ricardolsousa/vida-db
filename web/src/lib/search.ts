import type { IconName } from "@/components/vida/icons";
import type { Tone } from "@/components/vida/tones";
import { isThingKind, THING_KINDS, thingPath, PETS_ENABLED } from "@/lib/life";

// Global search (the Search tab): `search_all` in the database finds the rows; this file says in
// which order the kinds show, where each one opens and how it looks.

export const SEARCH_MIN = 2;

/** Sections of the results, in screen order. Goals and personal goals share one. */
export const SEARCH_SECTIONS = ["transaction", "payment", "task", "shopping", "note", "reminder", "goal", "entity", "account"] as const;
export type SearchSection = (typeof SEARCH_SECTIONS)[number];

export const sectionOf = (kind: string): SearchSection | null =>
  kind === "personal_goal" ? "goal" : (SEARCH_SECTIONS as readonly string[]).includes(kind) ? (kind as SearchSection) : null;

export const SEARCH_LOOK: Record<SearchSection, { icon: IconName; tone: Tone }> = {
  transaction: { icon: "coin", tone: "blue" },
  payment: { icon: "repeat", tone: "info" },
  task: { icon: "check", tone: "ok" },
  shopping: { icon: "cart", tone: "ok" },
  note: { icon: "note", tone: "amber" },
  reminder: { icon: "bolt", tone: "warn" },
  goal: { icon: "flame", tone: "info" },
  entity: { icon: "car", tone: "amber" },
  account: { icon: "coin", tone: "blue" },
};

/** Where a result opens, or null when it has no screen (a paused or not yet built kind of thing). */
export function searchHref(kind: string, id: string, extra: string | null): string | null {
  switch (kind) {
    case "transaction":
      return `/finance/transactions/${id}`;
    case "payment":
      return `/finance/recurring/${id}`;
    case "task":
      return `/tasks/${id}`;
    case "shopping":
      return `/tasks/shopping/${id}`;
    case "note":
      return `/tasks/notes/${id}`;
    case "reminder":
      return `/life/reminders/${id}`;
    case "goal":
      return `/life/goals/${id}`;
    case "personal_goal":
      return `/life/goals/personal/${id}`;
    case "account":
      return `/finance/accounts/${id}`;
    case "entity":
      if (!extra || !isThingKind(extra) || (extra === "pet" && !PETS_ENABLED)) return null;
      return thingPath(extra, id);
    default:
      return null;
  }
}

/** Icon and tone of an entity result follow its kind (car amber, animal violet). */
export const entityLook = (extra: string | null) => (extra && isThingKind(extra) ? THING_KINDS[extra] : SEARCH_LOOK.entity);

const fold = (c: string) => c.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Splits `text` around the first match of `query`, ignoring accents and case like the database:
 * ("Água fria", "agua") → ["", "Água", " fria"]. No match → [text].
 */
export function splitMatch(text: string, query: string): [string] | [string, string, string] {
  const q = fold(query.trim());
  if (!q) return [text];
  // Fold each character on its own, so a position in the folded text maps back to the original.
  const chars = Array.from(text.normalize("NFC"));
  const folded = chars.map(fold);
  const starts: number[] = [];
  let joined = "";
  for (const f of folded) {
    starts.push(joined.length);
    joined += f;
  }
  const at = joined.indexOf(q);
  if (at < 0) return [text];
  const from = starts.findLastIndex((s) => s <= at);
  let to = from;
  while (to < chars.length && starts[to] < at + q.length) to++;
  return [chars.slice(0, from).join(""), chars.slice(from, to).join(""), chars.slice(to).join("")];
}
