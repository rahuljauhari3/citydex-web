"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CardGrid, StampCard } from "@/components/cards";
import RequireRole from "@/components/RequireRole";
import { buttonClass, EmptyState, ErrorMessage, Loading, Panel, PageTitle, RarityBadge } from "@/components/ui";
import { formatNumber, RARITY_STYLES } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { findUserStamps } from "@/services/stamps";
import type { Rarity, User } from "@/types";

const RARITIES = Object.keys(RARITY_STYLES) as Rarity[];

function Dex({ user }: { user: User }) {
  const router = useRouter();
  const filter = useSearchParams().get("rarity") as Rarity | null;
  const stamps = useAsync(`dex:${user._id}`, () => findUserStamps(user._id, 200));
  const all = stamps.data ?? [];
  const shown = filter && RARITIES.includes(filter) ? all.filter((s) => s.rarity === filter) : all;
  const points = all.reduce((sum, s) => sum + s.points, 0);
  const average = all.length ? all.reduce((sum, s) => sum + s.rating, 0) / all.length : 0;

  return (
    <>
      <PageTitle subtitle="Every place you've collected, with the points you earned.">My Dex</PageTitle>
      <ErrorMessage message={stamps.error} onRetry={stamps.reload} />
      {stamps.loading ? <Loading /> : (
        <div className="grid gap-6 lg:grid-cols-[1fr_3fr]">
          <Panel className="h-fit">
            <h2 className="mb-3 font-heading text-xl text-wood-dark">Totals</h2>
            <table className="w-full text-sm">
              <caption className="sr-only">Your stamps by rarity</caption>
              <tbody>
                <tr>
                  <th scope="row" className="py-1 text-left font-normal">Stamps</th>
                  <td className="py-1 text-right font-semibold tabular-nums">{formatNumber(all.length)}</td>
                </tr>
                <tr>
                  <th scope="row" className="py-1 text-left font-normal">Points</th>
                  <td className="py-1 text-right font-semibold tabular-nums">{formatNumber(points)}</td>
                </tr>
                <tr>
                  <th scope="row" className="py-1 text-left font-normal">Average rating</th>
                  <td className="py-1 text-right font-semibold tabular-nums">{average ? average.toFixed(1) : "–"}</td>
                </tr>
                {RARITIES.map((r) => (
                  <tr key={r} className="border-t border-wood-light/40">
                    <th scope="row" className="py-1 text-left font-normal"><RarityBadge rarity={r} /></th>
                    <td className="py-1 text-right tabular-nums">{formatNumber(all.filter((s) => s.rarity === r).length)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by rarity">
              {[null, ...RARITIES].map((r) => (
                <button
                  key={r ?? "all"}
                  type="button"
                  aria-pressed={filter === r || (!filter && r === null)}
                  onClick={() => router.replace(r ? `/dex?rarity=${r}` : "/dex")}
                  className={`min-h-11 border-2 border-wood-dark px-3 font-label text-xs ${
                    filter === r || (!filter && r === null) ? "bg-wood-dark text-parchment" : "bg-paper text-wood-dark hover:bg-parchment"
                  }`}
                >
                  {r ? RARITY_STYLES[r].label : "All"}
                </button>
              ))}
            </div>
            {shown.length ? (
              <CardGrid>{shown.map((s) => <StampCard key={s._id} stamp={s} showUser={false} />)}</CardGrid>
            ) : all.length ? (
              <EmptyState>No {filter} stamps yet.</EmptyState>
            ) : (
              <Panel>
                <p className="mb-3">Your Dex is empty. Find a place and collect it to earn your first stamp.</p>
                <Link href="/search" className={buttonClass}>Search places</Link>
              </Panel>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default function DexPage() {
  return (
    <RequireRole title="My Dex" roles={["EXPLORER"]}>
      {(user) => (
        <Suspense fallback={<Loading />}>
          <Dex user={user} />
        </Suspense>
      )}
    </RequireRole>
  );
}
