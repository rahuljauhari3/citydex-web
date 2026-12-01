"use client";
import Link from "next/link";
import PlaceMap, { type MapMarker } from "@/components/PlaceMap";
import { ErrorMessage, Loading, PageTitle } from "@/components/ui";
import { plural } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { findPlaces } from "@/services/places";
import { findUserStamps } from "@/services/stamps";
import { useAccountStore } from "@/stores/accountStore";

const COLORS = { mine: "#3f7d1c", collected: "#2a7fa8", fresh: "#f2b705" };

export default function MapPage() {
  const currentUser = useAccountStore((s) => s.currentUser);
  const places = useAsync("map-places", () => findPlaces({ limit: 200 }));
  const mine = useAsync(currentUser?.role === "EXPLORER" ? `map-mine:${currentUser._id}` : null, () => findUserStamps(currentUser!._id, 200));
  const collected = new Set(mine.data?.map((s) => s.place?._id));

  const markers: MapMarker[] = (places.data ?? []).map((p) => ({
    id: p._id,
    lat: p.lat,
    lng: p.lng,
    label: p.name,
    detail: collected.has(p._id) ? "In your Dex" : p.collectCount ? `Collected by ${plural(p.collectCount, "explorer")}` : "Nobody has collected this yet",
    href: `/details/${p._id}`,
    color: collected.has(p._id) ? COLORS.mine : p.collectCount ? COLORS.collected : COLORS.fresh,
  }));

  const legend = [
    ...(currentUser?.role === "EXPLORER" ? [["In your Dex", COLORS.mine]] : []),
    ["Collected by others", COLORS.collected],
    ["Saved but never collected", COLORS.fresh],
  ];

  return (
    <>
      <PageTitle
        subtitle={
          <>
            Places explorers have saved on CityDex. Tap a marker for details, or{" "}
            <Link href="/search" className="underline underline-offset-2">search</Link> to find new ones.
          </>
        }
      >
        Map
      </PageTitle>
      <ul className="mb-3 flex flex-wrap gap-4 text-sm" aria-label="Map legend">
        {legend.map(([label, color]) => (
          <li key={label} className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block h-4 w-4 rounded-full border-2 border-ink" style={{ background: color }} />
            {label}
          </li>
        ))}
      </ul>
      <ErrorMessage message={places.error} onRetry={places.reload} />
      {places.loading ? <Loading label="Loading places…" /> : <PlaceMap center={[42.355, -71.08]} zoom={12} markers={markers} className="h-[60vh] min-h-80" />}
    </>
  );
}
