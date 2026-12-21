import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import { defaultLocale, fromAcceptLanguage, LOCALE_COOKIE, toLocale, type Locale } from "./locales";

// Language for this request: the saved choice (cookie, set at sign-in from profiles.locale and by the
// language switcher), then the browser's language, then English. No locale in the URL.
export default getRequestConfig(async () => {
  const saved = toLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  const locale: Locale = saved ?? fromAcceptLanguage((await headers()).get("accept-language")) ?? defaultLocale;

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
