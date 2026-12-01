import type { Metadata } from "next";
import { Breadcrumbs, Panel, PageTitle } from "@/components/ui";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "About & team" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About & team" }]} />
      <PageTitle subtitle={SITE.course}>About CityDex</PageTitle>
      <Panel>
        <h2 className="mb-2 font-heading text-xl text-wood-dark">Team: {SITE.groupName}</h2>
        <ul className="space-y-1">
          {SITE.team.map((m) => (
            <li key={m.name}>
              <strong>{m.name}</strong> · {m.section}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel>
        <h2 className="mb-2 font-heading text-xl text-wood-dark">Source code</h2>
        <ul className="space-y-1">
          {SITE.repositories.map((r) => (
            <li key={r.url}>
              {r.label}:{" "}
              <a href={r.url} className="break-all underline underline-offset-2">
                {r.url}
              </a>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel>
        <h2 className="mb-2 font-heading text-xl text-wood-dark">How it works</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Explorers</strong> search real places, collect them as stamps with a rating and note, bookmark places and follow each other.</li>
          <li><strong>Curators</strong> represent an organization and publish quests at places. Stamps collected during a quest earn 1.5× points.</li>
          <li><strong>Admins</strong> change roles, verify curators and remove stamps.</li>
          <li>Place search and details come from the OpenStreetMap Nominatim API, with descriptions from Wikipedia.</li>
          <li>Built with Next.js, React, Tailwind CSS and Zustand on the client, and Node.js, Express and MongoDB (Mongoose) on the server.</li>
        </ul>
      </Panel>
    </div>
  );
}
