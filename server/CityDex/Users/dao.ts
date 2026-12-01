import bcrypt from "bcryptjs";
import { Types, type SortOrder } from "mongoose";
import { escapeRegex, HttpError } from "../../http";
import { BookmarkModel } from "../Bookmarks/model";
import { FollowModel } from "../Follows/model";
import { PlaceModel } from "../Places/model";
import { QuestModel } from "../Quests/model";
import { LikeModel, StampModel } from "../Stamps/model";
import { modelForRole, UserModel } from "./model";
import { ROLES, type Role, type UserDoc } from "./schema";

const COMMON_FIELDS = ["firstName", "lastName", "email", "phone", "bio", "avatar"] as const;
const ROLE_FIELDS: Record<Role, readonly string[]> = {
  EXPLORER: ["homeNeighborhood", "weeklyGoal"],
  CURATOR: ["organization", "website"],
  ADMIN: [],
};

function pick(source: Record<string, unknown>, keys: readonly string[]) {
  const out: Record<string, unknown> = {};
  for (const key of keys) if (source[key] !== undefined) out[key] = source[key];
  return out;
}

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** Hides email and phone unless the viewer is that user or an admin. */
export function visibleUser(user: UserDoc, viewer?: UserDoc | null) {
  const { password: _password, ...rest } = user;
  const self = viewer && String(viewer._id) === String(user._id);
  if (self || viewer?.role === "ADMIN") return rest;
  const { email: _email, phone: _phone, ...pub } = rest;
  return pub;
}

export const findUserById = (id: string | Types.ObjectId) => UserModel.findById(id).lean<UserDoc>();

export async function createUser(input: Record<string, unknown>) {
  const role = input.role;
  if (!isRole(role)) throw new HttpError(400, "Choose a role: Explorer or Curator");
  const password = String(input.password ?? "");
  if (password.length < 6) throw new HttpError(400, "Password must be at least 6 characters");
  const fields = pick(input, [...COMMON_FIELDS, ...ROLE_FIELDS[role]]);
  const doc = await modelForRole(role).create({
    ...fields,
    username: input.username,
    password: await bcrypt.hash(password, 10),
  });
  return findUserById(doc._id);
}

export async function findUserByCredentials(username: string, password: string) {
  const user = await UserModel.findOne({ username: username.trim().toLowerCase() })
    .select("+password")
    .lean<UserDoc>();
  if (!user?.password || !(await bcrypt.compare(password, user.password))) return null;
  return user;
}

export function findUsers(options: { role?: Role; q?: string; sort?: string; limit: number }) {
  const filter: Record<string, unknown> = {};
  if (options.role) filter.role = options.role;
  if (options.q) {
    const pattern = new RegExp(escapeRegex(options.q), "i");
    filter.$or = [{ username: pattern }, { firstName: pattern }, { lastName: pattern }, { organization: pattern }];
  }
  const sort: Record<string, SortOrder> = options.sort === "newest" ? { createdAt: -1 } : { username: 1 };
  return UserModel.find(filter).sort(sort).limit(options.limit).lean<UserDoc[]>();
}

export async function updateUser(user: UserDoc, patch: Record<string, unknown>) {
  const fields = pick(patch, [...COMMON_FIELDS, ...ROLE_FIELDS[user.role]]);
  if (typeof patch.password === "string" && patch.password !== "") {
    if (patch.password.length < 6) throw new HttpError(400, "Password must be at least 6 characters");
    fields.password = await bcrypt.hash(patch.password, 10);
  }
  return modelForRole(user.role)
    .findByIdAndUpdate(user._id, { $set: fields }, { new: true, runValidators: true })
    .lean<UserDoc>();
}

/** Switches a user's role. Curator needs an organization, so a default is filled in. */
export async function updateRole(id: string, role: Role) {
  const user = await findUserById(id);
  if (!user) throw new HttpError(404, "User not found");
  const set: Record<string, unknown> = { role };
  if (role === "CURATOR" && !user.organization) set.organization = "Independent curator";
  await UserModel.collection.updateOne({ _id: new Types.ObjectId(id) }, { $set: set });
  return findUserById(id);
}

export async function setVerified(id: string, verified: boolean) {
  const user = await findUserById(id);
  if (!user || user.role !== "CURATOR") throw new HttpError(404, "Curator not found");
  return modelForRole("CURATOR").findByIdAndUpdate(id, { $set: { verified } }, { new: true }).lean<UserDoc>();
}

/** Deletes a user and everything that belongs to them. */
export async function deleteUser(id: string) {
  const userId = new Types.ObjectId(id);
  const stamps = await StampModel.find({ user: userId }).lean();
  const quests = await QuestModel.find({ curator: userId }).lean();
  await Promise.all([
    LikeModel.deleteMany({ $or: [{ user: userId }, { stamp: { $in: stamps.map((s) => s._id) } }] }),
    StampModel.updateMany({ quest: { $in: quests.map((q) => q._id) } }, { $set: { quest: null } }),
    FollowModel.deleteMany({ $or: [{ follower: userId }, { following: userId }] }),
    BookmarkModel.deleteMany({ user: userId }),
    QuestModel.deleteMany({ curator: userId }),
    ...stamps.map((s) => PlaceModel.updateOne({ _id: s.place }, { $inc: { collectCount: -1 } })),
  ]);
  await StampModel.deleteMany({ user: userId });
  await UserModel.deleteOne({ _id: userId });
}

/** Counts shown on profiles. */
export async function userStats(id: string) {
  const userId = new Types.ObjectId(id);
  const [points, stamps, followers, following, bookmarks, quests] = await Promise.all([
    StampModel.aggregate<{ total: number }>([
      { $match: { user: userId } },
      { $group: { _id: null, total: { $sum: "$points" } } },
    ]),
    StampModel.countDocuments({ user: userId }),
    FollowModel.countDocuments({ following: userId }),
    FollowModel.countDocuments({ follower: userId }),
    BookmarkModel.countDocuments({ user: userId }),
    QuestModel.countDocuments({ curator: userId }),
  ]);
  return { points: points[0]?.total ?? 0, stamps, followers, following, bookmarks, quests };
}
