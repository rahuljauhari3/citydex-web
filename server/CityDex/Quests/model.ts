import { model } from "mongoose";
import { questSchema, type QuestDoc } from "./schema";

export const QuestModel = model<QuestDoc>("Quest", questSchema);
