import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import session from "express-session";
import MongoStore from "connect-mongo";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import CityDex from "./CityDex/routes";
import { databaseUri } from "./db";
import { HttpError } from "./http";

const DUPLICATE_MESSAGES: Record<string, string> = {
  username: "That username is taken",
};

/** Builds the Express app. Connect Mongoose before calling this. */
export function createApp() {
  const app = express();
  const production = process.env.SERVER_ENV === "production";
  const origins = (process.env.CLIENT_URL ?? "http://localhost:3000")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""));

  app.set("trust proxy", 1);
  app.use(cors({ origin: origins, credentials: true }));
  app.use(
    session({
      secret: process.env.SESSION_SECRET || randomBytes(32).toString("hex"),
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({ mongoUrl: databaseUri(), collectionName: "sessions" }),
      cookie: {
        httpOnly: true,
        sameSite: production ? "none" : "lax",
        secure: production,
        maxAge: 7 * 86400000,
      },
    }),
  );
  app.use(express.json({ limit: "100kb" }));

  app.get("/", (_req, res) => {
    res.json({ name: "CityDex API", status: "ok" });
  });

  CityDex(app);

  app.use((_req, res) => {
    res.status(404).json({ message: "Route not found" });
  });

  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof HttpError) return res.status(error.status).json({ message: error.message });
    if (error instanceof mongoose.Error.ValidationError) {
      const first = Object.values(error.errors)[0];
      return res.status(400).json({ message: first?.message ?? "Invalid data" });
    }
    if (error instanceof mongoose.Error.CastError) return res.status(404).json({ message: "Not found" });
    if (error?.code === 11000) {
      const field = Object.keys(error.keyValue ?? {})[0] ?? "";
      return res.status(409).json({ message: DUPLICATE_MESSAGES[field] ?? "That already exists" });
    }
    if (error instanceof SyntaxError) return res.status(400).json({ message: "Malformed JSON" });
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  };
  app.use(errors);
  return app;
}
