import { Schema, type Types } from "mongoose";

/**
 * A place is a local copy of an OpenStreetMap feature found through the
 * Nominatim API. Its _id is the OSM id with a type prefix (N node, W way,
 * R relation), the same id used in /details/{id}.
 */
export interface PlaceDoc {
  _id: string;
  name: string;
  displayName: string;
  category: string;
  type: string;
  lat: number;
  lng: number;
  neighborhood: string;
  city: string;
  wikipedia: string;
  collectCount: number;
  firstCollectedBy?: Types.ObjectId | null;
  firstCollectedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const PLACE_ID = /^[NWR]\d{1,12}$/;

export const placeSchema = new Schema<PlaceDoc>(
  {
    _id: { type: String, match: [PLACE_ID, "Invalid place id"] },
    name: { type: String, required: [true, "Place name is required"], trim: true, maxlength: 200 },
    displayName: { type: String, trim: true, default: "" },
    category: { type: String, trim: true, default: "" },
    type: { type: String, trim: true, default: "" },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    neighborhood: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    wikipedia: { type: String, trim: true, default: "" },
    collectCount: { type: Number, default: 0, min: 0 },
    firstCollectedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    firstCollectedAt: { type: Date, default: null },
  },
  { collection: "places", timestamps: true },
);
