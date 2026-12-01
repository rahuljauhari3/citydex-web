import { Types } from "mongoose";
import { LikeModel, StampModel } from "./model";
import type { StampDoc } from "./schema";

const USER_FIELDS = "username firstName lastName avatar role organization verified";
const PLACE_FIELDS = "name neighborhood city category type lat lng";

type Filter = Record<string, unknown>;

/** Stamps with their author, place and quest filled in, newest first. */
export function findStamps(filter: Filter, limit = 20) {
  return StampModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("user", USER_FIELDS)
    .populate("place", PLACE_FIELDS)
    .populate("quest", "title")
    .lean();
}

/** Adds a like count and whether the viewer liked each stamp. */
export async function withLikes<T extends { _id: Types.ObjectId }>(stamps: T[], viewerId?: string | null) {
  const ids = stamps.map((s) => s._id);
  const rows = await LikeModel.aggregate<{ _id: Types.ObjectId; count: number; users: Types.ObjectId[] }>([
    { $match: { stamp: { $in: ids } } },
    { $group: { _id: "$stamp", count: { $sum: 1 }, users: { $push: "$user" } } },
  ]);
  const byStamp = new Map(rows.map((r) => [String(r._id), r]));
  return stamps.map((s) => {
    const row = byStamp.get(String(s._id));
    return {
      ...s,
      likes: row?.count ?? 0,
      liked: !!viewerId && !!row?.users.some((u) => String(u) === viewerId),
    };
  });
}

export async function findStamp(id: string, viewerId?: string | null) {
  const [stamp] = await withLikes(await findStamps({ _id: new Types.ObjectId(id) }, 1), viewerId);
  return stamp ?? null;
}

export const findOwnStamp = (userId: Types.ObjectId, placeId: string) =>
  StampModel.findOne({ user: userId, place: placeId }).lean<StampDoc>();

export const findStampDoc = (id: string) => StampModel.findById(id).lean<StampDoc>();

export const createStamp = (stamp: Omit<StampDoc, "_id" | "createdAt" | "updatedAt">) => StampModel.create(stamp);

export const updateStamp = (id: string, fields: { rating?: number; note?: string }) =>
  StampModel.findByIdAndUpdate(id, { $set: fields }, { new: true, runValidators: true });

export async function deleteStamp(id: string) {
  await LikeModel.deleteMany({ stamp: id });
  await StampModel.deleteOne({ _id: id });
}

export async function like(stampId: string, userId: Types.ObjectId) {
  await LikeModel.updateOne({ stamp: stampId, user: userId }, { $setOnInsert: { stamp: stampId, user: userId } }, { upsert: true });
}

export const unlike = (stampId: string, userId: Types.ObjectId) => LikeModel.deleteOne({ stamp: stampId, user: userId });

export const countLikes = (stampId: string) => LikeModel.countDocuments({ stamp: stampId });

/** Ids of the stamps a user gave a high five to. */
export const findLikedStampIds = (userId: string) =>
  LikeModel.find({ user: new Types.ObjectId(userId) }).distinct("stamp");

export const countStamps = () => StampModel.countDocuments();
