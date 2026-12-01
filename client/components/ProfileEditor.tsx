"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ROLE_LABELS } from "@/lib/format";
import { errorMessage } from "@/lib/http";
import { AVATARS } from "@/lib/site";
import { deleteUser } from "@/services/users";
import { useAccountStore } from "@/stores/accountStore";
import type { User } from "@/types";
import { PasswordField, TextAreaField, TextField } from "./forms";
import { buttonClass, dangerButtonClass, ErrorMessage, labelClass, secondaryButtonClass } from "./ui";

type Draft = Required<Pick<User, "firstName" | "lastName" | "email" | "phone" | "bio" | "avatar">> & {
  homeNeighborhood: string;
  weeklyGoal: string;
  organization: string;
  website: string;
  password: string;
};

export default function ProfileEditor({ user, onDone }: { user: User; onDone: (message?: string) => void }) {
  const router = useRouter();
  const { updateProfile, setCurrentUser } = useAccountStore();
  const [draft, setDraft] = useState<Draft>({
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email ?? "",
    phone: user.phone ?? "",
    bio: user.bio,
    avatar: user.avatar,
    homeNeighborhood: user.homeNeighborhood ?? "",
    weeklyGoal: String(user.weeklyGoal ?? 3),
    organization: user.organization ?? "",
    website: user.website ?? "",
    password: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Draft | "form", string>>>({});
  const [busy, setBusy] = useState(false);
  const field = (key: keyof Draft) => ({
    value: draft[key],
    onChange: (e: { target: { value: string } }) => setDraft({ ...draft, [key]: e.target.value }),
    error: errors[key],
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) found.email = "Enter a valid email address";
    if (draft.phone && !/^[0-9+()\-\s]{7,20}$/.test(draft.phone)) found.phone = "Use digits, spaces, +, - or ()";
    if (draft.password && draft.password.length < 6) found.password = "Use at least 6 characters";
    if (user.role === "EXPLORER" && !(Number(draft.weeklyGoal) >= 1 && Number(draft.weeklyGoal) <= 50)) found.weeklyGoal = "Pick 1 to 50 places";
    if (user.role === "CURATOR" && !draft.organization.trim()) found.organization = "Curators need an organization name";
    if (draft.website && !/^https?:\/\/\S+$/.test(draft.website)) found.website = "Start with http:// or https://";
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    const { homeNeighborhood, weeklyGoal, organization, website, password, ...common } = draft;
    const roleFields =
      user.role === "EXPLORER" ? { homeNeighborhood, weeklyGoal: Number(weeklyGoal) } : user.role === "CURATOR" ? { organization, website } : {};
    try {
      await updateProfile({ ...common, ...roleFields, ...(password ? { password } : {}) });
      onDone("Profile saved");
    } catch (error) {
      setErrors({ form: errorMessage(error) });
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm("Delete your account? Your stamps, bookmarks, follows and quests are deleted too. This can't be undone.")) return;
    try {
      await deleteUser(user._id);
      setCurrentUser(null);
      router.push("/");
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <ErrorMessage message={errors.form} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Username" value={`@${user.username}`} disabled hint="Usernames can't be changed." />
        <TextField label="Role" value={ROLE_LABELS[user.role]} disabled hint="Ask an admin to change your role." />
        <TextField label="First name" placeholder="First name" {...field("firstName")} />
        <TextField label="Last name" placeholder="Last name" {...field("lastName")} />
        <TextField label="Email (private)" type="email" placeholder="you@example.com" {...field("email")} />
        <TextField label="Phone (private, optional)" type="tel" placeholder="617-555-0100" {...field("phone")} />
        {user.role === "EXPLORER" && (
          <>
            <TextField label="Home neighborhood" placeholder="e.g. Back Bay" {...field("homeNeighborhood")} />
            <TextField label="Weekly goal (new places)" type="number" min={1} max={50} placeholder="3" {...field("weeklyGoal")} />
          </>
        )}
        {user.role === "CURATOR" && (
          <>
            <TextField label="Organization" placeholder="Organization name" {...field("organization")} />
            <TextField label="Website" type="url" placeholder="https://example.org" {...field("website")} />
          </>
        )}
      </div>
      <TextAreaField label="Bio" placeholder="A line about you" maxLength={280} hint={`${draft.bio.length}/280 characters`} {...field("bio")} />
      <fieldset>
        <legend className={labelClass}>Avatar</legend>
        <div className="flex flex-wrap gap-2">
          {AVATARS.map((emoji) => (
            <label key={emoji} className="cursor-pointer">
              <input type="radio" name="avatar" value={emoji} checked={draft.avatar === emoji} onChange={() => setDraft({ ...draft, avatar: emoji })} className="peer sr-only" />
              <span
                className={`flex h-11 w-11 items-center justify-center border-2 text-2xl peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-sky ${
                  draft.avatar === emoji ? "border-wood-dark bg-wood-light" : "border-wood-light bg-paper"
                }`}
              >
                {emoji}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <PasswordField label="New password (optional)" placeholder="Leave blank to keep your password" autoComplete="new-password" {...field("password")} />
      <div className="flex flex-wrap justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={buttonClass} disabled={busy}>
            {busy ? "Saving…" : "Save profile"}
          </button>
          <button type="button" className={secondaryButtonClass} onClick={() => onDone()}>
            Cancel
          </button>
        </div>
        <button type="button" className={dangerButtonClass} onClick={remove}>
          Delete account
        </button>
      </div>
    </form>
  );
}
