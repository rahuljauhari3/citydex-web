import type { Express } from "express";
import { HttpError, limitParam, requiredText } from "../../http";
import { requireSignedIn } from "../auth";
import * as dao from "./dao";
import { PLACE_ID } from "./schema";

export function placeIdParam(value: unknown) {
  const id = String(value).toUpperCase();
  if (!PLACE_ID.test(id)) throw new HttpError(404, "Place not found");
  return id;
}

export default function PlaceRoutes(app: Express) {
  /** Local places, popular first. `ids=N1,W2` looks up specific places (to augment remote search results). */
  app.get("/api/places", async (req, res) => {
    const ids =
      typeof req.query.ids === "string"
        ? req.query.ids.split(",").map((id) => id.trim().toUpperCase()).filter((id) => PLACE_ID.test(id))
        : undefined;
    res.json(
      await dao.findPlaces({ sort: String(req.query.sort ?? ""), limit: limitParam(req.query.limit, 12, 200), ids }),
    );
  });

  app.get("/api/places/:pid", async (req, res) => {
    const place = await dao.findPlace(placeIdParam(req.params.pid));
    if (!place) throw new HttpError(404, "Nobody has saved this place yet");
    res.json(place);
  });

  /** Caches the remote API's data for a place before it's stamped, bookmarked or given a quest. */
  app.put("/api/places/:pid", requireSignedIn, async (req, res) => {
    const id = placeIdParam(req.params.pid);
    requiredText(req.body.name, "Place name", 200);
    const lat = Number(req.body.lat),
      lng = Number(req.body.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new HttpError(400, "Place coordinates are required");
    res.json(await dao.upsertPlace(id, { ...req.body, lat, lng }));
  });
}
