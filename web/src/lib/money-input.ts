import { intlLocale, type Locale } from "@/i18n/locales";

// Free-text money fields (opening balance, credit limit). Unlike the keypad, the user types the
// value, so accept the UI language's decimal separator ("1250,50" in pt-PT, "1250.50" in English),
// an optional sign ("-" or the typographic "−"), spaces, "€" and thousands separators.

const decimalSeparator = (locale: Locale) =>
  new Intl.NumberFormat(intlLocale[locale]).formatToParts(1.5).find((p) => p.type === "decimal")?.value ?? ".";

// Text -> number with 2 decimals. Empty -> `empty` (null by default). Invalid -> undefined.
export function parseMoneyInput(text: string, locale: Locale): number | null | undefined;
export function parseMoneyInput<T>(text: string, locale: Locale, empty: T): number | T | undefined;
export function parseMoneyInput(text: string, locale: Locale, empty: unknown = null) {
  let s = text.replace(/[\s\u00a0\u202f€]/g, "").replace(/\u2212/g, "-");
  if (s === "") return empty;

  const negative = s.startsWith("-");
  if (negative || s.startsWith("+")) s = s.slice(1);

  const dot = s.lastIndexOf(".");
  const comma = s.lastIndexOf(",");
  let decimal: string | null = null;
  if (dot >= 0 && comma >= 0) {
    // Both present: the last one is the decimal separator, the other groups thousands.
    decimal = dot > comma ? "." : ",";
  } else if (dot >= 0 || comma >= 0) {
    const sep = dot >= 0 ? "." : ",";
    const parts = s.split(sep);
    // The locale's separator is the decimal one; the other is decimal only when it appears once and
    // isn't followed by exactly 3 digits ("12.5" in pt-PT = 12,5; "1.250" in pt-PT = 1250).
    if (sep === decimalSeparator(locale) || (parts.length === 2 && parts[1].length !== 3)) decimal = sep;
  }

  let normalised = s;
  if (decimal) {
    const i = s.lastIndexOf(decimal);
    const int = s.slice(0, i);
    // The integer part is plain digits or groups of exactly 3 ("1.250,50", not "1.2,5").
    if (!/^\d*$/.test(int) && !/^\d{1,3}([.,]\d{3})+$/.test(int)) return undefined;
    normalised = (int.replace(/[.,]/g, "") || "0") + "." + s.slice(i + 1);
  } else {
    // Only thousands separators: they must group exactly 3 digits.
    if (/[.,]/.test(s) && !/^\d{1,3}([.,]\d{3})+$/.test(s)) return undefined;
    normalised = s.replace(/[.,]/g, "");
  }

  // numeric(14,2): at most 12 integer digits.
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(normalised)) return undefined;
  const n = Math.round(Number(normalised) * 100) / 100;
  return negative && n !== 0 ? -n : n;
}

// Number -> text for an editable field in the UI language, without thousands separators ("-981,44").
export function formatMoneyInput(n: number | null | undefined, locale: Locale) {
  if (n === null || n === undefined) return "";
  return new Intl.NumberFormat(intlLocale[locale], {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  }).format(n);
}
