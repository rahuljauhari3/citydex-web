"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CardGrid, PlaceCard, QuestCard, StampCard, UserCard } from "@/components/cards";
import { buttonClass, EmptyState, ErrorMessage, inputClass, Loading, Panel, SectionHeading, secondaryButtonClass } from "@/components/ui";
import { formatDate, formatNumber, plural } from "@/lib/format";
import { SITE } from "@/lib/site";
import { useAsync } from "@/lib/useAsync";
import { findPlaces } from "@/services/places";
import { findAdminStats, findActiveQuests, findCuratorQuests } from "@/services/quests";
import { findFeed, findRecentStamps, findUserStamps } from "@/services/stamps";
import { findUsers } from "@/services/users";
import { useAccountStore } from "@/stores/accountStore";
import type { User } from "@/types";

function SearchBox() {
  const router = useRouter();
  const [criteria, setCriteria] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    router.push(criteria.trim() ? `/search?criteria=${encodeURIComponent(criteria.trim())}` : "/search");
  };
  return (
    <form onSubmit={submit} role="search" className="flex flex-col gap-2 sm:flex-row">
      <label htmlFor="home-search" className="sr-only">
        Search for a place
      </label>
      <input id="home-search" className={inputClass} placeholder="Search a place, e.g. “Boston Public Garden”" value={criteria} onChange={(e) => setCriteria(e.target.value)} />
      <button type="submit" className={`${buttonClass} shrink-0`}>
        Search
      </button>
    </form>
  );
}

