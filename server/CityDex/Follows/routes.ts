import type { Express } from "express";
import { HttpError, objectIdParam } from "../../http";
import { requireSignedIn, signedInUser, userIdParam } from "../auth";
import { findUserById } from "../Users/dao";
import * as dao from "./dao";

export default function FollowRoutes(app: Express) {
  app.get("/api/users/:uid/followers", async (req, res) => {
    res.json(await dao.findFollowers(userIdParam(req)));
  });

  app.get("/api/users/:uid/following", async (req, res) => {
    res.json(await dao.findFollowing(userIdParam(req)));
  });

  app.put("/api/users/current/following/:otherId", requireSignedIn, async (req, res) => {
    const me = signedInUser(res);
    const other = objectIdParam(req.params.otherId, "User");
    if (other === String(me._id)) throw new HttpError(400, "You can't follow yourself");
    if (!(await findUserById(other))) throw new HttpError(404, "User not found");
    await dao.follow(me._id, other);
    res.json({ following: true });
  });

  app.delete("/api/users/current/following/:otherId", requireSignedIn, async (req, res) => {
    await dao.unfollow(signedInUser(res)._id, objectIdParam(req.params.otherId, "User"));
    res.json({ following: false });
  });
}
