import { model, Schema, type Types } from "mongoose";

/** Follows: many-to-many between users (follower → following). */
export interface FollowDoc {
  _id: Types.ObjectId;
  follower: Types.ObjectId;
  following: Types.ObjectId;
  createdAt: Date;
}

export const followSchema = new Schema<FollowDoc>(
  {
    follower: { type: Schema.Types.ObjectId, ref: "User", required: true },
    following: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { collection: "follows", timestamps: { createdAt: true, updatedAt: false } },
);
followSchema.index({ follower: 1, following: 1 }, { unique: true });

export const FollowModel = model<FollowDoc>("Follow", followSchema);
