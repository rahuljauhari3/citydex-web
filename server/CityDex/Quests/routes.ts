import type { Express } from "express";
import { Types } from "mongoose";
import { dateValue, HttpError, limitParam, objectIdParam, optionalText, requiredText } from "../../http";
import { optionalUser, requireRole, signedInUser, userIdParam } from "../auth";
import * as places from "../Places/dao";
import { placeIdParam } from "../Places/routes";
import * as stamps from "../Stamps/dao";
import * as dao from "./dao";

function questFields(body: Record<string, unknown>) {
  const startsOn = dateValue(body.startsOn, "Start date");
  const endsOn = dateValue(body.endsOn, "End date");
  if (endsOn < startsOn) throw new HttpError(400, "End date must be on or after the start date");
  // Quests run through the whole end day.
  endsOn.setUTCHours(23, 59, 59, 999);
  return {
    title: requiredText(body.title, "Title", 80),
    description: optionalText(body.description, "Description", 500),
    startsOn,
    endsOn,
  };
}

export default function QuestRoutes(app: Express) {
  app.get("/api/quests", async (req, res) => {
    const filter = req.query.active === "true" ? dao.activeFilter() : {};
    res.json(await dao.findQuests(filter, limitParam(req.query.limit, 10)));
  });

  app.get("/api/quests/:qid", async (req, res) => {
    const quest = await dao.findQuest(objectIdParam(req.params.qid, "Quest"));
    if (!quest) throw new HttpError(404, "Quest not found");
    res.json(quest);
  });

  /** Stamps that completed a quest. */
  app.get("/api/quests/:qid/stamps", async (req, res) => {
    const viewer = await optionalUser(req);
    const id = objectIdParam(req.params.qid, "Quest");
    const rows = await stamps.findStamps({ quest: new Types.ObjectId(id) }, limitParam(req.query.limit, 20, 100));
    res.json(await stamps.withLikes(rows, viewer && String(viewer._id)));
  });

  app.get("/api/places/:pid/quests", async (req, res) => {
    res.json(await dao.findQuests({ place: placeIdParam(req.params.pid) }));
  });

  app.get("/api/users/:uid/quests", async (req, res) => {
    res.json(await dao.findQuests({ curator: new Types.ObjectId(userIdParam(req)) }, limitParam(req.query.limit, 50)));
  });

  app.post("/api/places/:pid/quests", requireRole("CURATOR"), async (req, res) => {
    const placeId = placeIdParam(req.params.pid);
    if (!(await places.findPlace(placeId))) throw new HttpError(404, "Save the place before adding a quest");
    const quest = await dao.createQuest({ ...questFields(req.body), place: placeId, curator: signedInUser(res)._id });
    res.status(201).json(await dao.findQuest(String(quest._id)));
  });

  app.put("/api/quests/:qid", requireRole("CURATOR", "ADMIN"), async (req, res) => {
    const id = objectIdParam(req.params.qid, "Quest");
    const quest = await dao.findQuestDoc(id);
    if (!quest) throw new HttpError(404, "Quest not found");
    const user = signedInUser(res);
    if (user.role !== "ADMIN" && String(quest.curator) !== String(user._id))
      throw new HttpError(403, "You can only edit your own quests");
    await dao.updateQuest(id, questFields(req.body));
    res.json(await dao.findQuest(id));
  });

  app.delete("/api/quests/:qid", requireRole("CURATOR", "ADMIN"), async (req, res) => {
    const id = objectIdParam(req.params.qid, "Quest");
    const quest = await dao.findQuestDoc(id);
    if (!quest) throw new HttpError(404, "Quest not found");
    const user = signedInUser(res);
    if (user.role !== "ADMIN" && String(quest.curator) !== String(user._id))
      throw new HttpError(403, "You can only delete your own quests");
    await dao.deleteQuest(id);
    res.sendStatus(204);
  });
}
