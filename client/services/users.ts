import { http } from "@/lib/http";
import type { Role, User, UserStats, UserSummary } from "@/types";

export type Credentials = { username: string; password: string };
export type NewUser = Partial<User> & Credentials & { role: Role };

export const signin = async (credentials: Credentials) => (await http.post<User>("/api/users/signin", credentials)).data;

export const signup = async (user: NewUser) => (await http.post<User>("/api/users/signup", user)).data;

export const signout = async () => {
  await http.post("/api/users/signout");
};

export const profile = async () => (await http.get<User>("/api/users/profile")).data;

export const updateProfile = async (patch: Partial<User> & { password?: string }) =>
  (await http.put<User>("/api/users/profile", patch)).data;

export const findUser = async (uid: string) => (await http.get<User>(`/api/users/${uid}`)).data;

export const findUsers = async (params: { role?: Role; q?: string; sort?: "newest"; limit?: number } = {}) =>
  (await http.get<User[]>("/api/users", { params })).data;

export const findStats = async (uid: string) => (await http.get<UserStats>(`/api/users/${uid}/stats`)).data;

export const findFollowers = async (uid: string) => (await http.get<UserSummary[]>(`/api/users/${uid}/followers`)).data;

export const findFollowing = async (uid: string) => (await http.get<UserSummary[]>(`/api/users/${uid}/following`)).data;

export const follow = async (uid: string) => {
  await http.put(`/api/users/current/following/${uid}`);
};

export const unfollow = async (uid: string) => {
  await http.delete(`/api/users/current/following/${uid}`);
};

export const deleteUser = async (uid: string) => {
  await http.delete(`/api/users/${uid}`);
};

export const updateRole = async (uid: string, role: Role) =>
  (await http.put<User>(`/api/users/${uid}/role`, { role })).data;

export const setVerified = async (uid: string, verified: boolean) =>
  (await http.put<User>(`/api/users/${uid}/verified`, { verified })).data;
