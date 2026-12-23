import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Translations: src/i18n/request.ts picks the language; texts live in messages/<locale>.json.
const withNextIntl = createNextIntlPlugin();

// Security headers on every response (see docs/security.md).
const securityHeaders = [
  // No other site may show the app in a frame (clickjacking).
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Camera kept for photos of documents and receipts later; the rest is off.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Keep visited pages in the phone's memory for 30 s, so going back is instant.
    // Every Server Action calls revalidatePath, which clears this after a change.
    staleTimes: { dynamic: 30 },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
