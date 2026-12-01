"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAccountStore } from "@/stores/accountStore";
import type { Role } from "@/types";
import { Avatar, RoleChip } from "./ui";

type NavLink = { href: string; label: string; icon: string; roles?: Role[] };

/** Links shown to everyone, then links that depend on the signed-in role. */
const LINKS: NavLink[] = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/search", label: "Search", icon: "🔎" },
  { href: "/map", label: "Map", icon: "🗺️" },
  { href: "/dex", label: "My Dex", icon: "📖", roles: ["EXPLORER"] },
  { href: "/curator", label: "My Quests", icon: "📜", roles: ["CURATOR"] },
  { href: "/admin", label: "Admin", icon: "🛡️", roles: ["ADMIN"] },
  { href: "/profile", label: "Profile", icon: "👤" },
];

export default function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, loaded, signout } = useAccountStore();
  const [open, setOpen] = useState(false);
  const links = LINKS.filter((l) => !l.roles || (currentUser && l.roles.includes(currentUser.role)));
  // "/profile/{id}" is someone else's profile, so only "/profile" itself marks the Profile link.
  const isActive = (href: string) =>
    href === "/" || href === "/profile" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const handleSignout = async () => {
    await signout();
    setOpen(false);
    router.push("/");
  };

  const linkList = (mobile: boolean) =>
    links.map((link) => (
      <li key={link.href}>
        <Link
          href={link.href}
          onClick={() => setOpen(false)}
          aria-current={isActive(link.href) ? "page" : undefined}
          className={`flex min-h-11 items-center gap-2 px-3 font-label text-sm ${mobile ? "w-full" : ""} ${
            isActive(link.href) ? "bg-parchment text-wood-dark" : "text-parchment hover:bg-wood-light"
          }`}
        >
          <span aria-hidden="true">{link.icon}</span>
          {link.label}
        </Link>
      </li>
    ));

  const account = !loaded ? null : currentUser ? (
    <div className="flex flex-wrap items-center gap-3">
      <Link href="/profile" className="flex min-h-11 items-center gap-2 text-parchment hover:underline" aria-label={`Signed in as ${currentUser.username}. View your profile`}>
        <Avatar emoji={currentUser.avatar} size="sm" />
        <span className="font-semibold">@{currentUser.username}</span>
        <RoleChip role={currentUser.role} />
      </Link>
      <button type="button" onClick={handleSignout} className="min-h-11 border-2 border-parchment px-3 font-label text-xs text-parchment hover:bg-parchment hover:text-wood-dark">
        Sign out
      </button>
    </div>
  ) : (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={`/login?next=${encodeURIComponent(pathname)}`} onClick={() => setOpen(false)} className="flex min-h-11 items-center border-2 border-parchment px-3 font-label text-xs text-parchment hover:bg-parchment hover:text-wood-dark">
        Sign in
      </Link>
      <Link href="/register" onClick={() => setOpen(false)} className="flex min-h-11 items-center bg-parchment px-3 font-label text-xs text-wood-dark hover:bg-paper">
        Register
      </Link>
    </div>
  );

  return (
    <header className="sticky top-0 z-[1100] border-b-4 border-ink bg-wood-dark">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-heading text-2xl text-parchment" aria-label="CityDex home">
          <span aria-hidden="true">📍</span>CityDex
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">{linkList(false)}</ul>
        </nav>
        <div className="hidden lg:block">{account}</div>
        <button
          type="button"
          className="min-h-11 min-w-11 border-2 border-parchment px-3 font-label text-xs text-parchment lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <div id="mobile-menu" className="border-t-2 border-wood-light px-4 pb-4 lg:hidden">
          <nav aria-label="Main">
            <ul className="flex flex-col gap-1 py-2">{linkList(true)}</ul>
          </nav>
          {account}
        </div>
      )}
    </header>
  );
}
