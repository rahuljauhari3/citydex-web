"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { loginHref, ROLE_LABELS } from "@/lib/format";
import { useAccountStore } from "@/stores/accountStore";
import type { Role, User } from "@/types";
import { buttonClass, Loading, Panel, PageTitle, secondaryButtonClass } from "./ui";

/** Renders children only for a signed-in user (optionally with one of the given roles). */
export default function RequireRole({ roles, title, children }: { roles?: Role[]; title: string; children: (user: User) => ReactNode }) {
  const pathname = usePathname();
  const { currentUser, loaded } = useAccountStore();
  if (!loaded) return <Loading />;
  if (!currentUser)
    return (
      <div className="mx-auto max-w-lg">
        <PageTitle>{title}</PageTitle>
        <Panel>
          <p className="mb-4">You need to sign in to see this page.</p>
          <div className="flex flex-wrap gap-2">
            <Link href={loginHref(pathname)} className={buttonClass}>
              Sign in
            </Link>
            <Link href={`/register?next=${encodeURIComponent(pathname)}`} className={secondaryButtonClass}>
              Create an account
            </Link>
          </div>
        </Panel>
      </div>
    );
  if (roles && !roles.includes(currentUser.role))
    return (
      <div className="mx-auto max-w-lg">
        <PageTitle>{title}</PageTitle>
        <Panel>
          <p className="mb-4">
            This page is for {roles.map((r) => ROLE_LABELS[r]).join(" and ")} accounts. You&apos;re signed in as{" "}
            {ROLE_LABELS[currentUser.role].toLowerCase()} @{currentUser.username}.
          </p>
          <Link href="/" className={secondaryButtonClass}>
            Back to home
          </Link>
        </Panel>
      </div>
    );
  return <>{children(currentUser)}</>;
}
