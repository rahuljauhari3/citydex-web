import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Pixelify_Sans, Silkscreen } from "next/font/google";
import AppShell from "@/components/AppShell";
import "./globals.css";

const pixelify = Pixelify_Sans({ variable: "--font-pixelify-sans", subsets: ["latin"], display: "swap" });
const silkscreen = Silkscreen({ variable: "--font-silkscreen", weight: ["400", "700"], subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "CityDex: collect your city", template: "%s · CityDex" },
  description: "Find real places around your city, collect them as stamps, review them, and follow other explorers.",
};

export const viewport: Viewport = { themeColor: "#5B3A29", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${pixelify.variable} ${silkscreen.variable}`}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
