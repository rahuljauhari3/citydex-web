import axios from "axios";

export type WikiSummary = { extract: string; image: string | null; url: string };

/** Remote API: Wikipedia page summaries, for places whose OSM data links an article ("en:Boston Common"). */
export async function wikipediaSummary(tag: string): Promise<WikiSummary | null> {
  const match = /^([a-z-]{2,12}):(.+)$/.exec(tag);
  if (!match) return null;
  const [, lang, title] = match;
  const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`;
  try {
    const { data } = await axios.get(url, { timeout: 15000 });
    return {
      extract: data.extract ?? "",
      image: data.thumbnail?.source ?? null,
      url: data.content_urls?.desktop?.page ?? `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`,
    };
  } catch {
    return null;
  }
}
