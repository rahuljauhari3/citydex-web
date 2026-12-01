import type { Express } from "express";
import { Types } from "mongoose";
import { HttpError, integer, limitParam, objectIdParam, optionalText } from "../../http";
import { optionalUser, requireRole, requireSignedIn, signedInUser, userIdParam } from "../auth";
import { FollowModel } from "../Follows/model";
import * as places from "../Places/dao";
import { placeIdParam } from "../Places/routes";
import * as quests from "../Quests/dao";
import * as dao from "./dao";
import { pointsFor, rarityFor } from "./scoring";

export default function StampRoutes(app: Express) {
  /** Most recent stamps from everyone (home page). */
  app.get("/api/stamps", async (req, res) => {
    const viewer = await optionalUser(req);
    const stamps = await dao.findStamps({}, limitParam(req.query.limit, 10));
    res.json(await dao.withLikes(stamps, viewer && String(viewer._id)));
  });

  app.get("/api/stamps/:sid", async (req, res) => {
    const viewer = await optionalUser(req);
    const stamp = await dao.findStamp(objectIdParam(req.params.sid, "Stamp"), viewer && String(viewer._id));
    if (!stamp) throw new HttpError(404, "Stamp not found");
    res.json(stamp);
  });

  app.get("/api/places/:pid/stamps", async (req, res) => {
    const viewer = await optionalUser(req);
    const stamps = await dao.findStamps({ place: placeIdParam(req.params.pid) }, limitParam(req.query.limit, 50, 100));
    res.json(await dao.withLikes(stamps, viewer && String(viewer._id)));
  });

  app.get("/api/users/:uid/stamps", async (req, res) => {
    const viewer = await optionalUser(req);
    const stamps = await dao.findStamps(
      { user: new Types.ObjectId(userIdParam(req)) },
      limitParam(req.query.limit, 50, 200),
    );
    res.json(await dao.withLikes(stamps, viewer && String(viewer._id)));
  });

  /** Stamps a user gave a high five to (many-to-many through likes). */
  app.get("/api/users/:uid/likes", async (req, res) => {
    const viewer = await optionalUser(req);
    const ids = await dao.findLikedStampIds(userIdParam(req));
    const stamps = await dao.findStamps({ _id: { $in: ids } }, limitParam(req.query.limit, 50, 200));
    res.json(await dao.withLikes(stamps, viewer && String(viewer._id)));
  });

  /** Stamps from the people the signed-in user follows. */
  app.get("/api/users/current/feed", requireSignedIn, async (req, res) => {
    const user = signedInUser(res);
    const following = await FollowModel.find({ follower: user._id }).distinct("following");
    const stamps = await dao.findStamps({ user: { $in: following } }, limitParam(req.query.limit, 10));
    res.json(await dao.withLikes(stamps, String(user._id)));
  });

  /** Collect a place: one stamp per explorer per place. */
  app.post("/api/places/:pid/stamps", requireRole("EXPLORER"), async (req, res) => {
    const user = signedInUser(res);
    const placeId = placeIdParam(req.params.pid);
    const place = await places.findPlace(placeId);
    if (!place) throw new HttpError(404, "Save the place before collecting it");
    if (await dao.findOwnStamp(user._id, placeId))
      throw new HttpError(409, "You already collected this place. Edit your stamp instead.");
    const rating = integer(req.body.rating, "Rating", 1, 5);
    const note = optionalText(req.body.note, "Note", 500);
    const quest = await quests.findActiveQuestAt(placeId);
    const firstFinder = place.collectCount === 0;
    const rarity = rarityFor(place);
    const stamp = await dao.createStamp({
      user: user._id,
      place: placeId,
      quest: quest?._id ?? null,
      rating,
      note,
      rarity,
      firstFinder,
      points: pointsFor(rarity, { firstFinder, quest: !!quest }),
    });
    await places.recordCollection(placeId, user._id);
    res.status(201).json(await dao.findStamp(String(stamp._id), String(user._id)));
  });

  app.put("/api/stamps/:sid", requireSignedIn, async (req, res) => {
    const user = signedInUser(res);
    const id = objectIdParam(req.params.sid, "Stamp");
    const stamp = await dao.findStampDoc(id);
    if (!stamp) throw new HttpError(404, "Stamp not found");
    if (String(stamp.user) !== String(user._id)) throw new HttpError(403, "You can only edit your own stamps");
    const fields: { rating?: number; note?: string } = {};
    if (req.body.rating !== undefined) fields.rating = integer(req.body.rating, "Rating", 1, 5);
    if (req.body.note !== undefined) fields.note = optionalText(req.body.note, "Note", 500);
    await dao.updateStamp(id, fields);
    res.json(await dao.findStamp(id, String(user._id)));
  });

  app.delete("/api/stamps/:sid", requireSignedIn, async (req, res) => {
    const user = signedInUser(res);
    const id = objectIdParam(req.params.sid, "Stamp");
    const stamp = await dao.findStampDoc(id);
    if (!stamp) throw new HttpError(404, "Stamp not found");
    if (String(stamp.user) !== String(user._id) && user.role !== "ADMIN")
      throw new HttpError(403, "You can only delete your own stamps");
    await dao.deleteStamp(id);
    await places.removeCollection(stamp.place);
    res.sendStatus(204);
  });

  app.put("/api/stamps/:sid/likes", requireSignedIn, async (req, res) => {
    const id = objectIdParam(req.params.sid, "Stamp");
    if (!(await dao.findStampDoc(id))) throw new HttpError(404, "Stamp not found");
    await dao.like(id, signedInUser(res)._id);
    res.json({ liked: true, likes: await dao.countLikes(id) });
  });

  app.delete("/api/stamps/:sid/likes", requireSignedIn, async (req, res) => {
    const id = objectIdParam(req.params.sid, "Stamp");
    await dao.unlike(id, signedInUser(res)._id);
    res.json({ liked: false, likes: await dao.countLikes(id) });
  });
}
