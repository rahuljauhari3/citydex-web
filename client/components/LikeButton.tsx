"use client";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { loginHref } from "@/lib/format";
import { useAccountStore } from "@/stores/accountStore";
import * as client from "@/services/stamps";
import type { Stamp } from "@/types";

/** High-five a stamp. Anonymous visitors are sent to sign in first. */
export default function LikeButton({ stamp }: { stamp: Pick<Stamp, "_id" | "likes" | "liked"> }) {
  const router = useRouter();
  const pathname = usePathname();
  const currentUser = useAccountStore((s) => s.currentUser);
  const [state, setState] = useState({ liked: stamp.liked, likes: stamp.likes });
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (!currentUser) return router.push(loginHref(pathname));
    setBusy(true);
    try {
      setState(state.liked ? await client.unlike(stamp._id) : await client.like(stamp._id));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={state.liked}
      aria-label={`${state.liked ? "Remove high five" : "High five"} (${state.likes})`}
      className={`flex min-h-11 min-w-11 items-center justify-center gap-1 border-2 px-2 font-label text-xs ${
        state.liked ? "border-wood-dark bg-wood-dark text-parchment" : "border-wood-dark bg-paper text-wood-dark hover:bg-parchment"
      }`}
    >
      <span aria-hidden="true">🙌</span>
      <span className="tabular-nums">{state.likes}</span>
    </button>
  );
}
