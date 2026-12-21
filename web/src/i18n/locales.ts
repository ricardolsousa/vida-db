// Supported UI languages. English is the default; pt-PT is the translation.
export const locales = ["en", "pt-PT"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

// Cookie that holds the chosen language (also stored in profiles.locale for signed-in users).
export const LOCALE_COOKIE = "NEXT_LOCALE";

// Maps any language tag ("pt", "pt-BR", "en-GB", "pt-PT") to a supported locale.
export function toLocale(tag: string | null | undefined): Locale | null {
  if (!tag) return null;
  const lower = tag.trim().toLowerCase();
  if (lower.startsWith("pt")) return "pt-PT";
  if (lower.startsWith("en")) return "en";
  return null;
}

// First supported language in an Accept-Language header, e.g. "pt-PT,pt;q=0.9,en;q=0.8".
export function fromAcceptLanguage(header: string | null): Locale | null {
  for (const part of (header ?? "").split(",")) {
    const locale = toLocale(part.split(";")[0]);
    if (locale) return locale;
  }
  return null;
}

// Locale used for Intl number and date formatting (euros everywhere).
export const intlLocale: Record<Locale, string> = { en: "en-IE", "pt-PT": "pt-PT" };