function Hero({ user }: { user: User | null }) {
  return (
    <Panel className="mb-8">
      <div className="grid gap-6 md:grid-cols-[3fr_2fr] md:items-center">
        <div>
          <p className="font-label text-xs uppercase text-wood-light">Your city is a collection</p>
          <h1 className="mt-1 font-heading text-3xl text-wood-dark sm:text-5xl">
            {user ? `Welcome back, ${user.firstName || user.username}!` : "Collect your city, one place at a time."}
          </h1>
          <p className="mt-3 max-w-prose">
            Search any real place from OpenStreetMap: parks, murals, museums, bakeries. Visit it, collect it as a stamp with a
            rating and a note, and see what other explorers found there. Curators post quests that are worth 1.5× points.
          </p>
          <p className="mt-3 text-sm">
            A {SITE.course.split(" · ")[0]} final project by team {SITE.groupName} ({SITE.team.map((m) => m.name).join(" and ")}).{" "}
            <Link href="/about" className="font-semibold underline underline-offset-2">
              Team, sections & source code
            </Link>
          </p>
        </div>
        <div className="space-y-3">
          <SearchBox />
          {!user && (
            <div className="flex flex-wrap gap-2">
              <Link href="/register" className={buttonClass}>
                Create an account
              </Link>
              <Link href="/login" className={secondaryButtonClass}>
                Sign in
              </Link>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

function ExplorerHome({ user }: { user: User }) {
  const mine = useAsync(`mine-${user._id}`, async () => {
    const stamps = await findUserStamps(user._id, 50);
    const weekAgo = Date.now() - 7 * 86400000;
    return { stamps, thisWeek: stamps.filter((s) => new Date(s.createdAt).getTime() >= weekAgo).length };
  });
  const feed = useAsync(`feed-${user._id}`, () => findFeed(6));
  const thisWeek = mine.data?.thisWeek ?? 0;
  const goal = user.weeklyGoal ?? 3;
  const percent = Math.min(100, Math.round((thisWeek / goal) * 100));
  return (
    <div className="mb-10 space-y-8">
      <Panel>
        <SectionHeading action={<Link href="/dex" className="text-sm underline underline-offset-2">Open my Dex →</Link>}>This week</SectionHeading>
        <p>
          {thisWeek >= goal ? "Goal reached! " : ""}
          <strong>{formatNumber(thisWeek)}</strong> of {plural(goal, "new place")} collected in the last 7 days.
        </p>
        <div className="mt-2 h-4 w-full border-2 border-wood-dark bg-parchment" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={thisWeek} aria-label="Weekly goal">
          <div className="h-full bg-grass" style={{ width: `${percent}%` }} />
        </div>
      </Panel>
      <section>
        <SectionHeading>Your latest stamps</SectionHeading>
        <ErrorMessage message={mine.error} onRetry={mine.reload} />
        {mine.loading ? <Loading /> : mine.data?.stamps.length ? (
          <CardGrid>{mine.data.stamps.slice(0, 3).map((s) => <StampCard key={s._id} stamp={s} showUser={false} />)}</CardGrid>
        ) : (
          <EmptyState>
            You haven&apos;t collected anything yet. <Link href="/search" className="underline">Search for a place</Link> to collect your first stamp.
          </EmptyState>
        )}
      </section>
      <section>
        <SectionHeading>From people you follow</SectionHeading>
        <ErrorMessage message={feed.error} onRetry={feed.reload} />
        {feed.loading ? <Loading /> : feed.data?.length ? (
          <CardGrid>{feed.data.map((s) => <StampCard key={s._id} stamp={s} />)}</CardGrid>
        ) : (
          <EmptyState>Follow other explorers from their profiles to see their stamps here.</EmptyState>
        )}
      </section>
    </div>
  );
}

function CuratorHome({ user }: { user: User }) {
  const quests = useAsync(`quests-${user._id}`, () => findCuratorQuests(user._id));
  const total = quests.data?.reduce((sum, q) => sum + q.completions, 0) ?? 0;
  return (
    <section className="mb-10">
      <SectionHeading action={<Link href="/curator" className="text-sm underline underline-offset-2">Manage quests →</Link>}>
        Your quests
      </SectionHeading>
      <ErrorMessage message={quests.error} onRetry={quests.reload} />
      {quests.loading ? <Loading /> : quests.data?.length ? (
        <>
          <p className="mb-3">
            Explorers completed your quests <strong>{plural(total, "time")}</strong>.
          </p>
          <CardGrid>{quests.data.slice(0, 3).map((q) => <QuestCard key={q._id} quest={q} />)}</CardGrid>
        </>
      ) : (
        <EmptyState>
          No quests yet. <Link href="/search" className="underline">Find a place</Link> and add a quest from its details page.
        </EmptyState>
      )}
    </section>
  );
}

function AdminHome() {
  const stats = useAsync("admin-stats", findAdminStats);
  const rows = stats.data
    ? [
        ["Explorers", stats.data.users.EXPLORER ?? 0],
        ["Curators", stats.data.users.CURATOR ?? 0],
        ["Admins", stats.data.users.ADMIN ?? 0],
        ["Stamps", stats.data.stamps],
        ["Quests", stats.data.quests],
        ["Places saved", stats.data.places],
      ]
    : [];
  return (
    <section className="mb-10">
      <SectionHeading action={<Link href="/admin" className="text-sm underline underline-offset-2">Open admin →</Link>}>CityDex at a glance</SectionHeading>
      <ErrorMessage message={stats.error} onRetry={stats.reload} />
      {stats.loading ? <Loading /> : (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {rows.map(([label, value]) => (
            <div key={label} className="border-2 border-wood-dark bg-paper p-3">
              <dt className="font-label text-xs text-wood-dark">{label}</dt>
              <dd className="text-right font-heading text-2xl tabular-nums">{formatNumber(Number(value))}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function Community() {
  const stamps = useAsync("recent-stamps", () => findRecentStamps(6));
  const quests = useAsync("active-quests", () => findActiveQuests(3));
  const places = useAsync("popular-places", () => findPlaces({ sort: "popular", limit: 6 }));
  const members = useAsync("new-members", () => findUsers({ sort: "newest", limit: 6 }));
  return (
    <div className="space-y-10">
      <section>
        <SectionHeading>Just collected</SectionHeading>
        <ErrorMessage message={stamps.error} onRetry={stamps.reload} />
        {stamps.loading ? <Loading /> : <CardGrid>{stamps.data?.map((s) => <StampCard key={s._id} stamp={s} />)}</CardGrid>}
      </section>
      <section>
        <SectionHeading>Active quests</SectionHeading>
        <ErrorMessage message={quests.error} onRetry={quests.reload} />
        {quests.loading ? <Loading /> : quests.data?.length ? (
          <CardGrid>{quests.data.map((q) => <QuestCard key={q._id} quest={q} />)}</CardGrid>
        ) : (
          <EmptyState>No quests are running right now.</EmptyState>
        )}
      </section>
      <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
        <section>
          <SectionHeading>Popular places</SectionHeading>
          <ErrorMessage message={places.error} onRetry={places.reload} />
          {places.loading ? <Loading /> : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {places.data?.map((p) => (
                <PlaceCard key={p._id} place={p} href={`/details/${p._id}`} extra={<span>Collected by {plural(p.collectCount, "explorer")}</span>} />
              ))}
            </div>
          )}
        </section>
        <section>
          <SectionHeading>Newest members</SectionHeading>
          <ErrorMessage message={members.error} onRetry={members.reload} />
          {members.loading ? <Loading /> : (
            <ul className="space-y-2">
              {members.data?.map((u) => (
                <li key={u._id}>
                  <UserCard user={u} note={`joined ${formatDate(u.createdAt)}`} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { currentUser, loaded } = useAccountStore();
  return (
    <>
      <Hero user={currentUser} />
      {loaded && currentUser?.role === "EXPLORER" && <ExplorerHome user={currentUser} />}
      {loaded && currentUser?.role === "CURATOR" && <CuratorHome user={currentUser} />}
      {loaded && currentUser?.role === "ADMIN" && <AdminHome />}
      <Community />
    </>
  );
}
