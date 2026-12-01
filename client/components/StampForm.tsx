"use client";
import { useState, type FormEvent } from "react";
import { errorMessage } from "@/lib/http";
import { RatingField, TextAreaField } from "./forms";
import { buttonClass, ErrorMessage, secondaryButtonClass } from "./ui";

/** Rating + note form, used to collect a place and to edit a stamp. */
export default function StampForm({
  initial = { rating: 0, note: "" },
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: { rating: number; note: string };
  submitLabel: string;
  onSubmit: (stamp: { rating: number; note: string }) => Promise<void>;
  onCancel?: () => void;
}) {
  const [rating, setRating] = useState(initial.rating);
  const [note, setNote] = useState(initial.note);
  const [errors, setErrors] = useState<{ rating?: string; note?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = {
      rating: rating ? undefined : "Pick a rating from 1 to 5 stars",
      note: note.length > 500 ? "Keep your note under 500 characters" : undefined,
    };
    setErrors(found);
    if (found.rating || found.note) return;
    setBusy(true);
    try {
      await onSubmit({ rating, note: note.trim() });
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <ErrorMessage message={errors.form} />
      <RatingField value={rating} onChange={setRating} error={errors.rating} />
      <TextAreaField
        label="Note (optional)"
        placeholder="What did you find there?"
        value={note}
        maxLength={500}
        onChange={(e) => setNote(e.target.value)}
        error={errors.note}
        hint={`${note.length}/500 characters`}
      />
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
