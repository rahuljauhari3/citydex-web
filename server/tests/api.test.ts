import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import bcrypt from "bcryptjs";
import { createApp } from "../app";
import { connectDatabase, disconnectDatabase } from "../db";
import { AdminModel } from "../CityDex/Users/model";

let server: Server;
let base: string;

before(async () => {
  delete process.env.DATABASE_CONNECTION_STRING;
  await connectDatabase();
  await AdminModel.create({ username: "root", password: await bcrypt.hash("rootpass", 10), email: "root@test.example" });
  server = createApp().listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing server address");
  base = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
  await disconnectDatabase();
});

type Result = { status: number; body: any; cookie: string };

async function request(path: string, method = "GET", body?: unknown, cookie?: string): Promise<Result> {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
    cookie: response.headers.get("set-cookie")?.split(";")[0] ?? cookie ?? "",
  };
}

const PLACE = { name: "Boston Common", category: "leisure", type: "park", lat: 42.355, lng: -71.066, neighborhood: "Beacon Hill", city: "Boston" };
let maya: Result, theo: Result, curator: Result, admin: Result;

test("sign up explorers and a curator", async () => {
  maya = await request("/api/users/signup", "POST", {
    username: "Maya", password: "secret1", email: "maya@test.example", phone: "617-555-0100", role: "EXPLORER", homeNeighborhood: "Back Bay",
  });
  assert.equal(maya.status, 201);
  assert.equal(maya.body.username, "maya");
  assert.equal(maya.body.role, "EXPLORER");
  assert.equal(maya.body.password, undefined);
  assert.ok(maya.cookie);

  theo = await request("/api/users/signup", "POST", { username: "theo", password: "secret2", email: "theo@test.example", role: "EXPLORER" });
  curator = await request("/api/users/signup", "POST", {
    username: "walks", password: "secret3", email: "walks@test.example", role: "CURATOR", organization: "Walking Club",
  });
  assert.equal(curator.status, 201);
  assert.equal(curator.body.organization, "Walking Club");
  assert.equal(curator.body.verified, false);
});

test("rejects admin self-signup, duplicate usernames and bad input", async () => {
  const self = await request("/api/users/signup", "POST", { username: "boss", password: "secret", email: "b@test.example", role: "ADMIN" });
  assert.equal(self.status, 403);
  const dup = await request("/api/users/signup", "POST", { username: "maya", password: "secret", email: "m2@test.example", role: "EXPLORER" });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.message, "That username is taken");
  const email = await request("/api/users/signup", "POST", { username: "nomail", password: "secret", email: "nope", role: "EXPLORER" });
  assert.equal(email.status, 400);
  assert.equal(email.body.message, "Enter a valid email address");
  const curatorOrg = await request("/api/users/signup", "POST", { username: "noorg", password: "secret", email: "o@test.example", role: "CURATOR" });
  assert.equal(curatorOrg.status, 400);
});

test("profiles hide email and phone from other users", async () => {
  const own = await request("/api/users/profile", "GET", undefined, maya.cookie);
  assert.equal(own.body.email, "maya@test.example");
  const other = await request(`/api/users/${maya.body._id}`, "GET", undefined, theo.cookie);
  assert.equal(other.status, 200);
  assert.equal(other.body.email, undefined);
  assert.equal(other.body.phone, undefined);
  const anon = await request(`/api/users/${maya.body._id}`);
  assert.equal(anon.body.username, "maya");
  assert.equal(anon.body.email, undefined);
});

test("profile updates keep the username", async () => {
  const renamed = await request("/api/users/profile", "PUT", { username: "maya2" }, maya.cookie);
  assert.equal(renamed.status, 400);
  const updated = await request("/api/users/profile", "PUT", { bio: "Runner", weeklyGoal: 4, organization: "ignored" }, maya.cookie);
  assert.equal(updated.status, 200);
  assert.equal(updated.body.bio, "Runner");
  assert.equal(updated.body.weeklyGoal, 4);
  assert.equal(updated.body.organization, undefined);
});

test("collecting needs an explorer session", async () => {
  const anonSave = await request("/api/places/R17995454", "PUT", PLACE);
  assert.equal(anonSave.status, 401);
  const saved = await request("/api/places/R17995454", "PUT", PLACE, maya.cookie);
  assert.equal(saved.status, 200);
  assert.equal(saved.body._id, "R17995454");
  const anon = await request("/api/places/R17995454/stamps", "POST", { rating: 5 });
  assert.equal(anon.status, 401);
  const asCurator = await request("/api/places/R17995454/stamps", "POST", { rating: 5 }, curator.cookie);
  assert.equal(asCurator.status, 403);
});

test("explorers collect a place once; first finder gets a bonus", async () => {
  const first = await request("/api/places/R17995454/stamps", "POST", { rating: 5, note: "Frog Pond" }, maya.cookie);
  assert.equal(first.status, 201);
  assert.equal(first.body.firstFinder, true);
  assert.equal(first.body.rarity, "rare");
  assert.equal(first.body.points, 60);
  assert.equal(first.body.place.name, "Boston Common");
  assert.equal(first.body.user.username, "maya");
  const again = await request("/api/places/R17995454/stamps", "POST", { rating: 4 }, maya.cookie);
  assert.equal(again.status, 409);
  const bad = await request("/api/places/R17995454/stamps", "POST", { rating: 9 }, theo.cookie);
  assert.equal(bad.status, 400);
  const place = await request("/api/places/R17995454");
  assert.equal(place.body.collectCount, 1);
  assert.equal(place.body.firstCollectedBy, maya.body._id);
});

