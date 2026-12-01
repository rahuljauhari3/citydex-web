"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { CardGrid, RemotePlaceCard } from "@/components/cards";
import { buttonClass, EmptyState, ErrorMessage, inputClass, labelClass, Loading, Panel, PageTitle } from "@/components/ui";
import { plural } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { searchPlaces } from "@/services/nominatim";
import { findPlacesByIds } from "@/services/places";

const EXAMPLES = ["Boston Public Garden", "museum Boston", "Harvard Square", "bakery North End"];

function SearchForm({ initial }: { initial: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const criteria = draft.trim();
    if (criteria.length < 2) return setError("Type at least 2 characters to search");
    setError("");
    router.push(`/search?criteria=${encodeURIComponent(criteria)}`);
  };
  return (
    <form onSubmit={submit} role="search" noValidate>
      <label htmlFor="search-criteria" className={labelClass}>
        Search places on OpenStreetMap
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="search-criteria"
          className={inputClass}
          placeholder="Try a name, a kind of place or a neighborhood"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? "search-error" : undefined}
        />
        <button type="submit" className={`${buttonClass} shrink-0`}>
          Search
        </button>
      </div>
      {error && (
        <p id="search-error" className="mt-1 text-xs font-semibold text-berry">
          {error}
        </p>
      )}
    </form>
  );
}

function SearchContent() {
  const router = useRouter();
  const criteria = useSearchParams().get("criteria")?.trim() ?? "";
  const results = useAsync(criteria ? `search:${criteria}` : null, async () => {
    const places = await searchPlaces(criteria);
    // Augment the remote results with local data; the search still works if our API is down.
    const local = await findPlacesByIds(places.map((p) => p.id)).catch(() => []);
    return { places, collectors: new Map(local.map((p) => [p._id, p.collectCount])) };
  });

  return (
    <>
      <PageTitle subtitle="Results come live from OpenStreetMap. Open a place to see who collected it and to collect it yourself.">
        {criteria ? `Results for “${criteria}”` : "Search places"}
      </PageTitle>
      <Panel className="mb-6">
        <SearchForm key={criteria} initial={criteria} />
        {!criteria && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span>Try:</span>
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className="min-h-11 border-2 border-wood-dark bg-parchment px-3 hover:bg-paper"
                onClick={() => router.push(`/search?criteria=${encodeURIComponent(example)}`)}
              >
                {example}
              </button>
            ))}
          </div>
        )}
      </Panel>
      {criteria && (
        <section aria-live="polite">
          <ErrorMessage message={results.error && `Search failed: ${results.error}`} onRetry={results.reload} />
          {results.loading ? (
            <Loading label="Searching OpenStreetMap…" />
          ) : results.data && results.data.places.length === 0 ? (
            <EmptyState>No places matched “{criteria}”. Check the spelling or add a city, e.g. “{criteria} Boston”.</EmptyState>
          ) : (
            results.data && (
              <>
                <p className="mb-3 text-sm text-wood-dark">{plural(results.data.places.length, "place")} found</p>
                <CardGrid>
                  {results.data.places.map((place) => (
                    <RemotePlaceCard key={place.id} place={place} criteria={criteria} collectors={results.data?.collectors.get(place.id)} />
                  ))}
                </CardGrid>
              </>
            )
          )}
        </section>
      )}
    </>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<Loading />}>
      <SearchContent />
    </Suspense>
  );
}
