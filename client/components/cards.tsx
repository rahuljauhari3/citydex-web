"use client";
import Link from "next/link";
import { formatDate, fullName, kindLabel, plural, RARITY_STYLES, timeAgo } from "@/lib/format";
import type { Place, PlaceSummary, Quest, RemotePlace, Stamp, UserSummary } from "@/types";
import LikeButton from "./LikeButton";
import { Avatar, RarityBadge, RoleChip, Stars } from "./ui";

const placeLine = (p: Pick<PlaceSummary, "neighborhood" | "city">) => [p.neighborhood, p.city].filter(Boolean).join(", ");

/** A stamp: who collected which place, their rating and note. */
export function StampCard({ stamp, showUser = true, showPlace = true }: { stamp: Stamp; showUser?: boolean; showPlace?: boolean }) {
  const rarity = RARITY_STYLES[stamp.rarity];
  return (
    <article className={`flex h-full flex-col gap-2 border-4 bg-paper p-4 pixel-shadow ${rarity.border}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <RarityBadge rarity={stamp.rarity} />
        <span className="text-right font-label text-xs text-wood-dark">+{stamp.points} pts</span>
      </div>
      {showPlace && stamp.place && (
        <h3 className="font-heading text-lg leading-tight">
          <Link href={`/details/${stamp.place._id}`} className="hover:underline">
            {stamp.place.name}
          </Link>
          <span className="block font-body text-sm text-wood-dark">{placeLine(stamp.place) || kindLabel(stamp.place.type, stamp.place.category)}</span>
        </h3>
      )}
      <Stars rating={stamp.rating} />
      {stamp.note && <p className="text-sm">“{stamp.note}”</p>}
      <div className="flex flex-wrap gap-2 text-xs">
        {stamp.firstFinder && <span className="bg-rarity-legendary px-2 py-0.5 font-label text-ink">First finder</span>}
        {stamp.quest && <span className="bg-sky px-2 py-0.5 font-label text-paper">Quest: {stamp.quest.title}</span>}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 text-sm">
        {showUser && stamp.user ? (
          <Link href={`/profile/${stamp.user._id}`} className="flex min-h-11 items-center gap-2 hover:underline">
            <Avatar emoji={stamp.user.avatar} size="sm" />
            <span>@{stamp.user.username}</span>
          </Link>
        ) : (
          <span />
        )}
        <span className="flex items-center gap-2">
          <time dateTime={stamp.createdAt} title={formatDate(stamp.createdAt)} className="text-wood-dark">
            {timeAgo(stamp.createdAt)}
          </time>
          <LikeButton stamp={stamp} />
        </span>
      </div>
    </article>
  );
}

/** A local place or a remote search result, linking to its details page. */
export function PlaceCard({
  place,
  href,
  extra,
}: {
  place: Pick<Place, "name" | "category" | "type" | "neighborhood" | "city"> & { displayName?: string };
  href: string;
  extra?: React.ReactNode;
}) {
  return (
    <Link href={href} className="group flex h-full flex-col gap-1 border-4 border-wood-dark bg-paper p-4 pixel-shadow hover:bg-parchment">
      <span className="font-label text-[11px] uppercase text-wood-light">{kindLabel(place.type, place.category)}</span>
      <span className="font-heading text-lg leading-tight group-hover:underline">{place.name}</span>
      <span className="text-sm text-wood-dark">{placeLine(place) || place.displayName}</span>
      {extra && <span className="mt-auto pt-2 text-sm">{extra}</span>}
      <span className="mt-auto pt-2 font-label text-xs text-wood-dark">View details →</span>
    </Link>
  );
}

export function RemotePlaceCard({ place, collectors, criteria }: { place: RemotePlace; collectors?: number; criteria: string }) {
  return (
    <PlaceCard
      place={place}
      href={`/details/${place.id}?criteria=${encodeURIComponent(criteria)}`}
      extra={
        collectors ? (
          <span className="font-semibold text-grass">Collected by {plural(collectors, "explorer")}</span>
        ) : (
          <span className="text-wood-dark">Not collected yet: be the first finder</span>
        )
      }
    />
  );
}

/** A user, linking to their public profile. */
export function UserCard({ user, note }: { user: UserSummary; note?: string }) {
  return (
    <Link href={`/profile/${user._id}`} className="flex min-h-16 items-center gap-3 border-2 border-wood-dark bg-paper p-3 hover:bg-parchment">
      <Avatar emoji={user.avatar} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{fullName(user)}</span>
        <span className="block truncate text-sm text-wood-dark">
          @{user.username}
          {user.organization ? ` · ${user.organization}` : ""}
          {note ? ` · ${note}` : ""}
        </span>
      </span>
      <RoleChip role={user.role} />
    </Link>
  );
}

export function questStatus(quest: Pick<Quest, "startsOn" | "endsOn">) {
  const now = Date.now();
  if (new Date(quest.startsOn).getTime() > now) return "Upcoming";
  if (new Date(quest.endsOn).getTime() < now) return "Ended";
  return "Active";
}

/** A curator's quest at a place. */
export function QuestCard({ quest, actions }: { quest: Quest; actions?: React.ReactNode }) {
  const status = questStatus(quest);
  return (
    <article className="flex h-full flex-col gap-2 border-4 border-sky bg-paper p-4 pixel-shadow">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`px-2 py-0.5 font-label text-[11px] uppercase ${status === "Active" ? "bg-grass text-paper" : "bg-wood-light/30 text-wood-dark"}`}>
          {status} quest · 1.5× points
        </span>
        <span className="text-right text-sm text-wood-dark">{plural(quest.completions, "completion")}</span>
      </div>
      <h3 className="font-heading text-lg leading-tight">{quest.title}</h3>
      {quest.place && (
        <Link href={`/details/${quest.place._id}`} className="text-sm font-semibold underline underline-offset-2">
          📍 {quest.place.name}
        </Link>
      )}
      {quest.description && <p className="text-sm">{quest.description}</p>}
      <p className="text-sm text-wood-dark">
        {formatDate(quest.startsOn)} – {formatDate(quest.endsOn)}
      </p>
      {quest.curator && (
        <p className="mt-auto pt-1 text-sm">
          By{" "}
          <Link href={`/profile/${quest.curator._id}`} className="underline underline-offset-2">
            {quest.curator.organization ?? `@${quest.curator.username}`}
          </Link>
          {quest.curator.verified && <span title="Verified curator"> ✔</span>}
        </p>
      )}
      {actions}
    </article>
  );
}

export function CardGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}
