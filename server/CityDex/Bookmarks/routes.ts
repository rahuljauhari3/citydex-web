import type { Express } from "express";
import { HttpError } from "../../http";
import { requireSignedIn, signedInUser, userIdParam } from "../auth";
import { findPlace } from "../Places/dao";
import { placeIdParam } from "../Places/routes";
import * as dao from "./dao";

export default function BookmarkRoutes(app: Express) {
  app.get("/api/users/:uid/bookmarks", async (req, res) => {
    res.json(await dao.findBookmarkedPlaces(userIdParam(req)));
  });

  app.get("/api/places/:pid/bookmarks", async (req, res) => {
    res.json(await dao.findUsersWhoBookmarked(placeIdParam(req.params.pid)));
  });

  app.put("/api/users/current/bookmarks/:pid", requireSignedIn, async (req, res) => {
    const placeId = placeIdParam(req.params.pid);
    if (!(await findPlace(placeId))) throw new HttpError(404, "Save the place before bookmarking it");
    await dao.addBookmark(signedInUser(res)._id, placeId);
    res.json({ bookmarked: true });
  });

  app.delete("/api/users/current/bookmarks/:pid", requireSignedIn, async (req, res) => {
    await dao.removeBookmark(signedInUser(res)._id, placeIdParam(req.params.pid));
    res.json({ bookmarked: false });
  });
}
