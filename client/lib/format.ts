import type { Rarity, Role, UserSummary } from "@/types";

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const NUMBER = new Intl.NumberFormat("en-US");

/** Dates everywhere read like "Nov 30, 2026". */
export const formatDate = (value: string | Date) => DATE.format(new Date(value));

export const formatNumber = (value: number) => NUMBER.format(value);

/** "3 days ago", falling back to the date after a week. */
export function timeAgo(value: string | Date) {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(value);
}

/** yyyy-mm-dd for <input type="date">. */
export const toDateInput = (value: string | Date) => new Date(value).toISOString().slice(0, 10);

export const plural = (n: number, word: string) => `${formatNumber(n)} ${word}${n === 1 ? "" : "s"}`;

export const ROLE_LABELS: Record<Role, string> = { EXPLORER: "Explorer", CURATOR: "Curator", ADMIN: "Admin" };

export function fullName(user: Pick<UserSummary, "firstName" | "lastName" | "username">) {
  const name = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
  return name || `@${user.username}`;
}

/** "park" → "Park", "place_of_worship" → "Place of worship". */
export function kindLabel(type: string, category = "") {
  const raw = type && type !== "yes" ? type : category;
  if (!raw) return "Place";
  const words = raw.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const RARITY_STYLES: Record<Rarity, { label: string; border: string; chip: string }> = {
  common: { label: "Common", border: "border-rarity-common", chip: "bg-rarity-common text-ink" },
  uncommon: { label: "Uncommon", border: "border-rarity-uncommon", chip: "bg-rarity-uncommon text-white" },
  rare: { label: "Rare", border: "border-rarity-rare", chip: "bg-rarity-rare text-white" },
  epic: { label: "Epic", border: "border-rarity-epic", chip: "bg-rarity-epic text-white" },
  legendary: { label: "Legendary", border: "border-rarity-legendary", chip: "bg-rarity-legendary text-ink" },
};

/** Only allow same-site paths as a post-login redirect. */
export function safeNext(next: string | null | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export const loginHref = (next: string) => `/login?next=${encodeURIComponent(next)}`;
