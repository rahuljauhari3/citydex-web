import { Types } from "mongoose";
import type { UserDoc } from "../Users/schema";
import { FollowModel } from "./model";

const USER_FIELDS = "username firstName lastName avatar role organization verified bio createdAt";

export async function findFollowers(userId: string) {
  const rows = await FollowModel.find({ following: new Types.ObjectId(userId) })
    .sort({ createdAt: -1 })
    .populate<{ follower: UserDoc }>("follower", USER_FIELDS)
    .lean();
  return rows.map((r) => r.follower).filter(Boolean);
}

export async function findFollowing(userId: string) {
  const rows = await FollowModel.find({ follower: new Types.ObjectId(userId) })
    .sort({ createdAt: -1 })
    .populate<{ following: UserDoc }>("following", USER_FIELDS)
    .lean();
  return rows.map((r) => r.following).filter(Boolean);
}

export const follow = (follower: Types.ObjectId, following: string) =>
  FollowModel.updateOne(
    { follower, following: new Types.ObjectId(following) },
    { $setOnInsert: { follower, following: new Types.ObjectId(following) } },
    { upsert: true },
  );

export const unfollow = (follower: Types.ObjectId, following: string) =>
  FollowModel.deleteOne({ follower, following: new Types.ObjectId(following) });
