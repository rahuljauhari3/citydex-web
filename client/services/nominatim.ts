import axios from "axios";
import type { RemotePlace } from "@/types";

/**
 * Remote API: OpenStreetMap Nominatim (https://nominatim.org/release-docs/latest/api/).
 * Called straight from the browser. The usage policy allows about one request
 * per second, so the app only searches when the form is submitted.
 */
const nominatim = axios.create({ baseURL: "https://nominatim.openstreetmap.org", timeout: 20000 });

type NominatimResult = {
  osm_type: "node" | "way" | "relation";
  osm_id: number;
  name: string;
  display_name: string;
  category: string;
  type: string;
  lat: string;
  lon: string;
  address?: Record<string, string>;
  extratags?: Record<string, string> | null;
};

export const PLACE_ID = /^[NWR]\d{1,12}$/;

function toRemotePlace(r: NominatimResult): RemotePlace {
  const a = r.address ?? {};
  const tags = r.extratags ?? {};
  return {
    id: `${r.osm_type[0].toUpperCase()}${r.osm_id}`,
    name: r.name || r.display_name.split(",")[0],
    displayName: r.display_name,
    category: r.category,
    type: r.type,
    lat: Number(r.lat),
    lng: Number(r.lon),
    neighborhood: a.neighbourhood || a.suburb || a.quarter || "",
    city: a.city || a.town || a.village || "",
    wikipedia: tags.wikipedia ?? "",
    website: tags.website || tags["contact:website"] || "",
    openingHours: tags.opening_hours ?? "",
  };
}

export async function searchPlaces(criteria: string): Promise<RemotePlace[]> {
  const { data } = await nominatim.get<NominatimResult[]>("/search", {
    params: { q: criteria, format: "jsonv2", addressdetails: 1, extratags: 1, limit: 24 },
  });
  return data.filter((r) => ["node", "way", "relation"].includes(r.osm_type)).map(toRemotePlace);
}

export async function lookupPlace(id: string): Promise<RemotePlace | null> {
  if (!PLACE_ID.test(id)) return null;
  const { data } = await nominatim.get<NominatimResult[]>("/lookup", {
    params: { osm_ids: id, format: "jsonv2", addressdetails: 1, extratags: 1 },
  });
  return data[0] ? toRemotePlace(data[0]) : null;
}
