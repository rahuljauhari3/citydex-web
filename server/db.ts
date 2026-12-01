import mongoose from "mongoose";

type MemoryServer = { getUri: (db?: string) => string; stop: () => Promise<boolean> };
let memory: MemoryServer | null = null;
let connectedUri = "";

/** The URI Mongoose connected to (the session store opens its own client to it). */
export const databaseUri = () => connectedUri;

/**
 * Connects Mongoose to DATABASE_CONNECTION_STRING (local MongoDB or Atlas).
 * Without one, development and tests start a throwaway in-memory MongoDB so
 * the app runs with nothing installed. Production always needs a real database.
 */
export async function connectDatabase(uri = process.env.DATABASE_CONNECTION_STRING) {
  let target = uri;
  if (!target) {
    if (process.env.SERVER_ENV === "production")
      throw new Error("Set DATABASE_CONNECTION_STRING to your MongoDB Atlas URI");
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    memory = await MongoMemoryServer.create();
    target = memory.getUri("citydex");
    console.log("No DATABASE_CONNECTION_STRING set: using an in-memory MongoDB (resets on restart)");
  }
  await mongoose.connect(target);
  connectedUri = target;
  return { usingMemory: memory !== null };
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  await memory?.stop();
  memory = null;
}
