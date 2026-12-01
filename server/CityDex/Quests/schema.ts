import { Schema, type Types } from "mongoose";

/** A quest is a curator's challenge at a place: collect it in the window for bonus points. */
export interface QuestDoc {
  _id: Types.ObjectId;
  curator: Types.ObjectId;
  place: string;
  title: string;
  description: string;
  startsOn: Date;
  endsOn: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const questSchema = new Schema<QuestDoc>(
  {
    curator: { type: Schema.Types.ObjectId, ref: "User", required: true },
    place: { type: String, ref: "Place", required: true },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [80, "Title must be 80 characters or fewer"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description must be 500 characters or fewer"],
      default: "",
    },
    startsOn: { type: Date, required: [true, "Start date is required"] },
    endsOn: { type: Date, required: [true, "End date is required"] },
  },
  { collection: "quests", timestamps: true },
);
questSchema.index({ place: 1, startsOn: 1, endsOn: 1 });
