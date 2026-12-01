import { Schema, type Types } from "mongoose";

export const RARITIES = ["common", "uncommon", "rare", "epic", "legendary"] as const;
export type Rarity = (typeof RARITIES)[number];

/** A stamp is an explorer's check-in and review at a place (one per place). */
export interface StampDoc {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  place: string;
  quest?: Types.ObjectId | null;
  rating: number;
  note: string;
  rarity: Rarity;
  points: number;
  firstFinder: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const stampSchema = new Schema<StampDoc>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    place: { type: String, ref: "Place", required: true },
    quest: { type: Schema.Types.ObjectId, ref: "Quest", default: null },
    rating: {
      type: Number,
      required: [true, "Rating is required"],
      min: [1, "Rating must be 1 to 5"],
      max: [5, "Rating must be 1 to 5"],
    },
    note: { type: String, trim: true, maxlength: [500, "Note must be 500 characters or fewer"], default: "" },
    rarity: { type: String, enum: RARITIES, required: true },
    points: { type: Number, required: true, min: 0 },
    firstFinder: { type: Boolean, default: false },
  },
  { collection: "stamps", timestamps: true },
);
stampSchema.index({ user: 1, place: 1 }, { unique: true });
stampSchema.index({ createdAt: -1 });

/** Likes: many-to-many between users and stamps. */
export interface LikeDoc {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  stamp: Types.ObjectId;
  createdAt: Date;
}

export const likeSchema = new Schema<LikeDoc>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    stamp: { type: Schema.Types.ObjectId, ref: "Stamp", required: true },
  },
  { collection: "likes", timestamps: { createdAt: true, updatedAt: false } },
);
likeSchema.index({ user: 1, stamp: 1 }, { unique: true });
