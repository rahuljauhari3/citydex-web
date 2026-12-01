"use client";
import Link from "next/link";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { QuestCard, StampCard, UserCard } from "@/components/cards";
import PlaceMap from "@/components/PlaceMap";
import QuestForm from "@/components/QuestForm";
import StampForm from "@/components/StampForm";
import {
  Breadcrumbs,
  buttonClass,
  dangerButtonClass,
  EmptyState,
  ErrorMessage,
  Loading,
  Panel,
  SectionHeading,
  secondaryButtonClass,
  SuccessMessage,
} from "@/components/ui";
import { formatDate, formatNumber, kindLabel, loginHref, plural } from "@/lib/format";
import { errorMessage } from "@/lib/http";
import { useAsync } from "@/lib/useAsync";
import { lookupPlace } from "@/services/nominatim";
import * as places from "@/services/places";
import * as quests from "@/services/quests";
import * as stamps from "@/services/stamps";
import { wikipediaSummary } from "@/services/wikipedia";
import { useAccountStore } from "@/stores/accountStore";
import type { Place, Quest, RemotePlace, Stamp, UserSummary } from "@/types";

type Local = { place: Place | null; stamps: Stamp[]; quests: Quest[]; bookmarkers: UserSummary[] };

function Actions({ pid, remote, local, onChange }: { pid: string; remote: RemotePlace | null | undefined; local: Local; onChange: () => void }) {
  const pathname = usePathname();
  const currentUser = useAccountStore((s) => s.currentUser);
  const [mode, setMode] = useState<"idle" | "edit" | "quest">("idle");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!currentUser)
    return (
      <Panel>
        <SectionHeading>Collect this place</SectionHeading>
        <p className="mb-3 text-sm">Sign in to collect this place, bookmark it or follow the explorers who were here.</p>
        <div className="flex flex-wrap gap-2">
          <Link href={loginHref(pathname)} className={buttonClass}>
            Sign in to collect
          </Link>
          <Link href={`/register?next=${encodeURIComponent(pathname)}`} className={secondaryButtonClass}>
            Register
          </Link>
        </div>
      </Panel>
    );

  /** The place must be saved locally before it can be stamped, bookmarked or given a quest. */
  const ensureSaved = async () => {
    if (remote) await places.savePlace(remote);
    else if (!local.place) throw new Error("OpenStreetMap is unavailable right now. Try again in a minute.");
  };
  const run = async (action: () => Promise<void>, done: string) => {
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(done);
      setMode("idle");
      onChange();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const myStamp = local.stamps.find((s) => s.user?._id === currentUser._id);
  const bookmarked = local.bookmarkers.some((u) => u._id === currentUser._id);
  const activeQuest = local.quests.find((q) => new Date(q.startsOn) <= new Date() && new Date(q.endsOn) >= new Date());

  return (
    <Panel>
      <SuccessMessage message={message} />
      <ErrorMessage message={error} />
      {currentUser.role === "EXPLORER" &&
        (myStamp ? (
          <div className="space-y-3">
            <SectionHeading>Your stamp</SectionHeading>
            <p className="text-sm">
              You collected this on {formatDate(myStamp.createdAt)} for <strong>{myStamp.points} points</strong>.
            </p>
            {mode === "edit" ? (
              <StampForm
                initial={{ rating: myStamp.rating, note: myStamp.note }}
                submitLabel="Save changes"
                onCancel={() => setMode("idle")}
                onSubmit={(s) => run(async () => void (await stamps.updateStamp(myStamp._id, s)), "Stamp updated")}
              />
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={secondaryButtonClass} onClick={() => setMode("edit")}>
                  Edit rating & note
                </button>
                <button
                  type="button"
                  className={dangerButtonClass}
                  onClick={() => confirm("Remove this stamp from your Dex? Its points are removed too.") && run(() => stamps.deleteStamp(myStamp._id), "Stamp removed")}
                >
                  Remove stamp
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <SectionHeading>Collect this place</SectionHeading>
            {activeQuest && (
              <p className="border-2 border-sky bg-sky/10 p-2 text-sm">
                Quest running: <strong>{activeQuest.title}</strong>. Collect now for 1.5× points.
              </p>
            )}
            <StampForm
              submitLabel="Collect stamp"
              onSubmit={(s) =>
                run(async () => {
                  await ensureSaved();
                  await stamps.collect(pid, s);
                }, "Collected! It's in your Dex.")
              }
            />
          </div>
        ))}

      {currentUser.role === "CURATOR" && (
        <div className="space-y-3">
          <SectionHeading>Add a quest here</SectionHeading>
          {mode === "quest" ? (
            <QuestForm
              submitLabel="Publish quest"
              onCancel={() => setMode("idle")}
              onSubmit={(q) =>
                run(async () => {
                  await ensureSaved();
                  await quests.createQuest(pid, q);
                }, "Quest published")
              }
            />
          ) : (
            <>
              <p className="text-sm">Explorers who collect this place during your quest get 1.5× points.</p>
              <button type="button" className={buttonClass} onClick={() => setMode("quest")}>
                + New quest
              </button>
            </>
          )}
        </div>
      )}

      <div className="mt-4 border-t-2 border-dashed border-wood-light pt-4">
        <button
          type="button"
          aria-pressed={bookmarked}
          className={bookmarked ? buttonClass : secondaryButtonClass}
          onClick={() =>
            run(
              async () => {
                if (bookmarked) await places.unbookmark(pid);
                else {
                  await ensureSaved();
                  await places.bookmark(pid);
                }
              },
              bookmarked ? "Bookmark removed" : "Bookmarked: find it on your profile",
            )
          }
        >
          {bookmarked ? "★ Bookmarked" : "☆ Bookmark for later"}
        </button>
      </div>
    </Panel>
  );
}

function DetailsContent() {
  const pid = String(useParams<{ pid: string }>().pid).toUpperCase();
  const criteria = useSearchParams().get("criteria") ?? "";
  const remote = useAsync(`remote:${pid}`, () => lookupPlace(pid));
  const wikiTag = remote.data?.wikipedia ?? "";
  const wiki = useAsync(wikiTag ? `wiki:${wikiTag}` : null, () => wikipediaSummary(wikiTag));
  const local = useAsync<Local>(`local:${pid}`, async () => {
    const [place, placeStamps, placeQuests, bookmarkers] = await Promise.all([
      places.findPlace(pid),
      stamps.findPlaceStamps(pid),
      quests.findPlaceQuests(pid),
      places.findBookmarkers(pid),
    ]);
    return { place, stamps: placeStamps, quests: placeQuests, bookmarkers };
  });

  if (remote.loading && local.loading) return <Loading label="Loading place…" />;
  const info = remote.data ?? (local.data?.place ? { ...local.data.place, id: local.data.place._id, website: "", openingHours: "" } : null);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: criteria ? `Results for “${criteria}”` : "Search", href: criteria ? `/search?criteria=${encodeURIComponent(criteria)}` : "/search" },
  ];

  if (!info && !remote.loading && !local.loading)
    return (
      <>
        <Breadcrumbs items={[...crumbs, { label: "Not found" }]} />
        <Panel>
          <ErrorMessage message={remote.error ?? "We couldn't find that place."} onRetry={remote.reload} />
          <p className="mt-3">
            <Link href="/search" className="underline underline-offset-2">
              Search for another place
            </Link>
          </p>
        </Panel>
      </>
    );
  if (!info) return <Loading label="Loading place…" />;

  const localData = local.data;
  const place = localData?.place;
  const firstFinder = localData?.stamps.find((s) => s.firstFinder);
  const average = localData?.stamps.length ? localData.stamps.reduce((sum, s) => sum + s.rating, 0) / localData.stamps.length : 0;

  return (
    <>
      <Breadcrumbs items={[...crumbs, { label: info.name }]} />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-6">
          <Panel>
            <p className="font-label text-xs uppercase text-wood-light">{kindLabel(info.type, info.category)}</p>
            <h1 className="font-heading text-3xl text-wood-dark sm:text-4xl">{info.name}</h1>
            <p className="mt-1 text-sm text-wood-dark">{info.displayName}</p>
            {wiki.data && (
              <div className="mt-4 flex flex-col gap-4 sm:flex-row">
                {wiki.data.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={wiki.data.image} alt={`Photo of ${info.name}`} className="w-full border-2 border-wood-dark object-cover sm:w-48" />
                )}
                <div className="text-sm">
                  <p>{wiki.data.extract}</p>
                  <a href={wiki.data.url} className="mt-1 inline-block underline underline-offset-2" target="_blank" rel="noreferrer">
                    Read more on Wikipedia
                  </a>
                </div>
              </div>
            )}
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              {info.openingHours && (
                <div>
                  <dt className="font-label text-xs text-wood-dark">Opening hours</dt>
                  <dd>{info.openingHours}</dd>
                </div>
              )}
              {info.website && (
                <div>
                  <dt className="font-label text-xs text-wood-dark">Website</dt>
                  <dd className="truncate">
                    <a href={info.website} className="underline underline-offset-2" target="_blank" rel="noreferrer">
                      {info.website.replace(/^https?:\/\//, "")}
                    </a>
                  </dd>
                </div>
              )}
              <div>
                <dt className="font-label text-xs text-wood-dark">OpenStreetMap id</dt>
                <dd>
                  <a href={`https://www.openstreetmap.org/${{ N: "node", W: "way", R: "relation" }[pid[0]]}/${pid.slice(1)}`} className="underline underline-offset-2" target="_blank" rel="noreferrer">
                    {pid}
                  </a>
                </dd>
              </div>
            </dl>
          </Panel>

          <PlaceMap center={[info.lat, info.lng]} zoom={16} className="h-64 sm:h-80" markers={[{ id: pid, lat: info.lat, lng: info.lng, label: info.name, color: "#f2b705" }]} />

          <section>
            <SectionHeading>Stamps & reviews</SectionHeading>
            <ErrorMessage message={local.error} onRetry={local.reload} />
            {local.loading && !localData ? (
              <Loading />
            ) : localData?.stamps.length ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {localData.stamps.map((s) => (
                  <StampCard key={s._id} stamp={s} showPlace={false} />
                ))}
              </div>
            ) : (
              <EmptyState>Nobody has collected {info.name} yet. The first finder gets +25 points.</EmptyState>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-6">
          {localData && <Actions pid={pid} remote={remote.data} local={localData} onChange={local.reload} />}
          <Panel>
            <SectionHeading>On CityDex</SectionHeading>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt>Collected by</dt>
                <dd className="text-right font-semibold">{plural(place?.collectCount ?? 0, "explorer")}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Average rating</dt>
                <dd className="text-right font-semibold">{average ? `${average.toFixed(1)} / 5` : "No ratings yet"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Bookmarked by</dt>
                <dd className="text-right font-semibold">
                  {formatNumber(localData?.bookmarkers.length ?? 0)} {localData?.bookmarkers.length === 1 ? "person" : "people"}
                </dd>
              </div>
              {firstFinder && (
                <div className="flex justify-between gap-4">
                  <dt>First finder</dt>
                  <dd className="text-right">
                    <Link href={`/profile/${firstFinder.user._id}`} className="font-semibold underline underline-offset-2">
                      @{firstFinder.user.username}
                    </Link>{" "}
                    on {formatDate(firstFinder.createdAt)}
                  </dd>
                </div>
              )}
            </dl>
          </Panel>
          {!!localData?.quests.length && (
            <section>
              <SectionHeading>Quests here</SectionHeading>
              <div className="space-y-4">
                {localData.quests.map((q) => (
                  <QuestCard key={q._id} quest={q} />
                ))}
              </div>
            </section>
          )}
          {!!localData?.bookmarkers.length && (
            <section>
              <SectionHeading>Want to go</SectionHeading>
              <ul className="space-y-2">
                {localData.bookmarkers.map((u) => (
                  <li key={u._id}>
                    <UserCard user={u} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

export default function DetailsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <DetailsContent />
    </Suspense>
  );
}
