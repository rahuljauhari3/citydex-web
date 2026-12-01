"use client";
import Link from "next/link";
import { useState } from "react";
import { QuestCard, StampCard } from "@/components/cards";
import QuestForm from "@/components/QuestForm";
import RequireRole from "@/components/RequireRole";
import { buttonClass, dangerButtonClass, EmptyState, ErrorMessage, Loading, Panel, PageTitle, secondaryButtonClass, SuccessMessage } from "@/components/ui";
import { formatNumber, toDateInput } from "@/lib/format";
import { errorMessage } from "@/lib/http";
import { useAsync } from "@/lib/useAsync";
import * as quests from "@/services/quests";
import { findQuestStamps } from "@/services/stamps";
import type { Quest, User } from "@/types";

function Completions({ quest }: { quest: Quest }) {
  const stamps = useAsync(`completions:${quest._id}`, () => findQuestStamps(quest._id));
  if (stamps.loading) return <Loading />;
  if (stamps.error) return <ErrorMessage message={stamps.error} onRetry={stamps.reload} />;
  if (!stamps.data?.length) return <EmptyState>No explorer has completed this quest yet.</EmptyState>;
  return <div className="grid gap-4 md:grid-cols-2">{stamps.data.map((s) => <StampCard key={s._id} stamp={s} showPlace={false} />)}</div>;
}

function CuratorDashboard({ user }: { user: User }) {
  const list = useAsync(`curator:${user._id}`, () => quests.findCuratorQuests(user._id));
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const total = list.data?.reduce((s, q) => s + q.completions, 0) ?? 0;

  const remove = async (quest: Quest) => {
    if (!confirm(`Delete “${quest.title}”? Stamps already earned keep their points.`)) return;
    try {
      await quests.deleteQuest(quest._id);
      setMessage("Quest deleted");
      list.reload();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <>
      <PageTitle subtitle={`${user.organization}${user.verified ? " · verified curator" : " · waiting for verification by an admin"}`}>My Quests</PageTitle>
      <Panel className="mb-6">
        <p>
          You have <strong>{formatNumber(list.data?.length ?? 0)}</strong> quests with <strong>{formatNumber(total)}</strong> completions. To start a new quest,
          find a place and open its page.
        </p>
        <Link href="/search" className={`${buttonClass} mt-3`}>
          Find a place for a quest
        </Link>
      </Panel>
      <SuccessMessage message={message} />
      <ErrorMessage message={error || list.error} onRetry={list.error ? list.reload : undefined} />
      {list.loading ? <Loading /> : list.data?.length ? (
        <div className="space-y-6">
          {list.data.map((quest) => (
            <div key={quest._id} className="space-y-3">
              {editing === quest._id ? (
                <Panel>
                  <h2 className="mb-3 font-heading text-xl">Edit “{quest.title}”</h2>
                  <QuestForm
                    initial={{ title: quest.title, description: quest.description, startsOn: toDateInput(quest.startsOn), endsOn: toDateInput(quest.endsOn) }}
                    submitLabel="Save quest"
                    onCancel={() => setEditing(null)}
                    onSubmit={async (q) => {
                      await quests.updateQuest(quest._id, q);
                      setEditing(null);
                      setMessage("Quest saved");
                      list.reload();
                    }}
                  />
                </Panel>
              ) : (
                <QuestCard
                  quest={quest}
                  actions={
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button type="button" className={secondaryButtonClass} aria-expanded={open === quest._id} onClick={() => setOpen(open === quest._id ? null : quest._id)}>
                        {open === quest._id ? "Hide completions" : "Show completions"}
                      </button>
                      <button type="button" className={secondaryButtonClass} onClick={() => { setMessage(""); setEditing(quest._id); }}>
                        Edit
                      </button>
                      <button type="button" className={dangerButtonClass} onClick={() => remove(quest)}>
                        Delete
                      </button>
                    </div>
                  }
                />
              )}
              {open === quest._id && <Completions quest={quest} />}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState>You haven&apos;t published a quest yet.</EmptyState>
      )}
    </>
  );
}

export default function CuratorPage() {
  return (
    <RequireRole title="My Quests" roles={["CURATOR"]}>
      {(user) => <CuratorDashboard user={user} />}
    </RequireRole>
  );
}
