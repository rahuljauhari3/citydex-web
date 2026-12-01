import { model } from "mongoose";
import { likeSchema, stampSchema, type LikeDoc, type StampDoc } from "./schema";

export const StampModel = model<StampDoc>("Stamp", stampSchema);
export const LikeModel = model<LikeDoc>("Like", likeSchema);
