import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose, { type Types } from "mongoose";
import { pathToFileURL } from "node:url";
import { BookmarkModel } from "../Bookmarks/model";
import { FollowModel } from "../Follows/model";
import { PlaceModel } from "../Places/model";
import { QuestModel } from "../Quests/model";
import { LikeModel, StampModel } from "../Stamps/model";
import { pointsFor, rarityFor } from "../Stamps/scoring";
import { modelForRole, UserModel } from "../Users/model";
import type { Role } from "../Users/schema";
import data from "./places.json" with { type: "json" };

/**
 * Demo accounts. Every seeded account uses the password below; it exists
 * only for local development and grading demos.
 */
export const SEED_PASSWORD = "citydex123";

const USERS: { username: string; role: Role; [key: string]: unknown }[] = [
  { username: "admin", role: "ADMIN", firstName: "Avery", lastName: "Stone", email: "admin@citydex.example", avatar: "🛡️", bio: "Keeps CityDex friendly." },
  { username: "maya", role: "EXPLORER", firstName: "Maya", lastName: "Chen", email: "maya@citydex.example", phone: "617-555-0101", avatar: "🦊", homeNeighborhood: "Back Bay", weeklyGoal: 4, bio: "Morning runner, museum fan." },
  { username: "theo", role: "EXPLORER", firstName: "Theo", lastName: "Grant", email: "theo@citydex.example", phone: "617-555-0102", avatar: "🐢", homeNeighborhood: "North End", weeklyGoal: 2, bio: "Here for the pastries." },
  { username: "priya", role: "EXPLORER", firstName: "Priya", lastName: "Patel", email: "priya@citydex.example", avatar: "🦉", homeNeighborhood: "Cambridge", weeklyGoal: 5, bio: "Collecting every park in the Emerald Necklace." },
  { username: "jordan", role: "EXPLORER", firstName: "Jordan", lastName: "Lee", email: "jordan@citydex.example", avatar: "🐝", homeNeighborhood: "South Boston", weeklyGoal: 3 },
  { username: "backbaywalks", role: "CURATOR", firstName: "Sam", lastName: "Rivera", email: "sam@backbaywalks.example", avatar: "🗺️", organization: "Back Bay Walking Club", website: "https://backbaywalks.example", verified: true, bio: "Free weekend walks around Back Bay and the Common." },
  { username: "harborside", role: "CURATOR", firstName: "Lee", lastName: "Okafor", email: "lee@harborside.example", avatar: "⚓", organization: "Harborside Heritage Tours", website: "https://harborside.example", verified: false, bio: "History walks from the North End to Charlestown." },
];

// [username, placeId, rating, note, days ago]
const STAMPS: [string, string, number, string, number][] = [
  ["maya", "R17995454", 5, "Sunrise loop around the Frog Pond.", 13],
  ["maya", "W23787885", 5, "Swan boats weren't out yet, still gorgeous.", 12],
  ["maya", "R63938", 4, "Spent two hours in the Art of the Americas wing.", 9],
  ["maya", "W29650851", 5, "The courtyard is unreal.", 6],
  ["maya", "R63755", 4, "Bates Hall reading room is worth the trip.", 2],
  ["theo", "N2430572068", 5, "Lobster tail. No regrets.", 11],
  ["theo", "W29650592", 4, "Climbed up to see the lantern window.", 10],
  ["theo", "W29551702", 3, "Busy, but the market food is good.", 5],
  ["theo", "W212124093", 5, "294 steps to the top!", 1],
  ["priya", "R64871", 5, "Lilac Sunday came early this year.", 14],
  ["priya", "R17995454", 4, "Picnic by the Parkman Bandstand.", 8],
  ["priya", "W236603393", 5, "Had to say hi to Mrs. Mallard.", 7],
  ["priya", "R11192367", 4, "Windy walk around Pleasure Bay.", 3],
  ["jordan", "R11188464", 5, "Green Monster seats!", 4],
  ["jordan", "W508557869", 4, "Best view is from the North Point Park side.", 0],
];

const FOLLOWS: [string, string][] = [
  ["maya", "priya"], ["maya", "theo"], ["priya", "maya"], ["theo", "maya"],
  ["jordan", "maya"], ["jordan", "theo"], ["maya", "backbaywalks"], ["priya", "backbaywalks"],
];

