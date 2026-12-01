import { Types } from "mongoose";
import { StampModel } from "../Stamps/model";
import { QuestModel } from "./model";
import type { QuestDoc } from "./schema";

const POPULATE_CURATOR = { path: "curator", select: "username organization verified avatar role" };
const POPULATE_PLACE = { path: "place", select: "name neighborhood city category type" };

/** Quests with curator, place and completion count, soonest ending first. */
export async function findQuests(filter: Record<string, unknown>, limit = 20) {
  const quests = await QuestModel.find(filter)
    .sort({ endsOn: 1 })
    .limit(limit)
    .populate(POPULATE_CURATOR)
    .populate(POPULATE_PLACE)
    .lean();
  const counts = await StampModel.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { quest: { $in: quests.map((q) => q._id) } } },
    { $group: { _id: "$quest", count: { $sum: 1 } } },
  ]);
  const byQuest = new Map(counts.map((c) => [String(c._id), c.count]));
  return quests.map((q) => ({ ...q, completions: byQuest.get(String(q._id)) ?? 0 }));
}

export function activeFilter(now = new Date()) {
  return { startsOn: { $lte: now }, endsOn: { $gte: now } };
}

export const findActiveQuestAt = (placeId: string) =>
  QuestModel.findOne({ place: placeId, ...activeFilter() }).sort({ endsOn: 1 }).lean<QuestDoc>();

export const findQuestDoc = (id: string) => QuestModel.findById(id).lean<QuestDoc>();

export async function findQuest(id: string) {
  const [quest] = await findQuests({ _id: new Types.ObjectId(id) }, 1);
  return quest ?? null;
}

export const createQuest = (quest: Omit<QuestDoc, "_id" | "createdAt" | "updatedAt">) => QuestModel.create(quest);

export const updateQuest = (id: string, fields: Partial<QuestDoc>) =>
  QuestModel.findByIdAndUpdate(id, { $set: fields }, { new: true, runValidators: true });

export async function deleteQuest(id: string) {
  await StampModel.updateMany({ quest: id }, { $set: { quest: null } });
  await QuestModel.deleteOne({ _id: id });
}

export const countQuests = () => QuestModel.countDocuments();
