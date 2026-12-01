"use client";
import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { SITE } from "@/lib/site";
import { useAccountStore } from "@/stores/accountStore";
import Navigation from "./Navigation";
import PrivacyBanner from "./PrivacyBanner";

export default function AppShell({ children }: { children: ReactNode }) {
  const load = useAccountStore((s) => s.load);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[2000] focus:bg-paper focus:p-2">
        Skip to content
      </a>
      <Navigation />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        {children}
      </main>
      <footer className="border-t-4 border-wood-dark bg-wood-light/30">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-sm text-wood-dark sm:flex-row sm:items-center sm:justify-between">
          <p>
            {SITE.name} · {SITE.course}
          </p>
          <ul className="flex flex-wrap gap-4">
            <li>
              <Link href="/about" className="underline underline-offset-2">
                About & team
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="underline underline-offset-2">
                Privacy policy
              </Link>
            </li>
            <li>
              Map data ©{" "}
              <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-2">
                OpenStreetMap
              </a>
            </li>
          </ul>
        </div>
      </footer>
      <PrivacyBanner />
    </div>
  );
}
