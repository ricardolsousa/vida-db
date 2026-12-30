import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: "Vida", description: t("description") };
}

// viewportFit "cover": without it iOS reports the notch and home-indicator areas as 0, so the
// tab bar sat under the home indicator. The pt-safe / pb-safe… classes (globals.css) use them.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#F5F2EC" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
        {/* Vercel Web Analytics: page views only, no cookies; does nothing outside Vercel. */}
        <Analytics />
      </body>
    </html>
  );
}
