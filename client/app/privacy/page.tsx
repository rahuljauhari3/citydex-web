import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, Panel, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Privacy policy" };

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "What we collect",
    body: [
      "Account details you enter: username, name, email, optional phone, bio, avatar, and role-specific fields (home neighborhood and weekly goal for explorers, organization and website for curators).",
      "What you post: stamps (place, rating, note), bookmarks, follows, high fives and quests.",
      "Places you save: name, category and approximate coordinates copied from OpenStreetMap. We never record your own location.",
    ],
  },
  {
    title: "Who can see it",
    body: [
      "Your username, name, avatar, bio, role, stamps, bookmarks, follows and quests are public, including to visitors who aren't signed in.",
      "Your email and phone are private. Only you and CityDex admins can see them.",
      "Passwords are stored as salted bcrypt hashes and are never shown to anyone.",
    ],
  },
  {
    title: "Cookies and storage",
    body: [
      "We use one session cookie to keep you signed in. It is HTTP-only and expires after 7 days.",
      "Your browser's local storage remembers that you've seen this policy. We don't use advertising or tracking cookies.",
    ],
  },
  {
    title: "Third-party services",
    body: [
      "Searches and place details are sent from your browser to OpenStreetMap Nominatim, and place descriptions come from Wikipedia. Map tiles load from OpenStreetMap. Those services see your IP address and what you searched, under their own privacy policies.",
    ],
  },
  {
    title: "Your choices",
    body: [
      "You can edit your profile at any time, and delete your account from your profile. Deleting it removes your stamps, bookmarks, follows, high fives and quests.",
      "CityDex is a student project for a web development course. Don't post anything you wouldn't want public.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Privacy policy" }]} />
      <PageTitle subtitle="Last updated Nov 30, 2026">Privacy policy</PageTitle>
      <Panel className="space-y-6">
        {SECTIONS.map((s) => (
          <section key={s.title}>
            <h2 className="mb-2 font-heading text-xl text-wood-dark">{s.title}</h2>
            <ul className="list-disc space-y-1 pl-5">
              {s.body.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
        <p>
          Questions? See the <Link href="/about" className="underline underline-offset-2">About page</Link> for who runs CityDex.
        </p>
      </Panel>
    </div>
  );
}
