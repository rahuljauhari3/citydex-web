import Link from "next/link";
import { buttonClass, Panel, PageTitle, secondaryButtonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg">
      <PageTitle>Page not found</PageTitle>
      <Panel>
        <p className="mb-4">This page doesn&apos;t exist. It may have moved, or the link has a typo.</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/" className={buttonClass}>Go home</Link>
          <Link href="/search" className={secondaryButtonClass}>Search places</Link>
        </div>
      </Panel>
    </div>
  );
}