const BOOKMARKS: [string, string][] = [
  ["maya", "W818143478"], ["maya", "W29718019"], ["theo", "R17336107"],
  ["priya", "W29650851"], ["jordan", "R17995454"], ["jordan", "R63938"],
];

const LIKES: [string, number][] = [["priya", 0], ["theo", 0], ["maya", 5], ["maya", 9], ["jordan", 8], ["priya", 3], ["maya", 13]];

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000);

export async function isEmpty() {
  return (await UserModel.estimatedDocumentCount()) === 0;
}

export async function seedDatabase() {
  const password = await bcrypt.hash(SEED_PASSWORD, 10);
  const ids = new Map<string, Types.ObjectId>();
  for (const { role, ...user } of USERS) {
    const doc = await modelForRole(role).create({ ...user, password });
    ids.set(user.username, doc._id);
  }
  const id = (username: string) => ids.get(username)!;

  await PlaceModel.insertMany(data.places);

  const now = new Date();
  const quests = await QuestModel.insertMany([
    { curator: id("backbaywalks"), place: "R17995454", title: "Common Loop Week", description: "Collect Boston Common this week for 1.5× points.", startsOn: daysAgo(3), endsOn: daysAgo(-10) },
    { curator: id("backbaywalks"), place: "W818143478", title: "Cobblestone Challenge", description: "Find Acorn Street, the most photographed lane in Boston.", startsOn: daysAgo(1), endsOn: daysAgo(-14) },
    { curator: id("harborside"), place: "W212124093", title: "Climb the Monument", description: "All 294 steps. Collect it at the top.", startsOn: daysAgo(2), endsOn: daysAgo(-7) },
    { curator: id("harborside"), place: "W29650592", title: "Two If By Sea", description: "Fall history walk at Old North Church.", startsOn: daysAgo(30), endsOn: daysAgo(20) },
  ]);
  const activeQuestAt = (placeId: string, at: Date) =>
    quests.find((q) => q.place === placeId && q.startsOn <= at && q.endsOn >= at);

  const counts = new Map<string, number>();
  const sorted = [...STAMPS].sort((a, b) => b[4] - a[4]);
  const stampIds: Types.ObjectId[] = [];
  for (const [username, placeId, rating, note, ago] of sorted) {
    const place = data.places.find((p) => p._id === placeId)!;
    const collectCount = counts.get(placeId) ?? 0;
    const createdAt = daysAgo(ago);
    const quest = activeQuestAt(placeId, createdAt);
    const rarity = rarityFor({ category: place.category, collectCount });
    const firstFinder = collectCount === 0;
    const stamp = await StampModel.create({
      user: id(username), place: placeId, quest: quest?._id ?? null, rating, note, rarity, firstFinder,
      points: pointsFor(rarity, { firstFinder, quest: !!quest }),
    });
    // createdAt is immutable in Mongoose, so backdate through the driver.
    await StampModel.collection.updateOne({ _id: stamp._id }, { $set: { createdAt, updatedAt: createdAt } });
    if (firstFinder)
      await PlaceModel.updateOne({ _id: placeId }, { $set: { firstCollectedBy: id(username), firstCollectedAt: createdAt } });
    counts.set(placeId, collectCount + 1);
    stampIds.push(stamp._id);
  }
  for (const [placeId, count] of counts) await PlaceModel.updateOne({ _id: placeId }, { $set: { collectCount: count } });

  await FollowModel.insertMany(FOLLOWS.map(([a, b]) => ({ follower: id(a), following: id(b) })));
  await BookmarkModel.insertMany(BOOKMARKS.map(([u, p]) => ({ user: id(u), place: p })));
  await LikeModel.insertMany(LIKES.map(([u, i]) => ({ user: id(u), stamp: stampIds[i] })));
  // Spread sign-up dates so "newest members" has an order.
  for (const [i, { username }] of USERS.entries())
    await UserModel.collection.updateOne({ _id: id(username) }, { $set: { createdAt: daysAgo(30 - i * 3) } });
  return { users: USERS.length, places: data.places.length, stamps: STAMPS.length, quests: quests.length, now };
}

/** `npm run seed`: wipes DATABASE_CONNECTION_STRING's CityDex data and reseeds it. */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const uri = process.env.DATABASE_CONNECTION_STRING;
  if (!uri) throw new Error("Set DATABASE_CONNECTION_STRING to seed a database");
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
  console.log(await seedDatabase());
  await mongoose.disconnect();
}
