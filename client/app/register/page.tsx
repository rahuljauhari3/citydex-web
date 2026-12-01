"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { PasswordField, TextField } from "@/components/forms";
import { buttonClass, ErrorMessage, labelClass, Panel, PageTitle } from "@/components/ui";
import { safeNext } from "@/lib/format";
import { errorMessage } from "@/lib/http";
import { useAccountStore } from "@/stores/accountStore";
import type { Role } from "@/types";

const ROLE_OPTIONS: { role: Role; title: string; description: string }[] = [
  { role: "EXPLORER", title: "Explorer", description: "Collect places as stamps, rate them and build your Dex." },
  { role: "CURATOR", title: "Curator", description: "Represent an organization and post quests that send explorers to places." },
];

type Form = {
  role: Role;
  username: string;
  password: string;
  email: string;
  firstName: string;
  lastName: string;
  homeNeighborhood: string;
  organization: string;
  website: string;
};

function validate(form: Form) {
  const errors: Partial<Record<keyof Form, string>> = {};
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(form.username)) errors.username = "Use 3–20 letters, numbers or underscores";
  if (form.password.length < 6) errors.password = "Use at least 6 characters";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = "Enter a valid email address";
  if (form.role === "CURATOR" && !form.organization.trim()) errors.organization = "Curators need an organization name";
  if (form.website && !/^https?:\/\/\S+$/.test(form.website)) errors.website = "Start the website with http:// or https://";
  return errors;
}

function RegisterForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const signup = useAccountStore((s) => s.signup);
  const [form, setForm] = useState<Form>({
    role: "EXPLORER", username: "", password: "", email: "", firstName: "", lastName: "",
    homeNeighborhood: "", organization: "", website: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Form | "form", string>>>({});
  const [busy, setBusy] = useState(false);
  const field = (key: keyof Form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
    error: errors[key],
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    const { homeNeighborhood, organization, website, ...common } = form;
    const roleFields = form.role === "EXPLORER" ? { homeNeighborhood } : { organization, website };
    try {
      await signup({ ...common, ...roleFields });
      router.replace(next === "/" ? "/profile" : next);
    } catch (error) {
      setErrors({ form: errorMessage(error) });
      setBusy(false);
    }
  };

  return (
    <Panel>
      <form onSubmit={submit} noValidate className="space-y-5">
        <ErrorMessage message={errors.form} />
        <fieldset>
          <legend className={labelClass}>I want to join as</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {ROLE_OPTIONS.map((option) => (
              <label
                key={option.role}
                className={`flex cursor-pointer gap-3 border-2 p-3 ${form.role === option.role ? "border-wood-dark bg-parchment" : "border-wood-light bg-paper"}`}
              >
                <input
                  type="radio"
                  name="role"
                  value={option.role}
                  checked={form.role === option.role}
                  onChange={() => setForm({ ...form, role: option.role })}
                  className="mt-1 h-5 w-5 accent-wood-dark"
                />
                <span>
                  <span className="block font-semibold">{option.title}</span>
                  <span className="block text-sm text-wood-dark">{option.description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Username" name="username" autoComplete="username" placeholder="e.g. maya_walks" hint="This can't be changed later." {...field("username")} />
          <PasswordField label="Password" name="password" autoComplete="new-password" placeholder="At least 6 characters" {...field("password")} />
          <TextField label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" hint="Only you and admins can see it." {...field("email")} />
          <div className="hidden sm:block" />
          <TextField label="First name" name="firstName" autoComplete="given-name" placeholder="Maya" {...field("firstName")} />
          <TextField label="Last name" name="lastName" autoComplete="family-name" placeholder="Chen" {...field("lastName")} />
          {form.role === "EXPLORER" ? (
            <TextField label="Home neighborhood (optional)" name="homeNeighborhood" placeholder="e.g. Back Bay" {...field("homeNeighborhood")} />
          ) : (
            <>
              <TextField label="Organization" name="organization" autoComplete="organization" placeholder="e.g. Back Bay Walking Club" {...field("organization")} />
              <TextField label="Website (optional)" name="website" type="url" placeholder="https://example.org" {...field("website")} />
            </>
          )}
        </div>
        <button type="submit" className={`${buttonClass} w-full sm:w-auto`} disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-4 text-sm">
        Already have an account?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </Panel>
  );
}

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle subtitle="Searching and browsing are open to everyone. An account lets you collect, bookmark, follow and run quests.">
        Create your account
      </PageTitle>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
