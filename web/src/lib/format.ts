import { intlLocale, type Locale } from "@/i18n/locales";

// ---------- money (always EUR; separators follow the UI language) ----------
const moneyFormats = new Map<Locale, Intl.NumberFormat>();
function moneyFormat(locale: Locale) {
  let f = moneyFormats.get(locale);
  if (!f) moneyFormats.set(locale, (f = new Intl.NumberFormat(intlLocale[locale], { style: "currency", currency: "EUR" })));
  return f;
}

export const money = (n: number, locale: Locale) => moneyFormat(locale).format(n);

// Transaction amount: "−42,80 €" / "+€1,450.00" (typographic minus; colour is never the only signal).
export function signedMoney(n: number, locale: Locale) {
  return `${n < 0 ? "−" : "+"}${moneyFormat(locale).format(Math.abs(n))}`;
}

// ---------- dates (always "YYYY-MM-DD", computed in the profile's time zone) ----------

// "Today" in the profile's time zone (the DB runs in UTC).
export function todayIn(timeZone = "Europe/Lisbon") {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

const utc = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const capitalise = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

// Midnight at the start of a YYYY-MM-DD day in a time zone, as an ISO timestamp (for timestamptz filters).
export function startOfDayIso(isoDate: string, timeZone = "Europe/Lisbon") {
  const noonUtc = new Date(`${isoDate}T12:00:00Z`);
  const offset =
    new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "longOffset" })
      .formatToParts(noonUtc)
      .find((p) => p.type === "timeZoneName")!
      .value.replace("GMT", "") || "+00:00"; // plain "GMT" means UTC
  return new Date(`${isoDate}T00:00:00${offset}`).toISOString();
}

export function addDays(isoDate: string, n: number) {
  const d = utc(isoDate);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}

// "Fri, 18 Dec" / "Sex, 18 dez"
// Each part is formatted on its own: combined patterns differ between ICU versions
// (ICU 78 gives "quinta, 26/11" for pt-PT weekday + day + short month).
export function shortDate(isoDate: string, locale: Locale) {
  const d = utc(isoDate);
  const fmt = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(intlLocale[locale], { ...options, timeZone: "UTC" }).format(d).replace(/\.$/, "");
  let weekday = fmt({ weekday: "short" });
  // pt-PT "short" weekdays are full words in recent ICU ("quinta"); the UI uses three letters ("qui").
  if (locale === "pt-PT") weekday = weekday.slice(0, 3);
  return `${capitalise(weekday)}, ${d.getUTCDate()} ${fmt({ month: "short" })}`;
}

// "12 Jan" / "12 jan": a date without the weekday.
export function dayMonth(isoDate: string, locale: Locale) {
  const d = utc(isoDate);
  const month = new Intl.DateTimeFormat(intlLocale[locale], { month: "short", timeZone: "UTC" }).format(d).replace(/\.$/, "");
  return `${d.getUTCDate()} ${month}`;
}

// "December" / "Dezembro", optionally with the year.
export function monthName(ym: string, locale: Locale, withYear = false) {
  const name = new Intl.DateTimeFormat(intlLocale[locale], { month: "long", timeZone: "UTC" }).format(utc(`${ym}-01`));
  return capitalise(name) + (withYear ? ` ${ym.slice(0, 4)}` : "");
}

// Month "YYYY-MM": range [start, end) and neighbouring months.
export function monthRange(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return {
    start: iso(new Date(Date.UTC(y, m - 1, 1))),
    end: iso(new Date(Date.UTC(y, m, 1))),
    prev: iso(new Date(Date.UTC(y, m - 2, 1))).slice(0, 7),
    next: iso(new Date(Date.UTC(y, m, 1))).slice(0, 7),
  };
}

// "YYYY-MM-DD" that exists in the calendar (rejects 2026-02-31, which Date.parse accepts).
export function isValidIsoDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && iso(d) === s;
}

// Keypad text ("12.5", always with a dot) -> number with 2 decimals, or null if invalid/zero.
export function parseAmount(text: string): number | null {
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(text)) return null;
  const n = Number(text);
  return n > 0 ? Math.round(n * 100) / 100 : null;
}
