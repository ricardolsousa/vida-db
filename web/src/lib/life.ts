// Life tab: cars (entities of kind "vehicle", details in `attributes`) and reminders.

export const FUELS = ["gasoline", "diesel", "electric", "hybrid", "lpg"] as const;
export type Fuel = (typeof FUELS)[number];
export const isFuel = (v: unknown): v is Fuel => (FUELS as readonly unknown[]).includes(v);

/** What a car keeps in entities.attributes (all optional). */
export type CarAttributes = { make?: string; model?: string; year?: number; plate?: string; fuel?: Fuel };

/** Reads a car's attributes from the jsonb column, keeping only known, well-typed values. */
export function carAttributes(raw: unknown): CarAttributes {
  const a = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
  return {
    make: text(a.make),
    model: text(a.model),
    year: typeof a.year === "number" && Number.isInteger(a.year) ? a.year : undefined,
    plate: text(a.plate),
    fuel: isFuel(a.fuel) ? a.fuel : undefined,
  };
}

/** "VW Polo · 2019" — the car's subtitle, kept in entities.subtitle for lists. */
export function carSubtitle(a: CarAttributes) {
  return [[a.make, a.model].filter(Boolean).join(" "), a.year].filter(Boolean).join(" · ") || null;
}

/** The Life screen shows open reminders up to this many days ahead (and every overdue one). */
export const REMINDER_WINDOW_DAYS = 60;
export const REMINDER_TITLE_MAX = 120;
