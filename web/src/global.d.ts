import type messages from "../messages/en.json";
import type { Locale } from "./i18n/locales";

// Typed translation keys: t("Today.title") fails to compile if the key doesn't exist in en.json.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
