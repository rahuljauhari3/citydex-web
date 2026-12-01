# CityDex

Collect your city, one place at a time. Search real places from OpenStreetMap, collect them as stamps with a rating and a note, follow other explorers, and run quests as a curator.

CS 5610 Web Development, Fall 2026: open-ended final project.

**Team Multi Head Attention** (CS 5610-02): Rahul Manish Jauhari, Aniket Sambher

| | |
|---|---|
| Live client | _add your Vercel URL_ |
| Live API | _add your Render URL_ |
| Design (UML + data model) | [Design wiki page](https://github.com/rahuljauhari3/citydex-web/wiki/Design) (source: [`docs/Design.md`](docs/Design.md)) |
| Design note + user guide | [`docs/Writeup.md`](docs/Writeup.md) |

## Stack

- **Client** (`client/`): Next.js 16 (App Router), React 19, Tailwind CSS 4, Zustand, axios, react-leaflet
- **Server** (`server/`): Node.js, Express 5, TypeScript (run with tsx), Mongoose 8, express-session + connect-mongo, bcryptjs
- **Database**: MongoDB (Atlas in production)
- **External APIs**: [OpenStreetMap Nominatim](https://nominatim.org/release-docs/latest/api/Overview/) for search and details, [Wikipedia REST](https://en.wikipedia.org/api/rest_v1/) for place summaries, OpenStreetMap tiles for maps

## Run it locally

Requires Node.js 20 or newer. No database install needed: without a connection string, the server starts an in-memory MongoDB and seeds demo data.

```bash
cd server && npm install && npm run dev
```

```bash
cd client && npm install && cp .env.example .env.local && npm run dev
```

Open http://localhost:3000. The API runs on http://localhost:4000.

To use a real database, set `DATABASE_CONNECTION_STRING` in `server/.env` (see `server/.env.example`) and run `npm run seed` once to load the demo data.

### Demo accounts

Every seeded account uses the password in `SEED_PASSWORD` in [`server/CityDex/Database/seed.ts`](server/CityDex/Database/seed.ts).

| Username | Role |
|---|---|
| `admin` | Admin |
| `maya`, `theo`, `priya`, `jordan` | Explorer |
| `backbaywalks` (verified), `harborside` | Curator |

## Tests

```bash
cd server && npm test
```

The API tests (`server/tests/api.test.ts`) cover sign-up and sign-in, role checks, hidden private fields, the username lock, collecting, quests, follows, bookmarks, likes, admin actions and account deletion. They run against an in-memory MongoDB.

## Deploy

1. **MongoDB Atlas**: create a free cluster, a database user, and allow access from anywhere (`0.0.0.0/0`), which Render needs. Copy the `mongodb+srv://…/citydex` connection string.
2. **Render (API)**: create a Blueprint from this repository. [`render.yaml`](render.yaml) points at `server/`. Set `DATABASE_CONNECTION_STRING` and `CLIENT_URL` (your Vercel URL). `SEED_IF_EMPTY=true` loads the demo data on the first start.
3. **Vercel (client)**: import the repository with **Root Directory** `client` and set `NEXT_PUBLIC_HTTP_SERVER` to the Render URL (for example `https://citydex-server.onrender.com`).
4. Put both URLs in the table at the top and in `client/lib/site.ts`.

The browser never calls Render directly. It calls `/api/*` on the Vercel site, and `client/next.config.ts` forwards those requests to `NEXT_PUBLIC_HTTP_SERVER`. That keeps the session cookie first-party, so sign-in also works in Safari and incognito windows, which block third-party cookies. Render's free tier sleeps when idle, so the first request after a while can take up to a minute.

## Project layout

```
client/
  app/                 pages: / login register profile profile/[uid] search details/[pid] dex map curator admin privacy about
  components/          Navigation, cards, forms, ProfileView, StampForm, QuestForm, LeafletMap, RequireRole, ui
  services/            web service clients: users, places, stamps, quests (our API), nominatim, wikipedia (remote)
  stores/              Zustand account store
  lib/                 http client, formatting, useAsync, site info
server/
  index.ts, app.ts     startup, Express app, sessions, error handling
  CityDex/             one folder per domain: Users, Places, Stamps, Quests, Follows, Bookmarks, Admin
                       (schema.ts, model.ts, dao.ts, routes.ts)
  CityDex/Database/    seed data (places.json from OpenStreetMap) and seed script
  tests/               API integration tests
docs/                  Design (UML) and write-up
```

## Requirements checklist

| Requirement | Where |
|---|---|
| Home at `/`, generic content when signed out, personal content when signed in | `client/app/page.tsx` |
| Login `/login`, register `/register` with role choice | `client/app/login`, `client/app/register` |
| Profile `/profile` (own, editable, shows email and phone) and `/profile/{id}` (public, private fields hidden) | `client/components/ProfileView.tsx` |
| Search `/search` and `/search?criteria=…` against a remote API | `client/app/search`, `client/services/nominatim.ts` |
| Details `/details/{id}` from the remote API, plus local stamps linking to user profiles | `client/app/details/[pid]` |
| At least one page needs login | `/dex` (explorers), `/curator`, `/admin` |
| Login asked only when identity is needed | collect, bookmark, follow, high five, quests |
| 3 roles with different UIs | Explorer (Dex, collect), Curator (quests), Admin (users, moderation) |
| Privacy policy on first visit and always linked | `client/components/PrivacyBanner.tsx`, `/privacy` |
| Data model: 3 domain models, 3 user models, one-to-many and many-to-many relationships | [`docs/Design.md`](docs/Design.md) |