test("curators run quests that multiply points", async () => {
  const today = new Date().toISOString().slice(0, 10);
  const byExplorer = await request("/api/places/R17995454/quests", "POST", { title: "Loop", startsOn: today, endsOn: today }, theo.cookie);
  assert.equal(byExplorer.status, 403);
  const quest = await request("/api/places/R17995454/quests", "POST", { title: "Common Loop", startsOn: today, endsOn: today }, curator.cookie);
  assert.equal(quest.status, 201);
  assert.equal(quest.body.curator.username, "walks");
  const stamp = await request("/api/places/R17995454/stamps", "POST", { rating: 4 }, theo.cookie);
  assert.equal(stamp.body.quest.title, "Common Loop");
  assert.equal(stamp.body.points, 30); // uncommon 20 × 1.5
  const completions = await request(`/api/quests/${quest.body._id}/stamps`);
  assert.equal(completions.body.length, 1);
  const active = await request("/api/quests?active=true");
  assert.equal(active.body[0].completions, 1);
  const mine = await request("/api/users/current/quests", "GET", undefined, curator.cookie);
  assert.equal(mine.body.length, 1);
});

test("follow, bookmark and like", async () => {
  assert.equal((await request(`/api/users/current/following/${maya.body._id}`, "PUT", undefined, theo.cookie)).status, 200);
  assert.equal((await request(`/api/users/current/following/${theo.body._id}`, "PUT", undefined, theo.cookie)).status, 400);
  const followers = await request(`/api/users/${maya.body._id}/followers`);
  assert.deepEqual(followers.body.map((u: { username: string }) => u.username), ["theo"]);
  const feed = await request("/api/users/current/feed", "GET", undefined, theo.cookie);
  assert.equal(feed.body[0].user.username, "maya");

  assert.equal((await request("/api/users/current/bookmarks/R17995454", "PUT", undefined, theo.cookie)).body.bookmarked, true);
  const bookmarks = await request(`/api/users/${theo.body._id}/bookmarks`);
  assert.equal(bookmarks.body[0].name, "Boston Common");
  const who = await request("/api/places/R17995454/bookmarks");
  assert.equal(who.body[0].username, "theo");

  const stampId = feed.body[0]._id;
  assert.equal((await request(`/api/stamps/${stampId}/likes`, "PUT", undefined, theo.cookie)).body.likes, 1);
  const liked = await request(`/api/stamps/${stampId}`, "GET", undefined, theo.cookie);
  assert.equal(liked.body.liked, true);
  const theoLikes = await request(`/api/users/${theo.body._id}/likes`);
  assert.deepEqual(theoLikes.body.map((s: { _id: string }) => s._id), [stampId]);
  assert.equal((await request(`/api/stamps/${stampId}/likes`, "DELETE", undefined, theo.cookie)).body.likes, 0);

  const stats = await request(`/api/users/${maya.body._id}/stats`);
  assert.deepEqual(stats.body, { points: 60, stamps: 1, followers: 1, following: 0, bookmarks: 0, quests: 0 });
});

test("only owners or admins edit and delete stamps", async () => {
  const [stamp] = (await request(`/api/users/${maya.body._id}/stamps`)).body;
  assert.equal((await request(`/api/stamps/${stamp._id}`, "PUT", { note: "hacked" }, theo.cookie)).status, 403);
  const edited = await request(`/api/stamps/${stamp._id}`, "PUT", { note: "Frog Pond at sunrise" }, maya.cookie);
  assert.equal(edited.body.note, "Frog Pond at sunrise");
  assert.equal((await request("/api/stamps/not-an-id")).status, 404);
});

test("admins manage roles; everyone else gets 403", async () => {
  admin = await request("/api/users/signin", "POST", { username: "root", password: "rootpass" });
  assert.equal(admin.status, 200);
  assert.equal(admin.body.role, "ADMIN");
  assert.equal((await request("/api/admin/stats", "GET", undefined, maya.cookie)).status, 403);
  const stats = await request("/api/admin/stats", "GET", undefined, admin.cookie);
  assert.equal(stats.body.users.EXPLORER, 2);
  const promoted = await request(`/api/users/${theo.body._id}/role`, "PUT", { role: "CURATOR" }, admin.cookie);
  assert.equal(promoted.body.role, "CURATOR");
  assert.equal(promoted.body.organization, "Independent curator");
  const verified = await request(`/api/users/${curator.body._id}/verified`, "PUT", { verified: true }, admin.cookie);
  assert.equal(verified.body.verified, true);
  const asAdmin = await request(`/api/users/${maya.body._id}`, "GET", undefined, admin.cookie);
  assert.equal(asAdmin.body.email, "maya@test.example");
});

test("wrong passwords fail and sign out ends the session", async () => {
  assert.equal((await request("/api/users/signin", "POST", { username: "maya", password: "nope" })).status, 401);
  assert.equal((await request("/api/users/signout", "POST", undefined, maya.cookie)).status, 204);
  assert.equal((await request("/api/users/profile", "GET", undefined, maya.cookie)).status, 401);
});

test("deleting an account removes its stamps", async () => {
  const del = await request(`/api/users/${maya.body._id}`, "DELETE", undefined, admin.cookie);
  assert.equal(del.status, 204);
  assert.equal((await request(`/api/users/${maya.body._id}`)).status, 404);
  const place = await request("/api/places/R17995454");
  assert.equal(place.body.collectCount, 1);
});
