// Life tab: things (entities: cars = "vehicle", animals = "pet"; details in `attributes`) and reminders.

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

// ---------- things by kind ----------

/** The kinds of things the Life tab shows, each with its own section (list and pages). */
// Animals are paused for now: /life/pets shows "Coming soon" and their other pages go back there.
// Their code, data and reminders stay as they are. Set to true to bring them back.
export const PETS_ENABLED = false;

export const THING_KINDS = {
  // Tones from the design system (components/vida/tones.ts): car amber, pets info.
  vehicle: { path: "cars", icon: "car", tone: "amber" },
  pet: { path: "pets", icon: "paw", tone: "info" },
} as const;
export type ThingKind = keyof typeof THING_KINDS;
export const isThingKind = (v: unknown): v is ThingKind => typeof v === "string" && v in THING_KINDS;

/** "/life/cars", "/life/pets/<id>". */
export const thingPath = (kind: ThingKind, id?: string) => `/life/${THING_KINDS[kind].path}${id ? `/${id}` : ""}`;

/** A thing's page as a return target (`return_to`), only if it is one: "/life/cars/<uuid>". */
export const isThingPagePath = (v: string) =>
  /^\/life\/(cars|pets)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

// ---------- animals ----------

export const SPECIES = ["dog", "cat", "bird", "rabbit", "fish", "other"] as const;
export type Species = (typeof SPECIES)[number];
export const isSpecies = (v: unknown): v is Species => (SPECIES as readonly unknown[]).includes(v);

/** What an animal keeps in entities.attributes (all optional). */
export type PetAttributes = { species?: Species; breed?: string; birth_date?: string; chip?: string };

export function petAttributes(raw: unknown): PetAttributes {
  const a = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
  const date = text(a.birth_date);
  return {
    species: isSpecies(a.species) ? a.species : undefined,
    breed: text(a.breed),
    birth_date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
    chip: text(a.chip),
  };
}

/** Age on `today`: whole years, or months under a year (null without a birth date). */
export function age(birthDate: string | undefined, today: string): { years: number } | { months: number } | null {
  if (!birthDate || birthDate > today) return null;
  const [by, bm, bd] = birthDate.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  const months = (ty - by) * 12 + (tm - bm) - (td < bd ? 1 : 0);
  return months >= 12 ? { years: Math.floor(months / 12) } : { months: Math.max(0, months) };
}
