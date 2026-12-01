"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { secondaryButtonClass } from "./ui";

const KEY = "citydex-privacy-seen";
const listeners = new Set<() => void>();

function read() {
  try {
    return localStorage.getItem(KEY) === "yes";
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Shows the privacy notice on a visitor's first visit; the policy stays linked in the footer. */
export default function PrivacyBanner() {
  // Server render and first paint treat it as seen, so the banner never flashes for returning visitors.
  const seen = useSyncExternalStore(subscribe, read, () => true);
  if (seen) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, "yes");
    } catch {
      // Storage blocked: the banner just shows again next visit.
    }
    listeners.forEach((l) => l());
  };

  return (
    <div role="region" aria-label="Privacy notice" className="fixed inset-x-0 bottom-0 z-[1200] border-t-4 border-ink bg-wood-dark p-4 text-parchment">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">
          CityDex keeps a sign-in cookie and stores what you post (stamps, bookmarks, follows). Your email and phone are
          never shown to other users. Read the{" "}
          <Link href="/privacy" className="font-semibold underline underline-offset-2">
            privacy policy
          </Link>
          .
        </p>
        <button type="button" onClick={dismiss} className={`${secondaryButtonClass} shrink-0`}>
          Got it
        </button>
      </div>
    </div>
  );
}
