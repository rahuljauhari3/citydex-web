import { http } from "@/lib/http";
import type { AdminStats, Quest } from "@/types";

export type QuestInput = { title: string; description: string; startsOn: string; endsOn: string };

export const findActiveQuests = async (limit = 6) =>
  (await http.get<Quest[]>("/api/quests", { params: { active: true, limit } })).data;

export const findPlaceQuests = async (pid: string) => (await http.get<Quest[]>(`/api/places/${pid}/quests`)).data;

export const findCuratorQuests = async (uid: string) => (await http.get<Quest[]>(`/api/users/${uid}/quests`)).data;

export const createQuest = async (pid: string, quest: QuestInput) =>
  (await http.post<Quest>(`/api/places/${pid}/quests`, quest)).data;

export const updateQuest = async (qid: string, quest: QuestInput) =>
  (await http.put<Quest>(`/api/quests/${qid}`, quest)).data;

export const deleteQuest = async (qid: string) => {
  await http.delete(`/api/quests/${qid}`);
};

export const findAdminStats = async () => (await http.get<AdminStats>("/api/admin/stats")).data;
