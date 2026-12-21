import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Translations: src/i18n/request.ts picks the language; texts live in messages/<locale>.json.
const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {};

export default withNextIntl(nextConfig);
