import { http, isStatus } from "@/lib/http";
import type { Place, RemotePlace, UserSummary } from "@/types";

export const findPlaces = async (params: { sort?: "popular" | "recent"; limit?: number } = {}) =>
  (await http.get<Place[]>("/api/places", { params })).data;

/** Local data for remote search results (how many explorers collected each). */
export const findPlacesByIds = async (ids: string[]) =>
  ids.length ? (await http.get<Place[]>("/api/places", { params: { ids: ids.join(","), limit: ids.length } })).data : [];

/** The local copy of a place, or null if nobody has saved it yet. */
export async function findPlace(pid: string): Promise<Place | null> {
  try {
    return (await http.get<Place>(`/api/places/${pid}`)).data;
  } catch (error) {
    if (isStatus(error, 404)) return null;
    throw error;
  }
}

/** Saves the remote API's data locally so it can be stamped, bookmarked or given a quest. */
export const savePlace = async (place: RemotePlace) =>
  (
    await http.put<Place>(`/api/places/${place.id}`, {
      name: place.name,
      displayName: place.displayName,
      category: place.category,
      type: place.type,
      lat: place.lat,
      lng: place.lng,
      neighborhood: place.neighborhood,
      city: place.city,
      wikipedia: place.wikipedia,
    })
  ).data;

export const findBookmarks = async (uid: string) => (await http.get<Place[]>(`/api/users/${uid}/bookmarks`)).data;

export const findBookmarkers = async (pid: string) =>
  (await http.get<UserSummary[]>(`/api/places/${pid}/bookmarks`)).data;

export const bookmark = async (pid: string) => {
  await http.put(`/api/users/current/bookmarks/${pid}`);
};

export const unbookmark = async (pid: string) => {
  await http.delete(`/api/users/current/bookmarks/${pid}`);
};
