"use client";
import { useId, useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { inputClass, labelClass } from "./ui";

type FieldProps = { label: string; error?: string; hint?: string };

function FieldMessages({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  return (
    <>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-wood-dark">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs font-semibold text-berry">
          {error}
        </p>
      )}
    </>
  );
}

const describedBy = (id: string, error?: string, hint?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

export function TextField({ label, error, hint, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input id={id} className={inputClass} aria-invalid={!!error} aria-describedby={describedBy(id, error, hint)} {...props} />
      <FieldMessages id={id} error={error} hint={hint} />
    </div>
  );
}

/** Password input that stays hidden unless the user asks to see it. */
export function PasswordField({ label, error, hint, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="flex">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className={`${inputClass} border-r-0`}
          aria-invalid={!!error}
          aria-describedby={describedBy(id, error, hint)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-controls={id}
          className="min-h-11 shrink-0 border-2 border-wood-dark bg-parchment px-3 font-label text-xs text-wood-dark hover:bg-paper"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      <FieldMessages id={id} error={error} hint={hint} />
    </div>
  );
}

export function TextAreaField({ label, error, hint, ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea id={id} rows={3} className={inputClass} aria-invalid={!!error} aria-describedby={describedBy(id, error, hint)} {...props} />
      <FieldMessages id={id} error={error} hint={hint} />
    </div>
  );
}

/** 1–5 star rating as radio buttons; clicking a star's label selects it. */
export function RatingField({ value, onChange, error }: { value: number; onChange: (n: number) => void; error?: string }) {
  const name = useId();
  return (
    <fieldset>
      <legend className={labelClass}>Your rating</legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer">
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="peer sr-only" />
            <span
              className={`flex h-11 w-11 items-center justify-center border-2 border-wood-dark text-2xl peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-sky ${
                n <= value ? "bg-wood-light text-paper" : "bg-paper text-wood-light"
              }`}
            >
              <span aria-hidden="true">★</span>
              <span className="sr-only">
                {n} star{n === 1 ? "" : "s"}
              </span>
            </span>
          </label>
        ))}
      </div>
      {error && <p className="mt-1 text-xs font-semibold text-berry">{error}</p>}
    </fieldset>
  );
}
