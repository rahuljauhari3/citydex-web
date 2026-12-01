import type { Request, RequestHandler, Response } from "express";
import { HttpError, objectIdParam } from "../http";
import { findUserById } from "./Users/dao";
import type { Role, UserDoc } from "./Users/schema";

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

const LABELS: Record<Role, string> = { EXPLORER: "Explorer", CURATOR: "Curator", ADMIN: "Admin" };

/** The signed-in user, or a 401 if there is no valid session. */
export async function currentUser(req: Request): Promise<UserDoc> {
  const id = req.session.userId;
  if (!id) throw new HttpError(401, "Please sign in");
  const user = await findUserById(id);
  if (!user) {
    req.session.userId = undefined;
    throw new HttpError(401, "Please sign in");
  }
  return user;
}

/** The signed-in user, or null for anonymous visitors. */
export async function optionalUser(req: Request): Promise<UserDoc | null> {
  return req.session.userId ? findUserById(req.session.userId) : null;
}

export const signedInUser = (res: Response) => res.locals.user as UserDoc;

export const requireSignedIn: RequestHandler = async (req, res, next) => {
  res.locals.user = await currentUser(req);
  next();
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  async (req, res, next) => {
    const user = await currentUser(req);
    if (!roles.includes(user.role))
      throw new HttpError(403, `Only ${roles.map((r) => LABELS[r]).join(" or ")} accounts can do this`);
    res.locals.user = user;
    next();
  };

/** Resolves a :uid path parameter, where "current" means the signed-in user. */
export function userIdParam(req: Request, name = "uid"): string {
  const value = String(req.params[name]);
  if (value !== "current") return objectIdParam(value, "User");
  if (!req.session.userId) throw new HttpError(401, "Please sign in");
  return req.session.userId;
}
