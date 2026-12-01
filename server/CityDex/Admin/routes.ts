import type { Express } from "express";
import { requireRole } from "../auth";
import { BookmarkModel } from "../Bookmarks/model";
import { FollowModel } from "../Follows/model";
import { PlaceModel } from "../Places/model";
import { countQuests } from "../Quests/dao";
import { countStamps } from "../Stamps/dao";
import { UserModel } from "../Users/model";

export default function AdminRoutes(app: Express) {
  app.get("/api/admin/stats", requireRole("ADMIN"), async (_req, res) => {
    const [roles, places, stamps, quests, follows, bookmarks] = await Promise.all([
      UserModel.aggregate<{ _id: string; count: number }>([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
      PlaceModel.countDocuments(),
      countStamps(),
      countQuests(),
      FollowModel.countDocuments(),
      BookmarkModel.countDocuments(),
    ]);
    const users = Object.fromEntries(roles.map((r) => [r._id, r.count]));
    res.json({ users, places, stamps, quests, follows, bookmarks });
  });
}
