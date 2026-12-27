import { UUID } from "@/lib/form";
import { isValidIsoDate } from "@/lib/format";
import { isPriority, type Priority } from "@/types/db";
import { LISTS_ENABLED } from "@/lib/task-lists";

export const VIEWS = ["today", "week", "all"] as const;
type View = (typeof VIEWS)[number];
export const STATUSES = ["open", "done", "any"] as const;
type Status = (typeof STATUSES)[number];

export type TaskSearchParams = { view?: string; status?: string; priority?: string | string[]; date?: string; list?: string; sort?: string };

// Reads the URL. Anything invalid falls back to the default, so a bad link never errors.
// Defaults: Today shows open tasks plus the ones done today ("any"); Week and All, open tasks.
export function parseFilters(sp: TaskSearchParams) {
  const view: View = VIEWS.includes(sp.view as View) ? (sp.view as View) : "today";
  const defaultStatus: Status = view === "today" ? "any" : "open";
  const status: Status = STATUSES.includes(sp.status as Status) ? (sp.status as Status) : defaultStatus;
  const priorities = [sp.priority ?? []].flat().flatMap((p) => p.split(",")).filter(isPriority) as Priority[];
  const date = sp.date && isValidIsoDate(sp.date) ? sp.date : null;
  const byPriority = sp.sort === "priority";
  // "inbox" = tasks without a list; otherwise a list id.
  const list = LISTS_ENABLED && (sp.list === "inbox" || (sp.list && UUID.test(sp.list))) ? sp.list : null;

  // Query string of the filters alone (kept when switching views).
  const qs = new URLSearchParams();
  if (status !== defaultStatus) qs.set("status", status);
  for (const p of priorities) qs.append("priority", p);
  if (date) qs.set("date", date);
  if (list) qs.set("list", list);
  if (byPriority) qs.set("sort", "priority");

  const active =
    Number(status !== defaultStatus) + Number(priorities.length > 0) + Number(Boolean(date)) + Number(Boolean(list)) + Number(byPriority);
  return { view, status, defaultStatus, priorities, date, list, byPriority, qs, active };
}

export type Filters = ReturnType<typeof parseFilters>;

/** Link to a view, keeping the filters. A status left at the current view's default isn't a
 *  choice, so the target view uses its own default (Today: any; Week and All: open). */
export function viewHref(view: View, f: Filters) {
  const qs = new URLSearchParams(f.qs); // holds status only when it was chosen
  const target: Status = view === "today" ? "any" : "open";
  if (qs.get("status") === target) qs.delete("status");
  if (view !== "today") qs.set("view", view);
  const s = qs.toString();
  return s ? `/tasks?${s}` : "/tasks";
}
