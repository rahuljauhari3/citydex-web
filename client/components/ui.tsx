import Link from "next/link";
import type { ReactNode } from "react";
import { RARITY_STYLES, ROLE_LABELS } from "@/lib/format";
import type { Rarity, Role } from "@/types";

export const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 border-2 border-wood-dark bg-wood-dark px-4 py-2 font-label text-sm text-parchment transition-colors hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60";
export const secondaryButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 border-2 border-wood-dark bg-paper px-4 py-2 font-label text-sm text-wood-dark transition-colors hover:bg-parchment disabled:cursor-not-allowed disabled:opacity-60";
export const dangerButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 border-2 border-berry bg-paper px-4 py-2 font-label text-sm text-berry transition-colors hover:bg-berry hover:text-paper disabled:cursor-not-allowed disabled:opacity-60";
export const inputClass =
  "block w-full min-h-11 border-2 border-wood-dark bg-paper px-3 py-2 text-ink placeholder:text-wood-dark/70 aria-[invalid=true]:border-berry";
export const labelClass = "mb-1 block font-label text-xs text-wood-dark";

export function Panel({ children, className = "", as: Tag = "section" }: { children: ReactNode; className?: string; as?: "section" | "div" | "article" }) {
  return <Tag className={`border-4 border-wood-dark bg-paper p-4 pixel-shadow sm:p-5 ${className}`}>{children}</Tag>;
}

export function SectionHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 className="font-heading text-xl text-wood-dark sm:text-2xl">{children}</h2>
      {action}
    </div>
  );
}

export function ErrorMessage({ message, onRetry }: { message?: string | null; onRetry?: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 border-2 border-berry bg-berry/10 p-3 text-sm text-berry">
      <span className="font-semibold">⚠ {message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="underline underline-offset-2">
          Try again
        </button>
      )}
    </div>
  );
}

export function SuccessMessage({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="status" className="border-2 border-grass bg-grass/10 p-3 text-sm font-semibold text-grass">
      ✓ {message}
    </p>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <p role="status" className="py-6 text-center font-label text-sm text-wood-dark">
      {label}
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="border-2 border-dashed border-wood-light p-4 text-center text-sm text-wood-dark">{children}</p>;
}

export function RarityBadge({ rarity }: { rarity: Rarity }) {
  const style = RARITY_STYLES[rarity];
  return <span className={`inline-block px-2 py-0.5 font-label text-[11px] uppercase ${style.chip}`}>{style.label}</span>;
}

export function RoleChip({ role }: { role: Role }) {
  const colors: Record<Role, string> = {
    EXPLORER: "bg-grass text-paper",
    CURATOR: "bg-sky text-paper",
    ADMIN: "bg-berry text-paper",
  };
  return <span className={`inline-block px-2 py-0.5 font-label text-[11px] uppercase ${colors[role]}`}>{ROLE_LABELS[role]}</span>;
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span aria-label={`Rated ${rating} out of 5`} className="whitespace-nowrap text-wood-light">
      <span aria-hidden="true">{"★".repeat(rating)}</span>
      <span aria-hidden="true" className="text-wood-light/40">
        {"★".repeat(5 - rating)}
      </span>
    </span>
  );
}

export function Avatar({ emoji, size = "md" }: { emoji: string; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "h-9 w-9 text-lg", md: "h-12 w-12 text-2xl", lg: "h-20 w-20 text-5xl" };
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center border-2 border-wood-dark bg-parchment ${sizes[size]}`}>
      {emoji}
    </span>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm">
      <ol className="flex flex-wrap items-center gap-1 text-wood-dark">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1">
            {i > 0 && <span aria-hidden="true">›</span>}
            {item.href ? (
              <Link href={item.href} className="underline underline-offset-2 hover:text-ink">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageTitle({ children, subtitle }: { children: ReactNode; subtitle?: ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="font-heading text-3xl text-wood-dark sm:text-4xl">{children}</h1>
      {subtitle && <p className="mt-1 text-wood-dark">{subtitle}</p>}
    </header>
  );
}
