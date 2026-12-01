"use client";
import Link from "next/link";
import { useState } from "react";
import { useAsync } from "@/lib/useAsync";
import { formatDate, formatNumber, fullName } from "@/lib/format";
import { findBookmarks } from "@/services/places";
import { findCuratorQuests } from "@/services/quests";
import { findLikedStamps, findUserStamps } from "@/services/stamps";
import { findFollowers, findFollowing, findStats, findUser } from "@/services/users";
import { useAccountStore } from "@/stores/accountStore";
import { CardGrid, PlaceCard, QuestCard, StampCard, UserCard } from "./cards";
import FollowButton from "./FollowButton";
import ProfileEditor from "./ProfileEditor";
import { Avatar, Breadcrumbs, EmptyState, ErrorMessage, Loading, Panel, RoleChip, SectionHeading, secondaryButtonClass, SuccessMessage } from "./ui";

function Group({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section>
      <SectionHeading>
        {title}
        {count !== undefined && <span className="ml-2 font-body text-base text-wood-dark">({formatNumber(count)})</span>}
      </SectionHeading>
      {children}
    </section>
  );
}

/** A user's profile. Your own shows private details and an editor; others show a follow button. */
export default function ProfileView({ uid }: { uid: string }) {
  const currentUser = useAccountStore((s) => s.currentUser);
  const self = currentUser?._id === uid;
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const user = useAsync(`user:${uid}`, () => findUser(uid));
  const related = useAsync(`related:${uid}`, async () => {
    const [stats, stamps, bookmarks, followers, following, liked] = await Promise.all([
      findStats(uid),
      findUserStamps(uid),
      findBookmarks(uid),
      findFollowers(uid),
      findFollowing(uid),
      findLikedStamps(uid),
    ]);
    return { stats, stamps, bookmarks, followers, following, liked };
  });
  const quests = useAsync(user.data?.role === "CURATOR" ? `quests:${uid}` : null, () => findCuratorQuests(uid));

  if (user.loading) return <Loading label="Loading profile…" />;
  if (user.error || !user.data)
    return (
      <Panel>
        <ErrorMessage message={user.error ?? "Profile not found"} onRetry={user.reload} />
        <p className="mt-3">
          <Link href="/" className="underline underline-offset-2">
            Back to home
          </Link>
        </p>
      </Panel>
    );

  // Your own profile comes from the account store so edits show immediately.
  const profile = self && currentUser ? currentUser : user.data;
  const data = related.data;
  const amFollowing = !!currentUser && !!data?.followers.some((f) => f._id === currentUser._id);
  const stats = data
    ? [
        ["Points", data.stats.points],
        ["Stamps", data.stats.stamps],
        ["Followers", data.stats.followers],
        ["Following", data.stats.following],
      ]
    : [];

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: self ? "Your profile" : `@${profile.username}` }]} />
      <Panel>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <Avatar emoji={profile.avatar} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-3xl text-wood-dark">{fullName(profile)}</h1>
              <RoleChip role={profile.role} />
              {profile.verified && <span className="bg-grass px-2 py-0.5 font-label text-[11px] uppercase text-paper">Verified</span>}
            </div>
            <p className="text-wood-dark">
              @{profile.username} · joined {formatDate(profile.createdAt)}
            </p>
            {profile.bio && <p className="mt-2">{profile.bio}</p>}
            <p className="mt-2 text-sm">
              {profile.homeNeighborhood && <>🏠 {profile.homeNeighborhood} · </>}
              {profile.role === "EXPLORER" && <>Goal: {profile.weeklyGoal} new places a week</>}
              {profile.organization && <>🏛️ {profile.organization}</>}
              {profile.website && (
                <>
                  {" · "}
                  <a href={profile.website} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                    {profile.website.replace(/^https?:\/\//, "")}
                  </a>
                </>
              )}
            </p>
          </div>
          <div className="shrink-0">
            {self ? (
              !editing && (
                <button type="button" className={secondaryButtonClass} onClick={() => { setMessage(""); setEditing(true); }}>
                  Edit profile
                </button>
              )
            ) : (
              data && <FollowButton userId={uid} following={amFollowing} onChange={() => related.reload()} />
            )}
          </div>
        </div>
        {stats.length > 0 && (
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map(([label, value]) => (
              <div key={label} className="border-2 border-wood-dark bg-parchment p-2">
                <dt className="font-label text-xs text-wood-dark">{label}</dt>
                <dd className="text-right font-heading text-2xl tabular-nums">{formatNumber(Number(value))}</dd>
              </div>
            ))}
          </dl>
        )}
      </Panel>

      {self && currentUser && (
        <Panel>
          <SectionHeading>Private details</SectionHeading>
          <SuccessMessage message={message} />
          {editing ? (
            <ProfileEditor
              user={currentUser}
              onDone={(done) => {
                setEditing(false);
                if (done) setMessage(done);
              }}
            />
          ) : (
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-label text-xs text-wood-dark">Email</dt>
                <dd>{currentUser.email}</dd>
              </div>
              <div>
                <dt className="font-label text-xs text-wood-dark">Phone</dt>
                <dd>{currentUser.phone || "Not set"}</dd>
              </div>
              <p className="text-wood-dark sm:col-span-2">Only you and CityDex admins can see these.</p>
            </dl>
          )}
        </Panel>
      )}

      <ErrorMessage message={related.error} onRetry={related.reload} />
      {related.loading && !data && <Loading />}
      {data && (
        <>
          {profile.role === "CURATOR" && (
            <Group title="Quests" count={quests.data?.length}>
              {quests.loading ? <Loading /> : quests.data?.length ? (
                <CardGrid>{quests.data.map((q) => <QuestCard key={q._id} quest={q} />)}</CardGrid>
              ) : (
                <EmptyState>No quests yet.</EmptyState>
              )}
            </Group>
          )}
          {(profile.role === "EXPLORER" || data.stamps.length > 0) && (
            <Group title="Stamps & reviews" count={data.stamps.length}>
              {data.stamps.length ? (
                <CardGrid>{data.stamps.map((s) => <StampCard key={s._id} stamp={s} showUser={false} />)}</CardGrid>
              ) : (
                <EmptyState>{self ? "Search for a place and collect your first stamp." : "No stamps yet."}</EmptyState>
              )}
            </Group>
          )}
          <Group title="Bookmarked places" count={data.bookmarks.length}>
            {data.bookmarks.length ? (
              <CardGrid>
                {data.bookmarks.map((p) => (
                  <PlaceCard key={p._id} place={p} href={`/details/${p._id}`} extra={p.bookmarkedAt && <span>Saved {formatDate(p.bookmarkedAt)}</span>} />
                ))}
              </CardGrid>
            ) : (
              <EmptyState>No bookmarks yet.</EmptyState>
            )}
          </Group>
          <Group title="High fives given" count={data.liked.length}>
            {data.liked.length ? (
              <CardGrid>{data.liked.map((s) => <StampCard key={s._id} stamp={s} />)}</CardGrid>
            ) : (
              <EmptyState>No high fives yet.</EmptyState>
            )}
          </Group>
          <div className="grid gap-8 md:grid-cols-2">
            <Group title="Following" count={data.following.length}>
              {data.following.length ? (
                <ul className="space-y-2">{data.following.map((u) => <li key={u._id}><UserCard user={u} /></li>)}</ul>
              ) : (
                <EmptyState>Not following anyone yet.</EmptyState>
              )}
            </Group>
            <Group title="Followers" count={data.followers.length}>
              {data.followers.length ? (
                <ul className="space-y-2">{data.followers.map((u) => <li key={u._id}><UserCard user={u} /></li>)}</ul>
              ) : (
                <EmptyState>No followers yet.</EmptyState>
              )}
            </Group>
          </div>
        </>
      )}
    </div>
  );
}
