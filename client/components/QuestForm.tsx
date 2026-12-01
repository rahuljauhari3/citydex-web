"use client";
import { useState, type FormEvent } from "react";
import { toDateInput } from "@/lib/format";
import { errorMessage } from "@/lib/http";
import type { QuestInput } from "@/services/quests";
import { TextAreaField, TextField } from "./forms";
import { buttonClass, ErrorMessage, secondaryButtonClass } from "./ui";

const today = () => toDateInput(new Date());
const inTwoWeeks = () => toDateInput(new Date(Date.now() + 14 * 86400000));

/** Create or edit a quest (curators). */
export default function QuestForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: QuestInput;
  submitLabel: string;
  onSubmit: (quest: QuestInput) => Promise<void>;
  onCancel?: () => void;
}) {
  const [quest, setQuest] = useState<QuestInput>(
    initial ?? { title: "", description: "", startsOn: today(), endsOn: inTwoWeeks() },
  );
  const [errors, setErrors] = useState<Partial<Record<keyof QuestInput | "form", string>>>({});
  const [busy, setBusy] = useState(false);
  const set = (key: keyof QuestInput) => (e: { target: { value: string } }) => setQuest({ ...quest, [key]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (!quest.title.trim()) found.title = "Give the quest a title";
    if (!quest.startsOn) found.startsOn = "Pick a start date";
    if (!quest.endsOn) found.endsOn = "Pick an end date";
    if (quest.startsOn && quest.endsOn && quest.endsOn < quest.startsOn) found.endsOn = "End date must be on or after the start date";
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await onSubmit({ ...quest, title: quest.title.trim(), description: quest.description.trim() });
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <ErrorMessage message={errors.form} />
      <TextField label="Quest title" placeholder="e.g. Common Loop Week" maxLength={80} value={quest.title} onChange={set("title")} error={errors.title} />
      <TextAreaField label="Description (optional)" placeholder="Tell explorers what to look for" maxLength={500} value={quest.description} onChange={set("description")} />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Starts on" type="date" value={quest.startsOn} onChange={set("startsOn")} error={errors.startsOn} />
        <TextField label="Ends on" type="date" value={quest.endsOn} min={quest.startsOn} onChange={set("endsOn")} error={errors.endsOn} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={buttonClass} disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className={secondaryButtonClass} onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
