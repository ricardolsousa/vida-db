import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Vida", description: "A tua vida num só sítio" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#F5F2EC" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT">
      <body>{children}</body>
    </html>
  );
}
