import { model, Schema, type Types } from "mongoose";

/** Bookmarks: many-to-many between users and places they want to visit. */
export interface BookmarkDoc {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  place: string;
  createdAt: Date;
}

export const bookmarkSchema = new Schema<BookmarkDoc>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    place: { type: String, ref: "Place", required: true },
  },
  { collection: "bookmarks", timestamps: { createdAt: true, updatedAt: false } },
);
bookmarkSchema.index({ user: 1, place: 1 }, { unique: true });

export const BookmarkModel = model<BookmarkDoc>("Bookmark", bookmarkSchema);
