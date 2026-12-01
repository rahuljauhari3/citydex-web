import { model } from "mongoose";
import { placeSchema, type PlaceDoc } from "./schema";

export const PlaceModel = model<PlaceDoc>("Place", placeSchema);
