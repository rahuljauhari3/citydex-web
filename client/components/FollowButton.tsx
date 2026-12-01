"use client";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { loginHref } from "@/lib/format";
import { errorMessage } from "@/lib/http";
import * as client from "@/services/users";
import { useAccountStore } from "@/stores/accountStore";
import { buttonClass, secondaryButtonClass } from "./ui";

export default function FollowButton({ userId, following, onChange }: { userId: string; following: boolean; onChange: (following: boolean) => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const currentUser = useAccountStore((s) => s.currentUser);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (currentUser && currentUser._id === userId) return null;

  const toggle = async () => {
    if (!currentUser) return router.push(loginHref(pathname));
    setBusy(true);
    setError("");
    try {
      if (following) await client.unfollow(userId);
      else await client.follow(userId);
      onChange(!following);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <button type="button" onClick={toggle} disabled={busy} className={following ? secondaryButtonClass : buttonClass} aria-pressed={following}>
        {following ? "✓ Following" : currentUser ? "+ Follow" : "Sign in to follow"}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-berry">
          {error}
        </p>
      )}
    </div>
  );
}
