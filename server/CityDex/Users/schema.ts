import { Schema, type Types } from "mongoose";

export const ROLES = ["EXPLORER", "CURATOR", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export interface UserDoc {
  _id: Types.ObjectId;
  username: string;
  password?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  bio: string;
  avatar: string;
  role: Role;
  // EXPLORER
  homeNeighborhood?: string;
  weeklyGoal?: number;
  // CURATOR
  organization?: string;
  website?: string;
  verified?: boolean;
  // ADMIN
  permissions?: string[];
  createdAt: Date;
  updatedAt: Date;
}

/** Fields every role shares. `role` is the discriminator key. */
export const userSchema = new Schema<UserDoc>(
  {
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      trim: true,
      lowercase: true,
      immutable: true,
      match: [/^[a-z0-9_]{3,20}$/, "Username must be 3–20 letters, numbers or underscores"],
    },
    password: { type: String, required: true, select: false },
    firstName: { type: String, trim: true, maxlength: 40, default: "" },
    lastName: { type: String, trim: true, maxlength: 40, default: "" },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address"],
    },
    phone: {
      type: String,
      trim: true,
      default: "",
      match: [/^$|^[0-9+()\-\s]{7,20}$/, "Enter a valid phone number"],
    },
    bio: { type: String, trim: true, maxlength: [280, "Bio must be 280 characters or fewer"], default: "" },
    avatar: { type: String, default: "🧭" },
  },
  { collection: "users", discriminatorKey: "role", timestamps: true },
);

/** Explorers collect stamps at places and set a weekly goal. */
export const explorerSchema = new Schema({
  homeNeighborhood: { type: String, trim: true, maxlength: 60, default: "" },
  weeklyGoal: {
    type: Number,
    min: [1, "Weekly goal must be at least 1 place"],
    max: [50, "Weekly goal can be at most 50 places"],
    default: 3,
  },
});

/** Curators represent an organization and publish quests at places. */
export const curatorSchema = new Schema({
  organization: {
    type: String,
    trim: true,
    required: [true, "Organization is required for curators"],
    maxlength: 80,
  },
  website: {
    type: String,
    trim: true,
    default: "",
    match: [/^$|^https?:\/\/\S+$/, "Website must start with http:// or https://"],
  },
  verified: { type: Boolean, default: false },
});

/** Admins manage roles and moderate content. */
export const adminSchema = new Schema({
  permissions: { type: [String], default: ["users", "moderation"] },
});
