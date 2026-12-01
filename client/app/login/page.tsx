"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { PasswordField, TextField } from "@/components/forms";
import { buttonClass, ErrorMessage, Panel, PageTitle } from "@/components/ui";
import { safeNext } from "@/lib/format";
import { errorMessage } from "@/lib/http";
import { useAccountStore } from "@/stores/accountStore";

function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { signin, currentUser } = useAccountStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ username?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = {
      username: username.trim() ? undefined : "Enter your username",
      password: password ? undefined : "Enter your password",
    };
    setErrors(found);
    if (found.username || found.password) return;
    setBusy(true);
    try {
      await signin({ username: username.trim(), password });
      router.replace(next);
    } catch (error) {
      setErrors({ form: errorMessage(error) });
      setBusy(false);
    }
  };

  if (currentUser)
    return (
      <Panel>
        <p>
          You&apos;re signed in as <strong>@{currentUser.username}</strong>.{" "}
          <Link href={next} className="underline underline-offset-2">
            Continue
          </Link>
        </p>
      </Panel>
    );

  return (
    <Panel>
      <form onSubmit={submit} noValidate className="space-y-4">
        <ErrorMessage message={errors.form} />
        {errors.form && (
          <p className="text-sm">
            Check your username and password, or{" "}
            <Link href="/register" className="underline underline-offset-2">
              create an account
            </Link>
            .
          </p>
        )}
        <TextField
          label="Username"
          name="username"
          autoComplete="username"
          placeholder="e.g. maya"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          error={errors.username}
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <button type="submit" className={`${buttonClass} w-full`} disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="mt-4 text-sm">
        New to CityDex?{" "}
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold underline underline-offset-2">
          Create an account
        </Link>
      </p>
    </Panel>
  );
}

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md">
      <PageTitle subtitle="Sign in with your username to collect places, bookmark them and follow other explorers.">Sign in</PageTitle>
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
