import { http } from "@/lib/http";
import type { Stamp } from "@/types";

export const findRecentStamps = async (limit = 10) => (await http.get<Stamp[]>("/api/stamps", { params: { limit } })).data;

export const findFeed = async (limit = 10) =>
  (await http.get<Stamp[]>("/api/users/current/feed", { params: { limit } })).data;

export const findUserStamps = async (uid: string, limit?: number) =>
  (await http.get<Stamp[]>(`/api/users/${uid}/stamps`, { params: { limit } })).data;

export const findLikedStamps = async (uid: string) => (await http.get<Stamp[]>(`/api/users/${uid}/likes`)).data;

export const findPlaceStamps = async (pid: string) => (await http.get<Stamp[]>(`/api/places/${pid}/stamps`)).data;

export const findQuestStamps = async (qid: string) => (await http.get<Stamp[]>(`/api/quests/${qid}/stamps`)).data;

export const collect = async (pid: string, stamp: { rating: number; note: string }) =>
  (await http.post<Stamp>(`/api/places/${pid}/stamps`, stamp)).data;

export const updateStamp = async (sid: string, stamp: { rating: number; note: string }) =>
  (await http.put<Stamp>(`/api/stamps/${sid}`, stamp)).data;

export const deleteStamp = async (sid: string) => {
  await http.delete(`/api/stamps/${sid}`);
};

export const like = async (sid: string) =>
  (await http.put<{ liked: boolean; likes: number }>(`/api/stamps/${sid}/likes`)).data;

export const unlike = async (sid: string) =>
  (await http.delete<{ liked: boolean; likes: number }>(`/api/stamps/${sid}/likes`)).data;
