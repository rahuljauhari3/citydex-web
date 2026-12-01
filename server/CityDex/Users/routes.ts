import type { Express } from "express";
import { HttpError, limitParam, requiredText } from "../../http";
import { currentUser, optionalUser, requireRole, signedInUser, requireSignedIn, userIdParam } from "../auth";
import * as dao from "./dao";

export default function UserRoutes(app: Express) {
  app.post("/api/users/signup", async (req, res) => {
    const role = req.body.role;
    if (role === "ADMIN") throw new HttpError(403, "Admin accounts are created by an existing admin");
    requiredText(req.body.username, "Username", 20);
    requiredText(req.body.password, "Password", 100);
    requiredText(req.body.email, "Email", 120);
    const user = await dao.createUser(req.body);
    if (!user) throw new HttpError(500, "Could not create the account");
    req.session.userId = String(user._id);
    res.status(201).json(dao.visibleUser(user, user));
  });

  app.post("/api/users/signin", async (req, res) => {
    const username = requiredText(req.body.username, "Username", 20);
    const password = requiredText(req.body.password, "Password", 100);
    const user = await dao.findUserByCredentials(username, password);
    if (!user) throw new HttpError(401, "Wrong username or password");
    req.session.userId = String(user._id);
    res.json(dao.visibleUser(user, user));
  });

  app.post("/api/users/signout", (req, res) => {
    req.session.destroy(() => res.sendStatus(204));
  });

  app.get("/api/users/profile", async (req, res) => {
    const user = await currentUser(req);
    res.json(dao.visibleUser(user, user));
  });

  app.put("/api/users/profile", requireSignedIn, async (req, res) => {
    const user = signedInUser(res);
    if (req.body.username !== undefined && req.body.username !== user.username)
      throw new HttpError(400, "Usernames can't be changed");
    const updated = await dao.updateUser(user, req.body);
    if (!updated) throw new HttpError(404, "User not found");
    res.json(dao.visibleUser(updated, updated));
  });

  app.get("/api/users", async (req, res) => {
    const viewer = await optionalUser(req);
    const role = dao.isRole(req.query.role) ? req.query.role : undefined;
    const users = await dao.findUsers({
      role,
      q: typeof req.query.q === "string" ? req.query.q.trim() : undefined,
      sort: String(req.query.sort ?? ""),
      limit: limitParam(req.query.limit, 20, 100),
    });
    res.json(users.map((u) => dao.visibleUser(u, viewer)));
  });

  app.get("/api/users/:uid", async (req, res) => {
    const viewer = await optionalUser(req);
    const user = await dao.findUserById(userIdParam(req));
    if (!user) throw new HttpError(404, "User not found");
    res.json(dao.visibleUser(user, viewer));
  });

  app.get("/api/users/:uid/stats", async (req, res) => {
    res.json(await dao.userStats(userIdParam(req)));
  });

  app.delete("/api/users/:uid", requireSignedIn, async (req, res) => {
    const viewer = signedInUser(res);
    const id = userIdParam(req);
    const self = String(viewer._id) === id;
    if (!self && viewer.role !== "ADMIN") throw new HttpError(403, "You can only delete your own account");
    if (!(await dao.findUserById(id))) throw new HttpError(404, "User not found");
    await dao.deleteUser(id);
    if (self) return req.session.destroy(() => res.sendStatus(204));
    res.sendStatus(204);
  });

  app.put("/api/users/:uid/role", requireRole("ADMIN"), async (req, res) => {
    if (!dao.isRole(req.body.role)) throw new HttpError(400, "Role must be EXPLORER, CURATOR or ADMIN");
    const id = userIdParam(req);
    if (id === String(signedInUser(res)._id)) throw new HttpError(400, "Admins can't change their own role");
    const user = await dao.updateRole(id, req.body.role);
    res.json(user && dao.visibleUser(user, signedInUser(res)));
  });

  app.put("/api/users/:uid/verified", requireRole("ADMIN"), async (req, res) => {
    const user = await dao.setVerified(userIdParam(req), req.body.verified === true);
    res.json(user && dao.visibleUser(user, signedInUser(res)));
  });
}
