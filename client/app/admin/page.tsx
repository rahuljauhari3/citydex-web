"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import RequireRole from "@/components/RequireRole";
import {
  Avatar,
  buttonClass,
  dangerButtonClass,
  EmptyState,
  ErrorMessage,
  inputClass,
  labelClass,
  Loading,
  Panel,
  PageTitle,
  RarityBadge,
  SectionHeading,
  SuccessMessage,
} from "@/components/ui";
import { formatDate, formatNumber, fullName, ROLE_LABELS } from "@/lib/format";
import { errorMessage } from "@/lib/http";
import { useAsync } from "@/lib/useAsync";
import { findAdminStats } from "@/services/quests";
import { deleteStamp, findRecentStamps } from "@/services/stamps";
import * as users from "@/services/users";
import type { Role, User } from "@/types";

const ROLES: Role[] = ["EXPLORER", "CURATOR", "ADMIN"];

function UserRow({ user, me, onChanged, onError }: { user: User; me: User; onChanged: (msg: string) => void; onError: (msg: string) => void }) {
  const [busy, setBusy] = useState(false);
  const act = async (action: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    try {
      await action();
      onChanged(msg);
    } catch (e) {
      onError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const self = user._id === me._id;
  return (
    <li className="flex flex-col gap-3 border-2 border-wood-dark bg-paper p-3 md:flex-row md:items-center">
      <Link href={`/profile/${user._id}`} className="flex min-w-0 flex-1 items-center gap-3 hover:underline">
        <Avatar emoji={user.avatar} size="sm" />
        <span className="min-w-0">
          <span className="block truncate font-semibold">{fullName(user)} (@{user.username})</span>
          <span className="block truncate text-sm text-wood-dark">
            {user.email} · joined {formatDate(user.createdAt)}
          </span>
        </span>
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="font-label text-xs">Role</span>
          <select
            className="min-h-11 border-2 border-wood-dark bg-paper px-2"
            value={user.role}
            disabled={busy || self}
            onChange={(e) => act(() => users.updateRole(user._id, e.target.value as Role), `@${user.username} is now ${ROLE_LABELS[e.target.value as Role].toLowerCase()}`)}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        {user.role === "CURATOR" && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-5 w-5 accent-wood-dark"
              checked={!!user.verified}
              disabled={busy}
              onChange={(e) => act(() => users.setVerified(user._id, e.target.checked), `@${user.username} ${e.target.checked ? "verified" : "unverified"}`)}
            />
            Verified
          </label>
        )}
        {!self && (
          <button
            type="button"
            className={dangerButtonClass}
            disabled={busy}
            onClick={() => confirm(`Delete @${user.username} and everything they posted?`) && act(() => users.deleteUser(user._id), `Deleted @${user.username}`)}
          >
            Delete
          </button>
        )}
      </div>
    </li>
  );
}

function AdminDashboard({ me }: { me: User }) {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const role = (params.get("role") as Role | null) ?? undefined;
  const [draft, setDraft] = useState(q);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const stats = useAsync("admin-stats", findAdminStats);
  const list = useAsync(`admin-users:${q}:${role ?? ""}`, () => users.findUsers({ q: q || undefined, role, limit: 100 }));
  const recent = useAsync("admin-stamps", () => findRecentStamps(10));

  const changed = (msg: string) => {
    setError("");
    setMessage(msg);
    list.reload();
    stats.reload();
    recent.reload();
  };
  const search = (e: FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (draft.trim()) next.set("q", draft.trim());
    if (role) next.set("role", role);
    router.replace(`/admin${next.size ? `?${next}` : ""}`);
  };
  const statRows = stats.data
    ? [
        ["Explorers", stats.data.users.EXPLORER ?? 0],
        ["Curators", stats.data.users.CURATOR ?? 0],
        ["Admins", stats.data.users.ADMIN ?? 0],
        ["Places saved", stats.data.places],
        ["Stamps", stats.data.stamps],
        ["Quests", stats.data.quests],
        ["Follows", stats.data.follows],
        ["Bookmarks", stats.data.bookmarks],
      ]
    : [];

  return (
    <>
      <PageTitle subtitle="Manage roles, verify curators and moderate stamps.">Admin</PageTitle>
      <SuccessMessage message={message} />
      <ErrorMessage message={error} />
      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_2fr]">
        <Panel className="h-fit">
          <SectionHeading>Totals</SectionHeading>
          <ErrorMessage message={stats.error} onRetry={stats.reload} />
          <table className="w-full text-sm">
            <caption className="sr-only">CityDex totals</caption>
            <tbody>
              {statRows.map(([label, value]) => (
                <tr key={label} className="border-b border-wood-light/40 last:border-0">
                  <th scope="row" className="py-1.5 text-left font-normal">{label}</th>
                  <td className="py-1.5 text-right font-semibold tabular-nums">{formatNumber(Number(value))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <section>
          <SectionHeading>Users</SectionHeading>
          <form onSubmit={search} className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end" role="search">
            <div className="flex-1">
              <label htmlFor="admin-q" className={labelClass}>Find users</label>
              <input id="admin-q" className={inputClass} placeholder="Name, username or organization" value={draft} onChange={(e) => setDraft(e.target.value)} />
            </div>
            <div>
              <label htmlFor="admin-role" className={labelClass}>Role</label>
              <select
                id="admin-role"
                className={`${inputClass} sm:w-40`}
                value={role ?? ""}
                onChange={(e) => {
                  const next = new URLSearchParams();
                  if (q) next.set("q", q);
                  if (e.target.value) next.set("role", e.target.value);
                  router.replace(`/admin${next.size ? `?${next}` : ""}`);
                }}
              >
                <option value="">All roles</option>
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </div>
            <button type="submit" className={buttonClass}>Search</button>
          </form>
          <ErrorMessage message={list.error} onRetry={list.reload} />
          {list.loading && !list.data ? <Loading /> : list.data?.length ? (
            <ul className="space-y-2">
              {list.data.map((u) => <UserRow key={u._id} user={u} me={me} onChanged={changed} onError={setError} />)}
            </ul>
          ) : (
            <EmptyState>No users match.</EmptyState>
          )}
        </section>
      </div>
      <section className="mt-8">
        <SectionHeading>Recent stamps</SectionHeading>
        <ErrorMessage message={recent.error} onRetry={recent.reload} />
        {recent.loading && !recent.data ? <Loading /> : (
          <ul className="space-y-2">
            {recent.data?.map((s) => (
              <li key={s._id} className="flex flex-col gap-2 border-2 border-wood-dark bg-paper p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 text-sm">
                  <RarityBadge rarity={s.rarity} />{" "}
                  <Link href={`/profile/${s.user._id}`} className="font-semibold underline underline-offset-2">@{s.user.username}</Link> collected{" "}
                  <Link href={`/details/${s.place._id}`} className="underline underline-offset-2">{s.place.name}</Link> on {formatDate(s.createdAt)}
                  {s.note && <span className="block truncate text-wood-dark">“{s.note}”</span>}
                </div>
                <button
                  type="button"
                  className={dangerButtonClass}
                  onClick={async () => {
                    if (!confirm(`Remove @${s.user.username}'s stamp at ${s.place.name}?`)) return;
                    try {
                      await deleteStamp(s._id);
                      changed("Stamp removed");
                    } catch (e) {
                      setError(errorMessage(e));
                    }
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function AdminPage() {
  return (
    <RequireRole title="Admin" roles={["ADMIN"]}>
      {(me) => (
        <Suspense fallback={<Loading />}>
          <AdminDashboard me={me} />
        </Suspense>
      )}
    </RequireRole>
  );
}
