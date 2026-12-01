import { Types } from "mongoose";
import type { PlaceDoc } from "../Places/schema";
import type { UserDoc } from "../Users/schema";
import { BookmarkModel } from "./model";

export async function findBookmarkedPlaces(userId: string) {
  const rows = await BookmarkModel.find({ user: new Types.ObjectId(userId) })
    .sort({ createdAt: -1 })
    .populate<{ place: PlaceDoc }>("place")
    .lean();
  return rows.filter((r) => r.place).map((r) => ({ ...r.place, bookmarkedAt: r.createdAt }));
}

export async function findUsersWhoBookmarked(placeId: string) {
  const rows = await BookmarkModel.find({ place: placeId })
    .sort({ createdAt: -1 })
    .populate<{ user: UserDoc }>("user", "username firstName lastName avatar role")
    .lean();
  return rows.map((r) => r.user).filter(Boolean);
}

export const addBookmark = (user: Types.ObjectId, place: string) =>
  BookmarkModel.updateOne({ user, place }, { $setOnInsert: { user, place } }, { upsert: true });

export const removeBookmark = (user: Types.ObjectId, place: string) => BookmarkModel.deleteOne({ user, place });
