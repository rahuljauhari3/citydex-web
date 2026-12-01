import type { Express } from "express";
import AdminRoutes from "./Admin/routes";
import BookmarkRoutes from "./Bookmarks/routes";
import FollowRoutes from "./Follows/routes";
import PlaceRoutes from "./Places/routes";
import QuestRoutes from "./Quests/routes";
import StampRoutes from "./Stamps/routes";
import UserRoutes from "./Users/routes";

export default function CityDex(app: Express) {
  StampRoutes(app);
  FollowRoutes(app);
  BookmarkRoutes(app);
  QuestRoutes(app);
  UserRoutes(app);
  PlaceRoutes(app);
  AdminRoutes(app);
}
