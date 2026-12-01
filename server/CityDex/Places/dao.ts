import type { SortOrder, Types } from "mongoose";
import { PlaceModel } from "./model";
import type { PlaceDoc } from "./schema";

const DESCRIPTIVE = ["name", "displayName", "category", "type", "lat", "lng", "neighborhood", "city", "wikipedia"] as const;

/** Saves (or refreshes) the local copy of a place from the remote API. */
export async function upsertPlace(id: string, data: Record<string, unknown>) {
  const set: Record<string, unknown> = {};
  for (const key of DESCRIPTIVE) if (data[key] !== undefined) set[key] = data[key];
  return PlaceModel.findByIdAndUpdate(
    id,
    { $set: set },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean<PlaceDoc>();
}

export const findPlace = (id: string) => PlaceModel.findById(id).lean<PlaceDoc>();

export function findPlaces(options: { sort?: string; limit: number; ids?: string[] }) {
  const sort: Record<string, SortOrder> =
    options.sort === "recent" ? { updatedAt: -1 } : { collectCount: -1, name: 1 };
  const filter = options.ids ? { _id: { $in: options.ids } } : {};
  return PlaceModel.find(filter).sort(sort).limit(options.limit).lean<PlaceDoc[]>();
}

export async function recordCollection(id: string, userId: Types.ObjectId) {
  await PlaceModel.updateOne(
    { _id: id, firstCollectedBy: null },
    { $set: { firstCollectedBy: userId, firstCollectedAt: new Date() } },
  );
  await PlaceModel.updateOne({ _id: id }, { $inc: { collectCount: 1 } });
}

export const removeCollection = (id: string) =>
  PlaceModel.updateOne({ _id: id, collectCount: { $gt: 0 } }, { $inc: { collectCount: -1 } });
