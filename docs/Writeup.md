# CityDex: design note and user guide

## Goals

CityDex turns walking around a city into a collection. Anyone can search real places (parks, murals, museums, bakeries) from OpenStreetMap and see what other people found there. Explorers collect places as **stamps** with a rating and a note. Curators (walking clubs, tour groups, local organizations) publish **quests** that send explorers to a place for bonus points. Admins keep the community healthy.

The project is the open-ended option of the CS 5610 final project: a full-stack app built on an external API, with social features (follows, high fives, bookmarks, reviews) and three user roles.

## Architecture

```
Browser ── axios ──▶ Next.js client (Vercel) ── /api/* rewrite, cookies ──▶ Express API (Render) ── Mongoose ──▶ MongoDB Atlas
   │
   └── axios (no cookies) ──▶ OpenStreetMap Nominatim (search, lookup) and Wikipedia (summaries)
```

- **Client** (`client/`): Next.js App Router, React, Tailwind CSS v4, Zustand. Pages are client components that load data through services (`client/services/*`). The signed-in account lives in one Zustand store (`client/stores/accountStore.ts`). Everything else that a page shows is encoded in the URL (`/search?criteria=…`, `/details/{id}`, `/profile/{id}`, `/dex?rarity=…`, `/admin?q=…&role=…`), so a reload shows the same thing.
- **API proxy**: the browser calls `/api/*` on the client's own domain, and `client/next.config.ts` rewrites those requests to the Express server. The session cookie stays first-party, so browsers that block third-party cookies still keep you signed in.
- **Server** (`server/`): Express 5 in TypeScript. Each domain folder under `server/CityDex/` has a schema, model, DAO and routes, the same layout as the Kambaz server. Sessions are stored in MongoDB with connect-mongo. Errors are returned as `{ message }` with a meaningful status code.
- **External APIs**: search and details call Nominatim straight from the browser, so results really come from the remote API. The local database only stores a place once someone acts on it, and search results are augmented with local data ("Collected by 3 explorers").

## Design decisions

- **One `users` collection with Mongoose discriminators.** Login, follows and likes work the same for every role, while each role still has its own attributes and validation (curators must have an organization).
- **The OpenStreetMap id is the place `_id`.** The same id appears in `/details/{id}`, the Nominatim lookup call and the database, so there's no mapping table. The client saves the remote data (`PUT /api/places/:pid`) right before a stamp, bookmark or quest is created.
- **One stamp per explorer per place**, enforced by a unique index. Revisiting means editing your stamp's rating and note.
- **Private fields are removed on the server.** `visibleUser()` strips email and phone unless the viewer is that user or an admin, so other users' private data never reaches the browser.
- **Passwords** are bcrypt hashes with `select: false`, so they are never returned by queries. Usernames are `immutable` in the schema and the API rejects changes.
- **Anonymous first.** Home, search, details, profiles and the map work without an account. Collecting, bookmarking, following, high fives and quests ask you to sign in and bring you back to the same page afterwards (`/login?next=…`). The Dex, Curator and Admin pages require the matching role.

## REST API

| Method | Path | Who |
|---|---|---|
| POST | `/api/users/signup`, `/api/users/signin`, `/api/users/signout` | anyone |
| GET, PUT | `/api/users/profile` | signed in |
| GET | `/api/users?role=&q=&sort=newest&limit=` | anyone |
| GET | `/api/users/:uid`, `/api/users/:uid/stats` | anyone (private fields hidden) |
| DELETE | `/api/users/:uid` | self or admin |
| PUT | `/api/users/:uid/role`, `/api/users/:uid/verified` | admin |
| GET | `/api/users/:uid/followers`, `/api/users/:uid/following` | anyone |
| PUT, DELETE | `/api/users/current/following/:otherId` | signed in |
| GET | `/api/users/:uid/bookmarks` | anyone |
| PUT, DELETE | `/api/users/current/bookmarks/:pid` | signed in |
| GET | `/api/users/:uid/stamps`, `/api/users/current/feed` | anyone / signed in |
| GET | `/api/users/:uid/likes` (stamps the user high-fived) | anyone |
| GET | `/api/users/:uid/quests` | anyone |
| GET | `/api/places?sort=&limit=&ids=` | anyone |
| GET, PUT | `/api/places/:pid` | anyone / signed in |
| GET, POST | `/api/places/:pid/stamps` | anyone / explorer |
| GET, POST | `/api/places/:pid/quests` | anyone / curator |
| GET | `/api/places/:pid/bookmarks` | anyone |
| GET | `/api/stamps?limit=`, `/api/stamps/:sid` | anyone |
| PUT, DELETE | `/api/stamps/:sid` | owner (delete: owner or admin) |
| PUT, DELETE | `/api/stamps/:sid/likes` | signed in |
| GET | `/api/quests?active=true`, `/api/quests/:qid`, `/api/quests/:qid/stamps` | anyone |
| PUT, DELETE | `/api/quests/:qid` | owning curator or admin |
| GET | `/api/admin/stats` | admin |

## User guide

### Everyone (no account needed)
1. **Home** (`/`) shows what was just collected, active quests, popular places and the newest members. Use the search box to find a place.
2. **Search** (`/search`) looks up places on OpenStreetMap. Each result says how many explorers collected it. Open one to see its details.
3. **Details** (`/details/{id}`) shows the place's description and photo from Wikipedia, a map, every stamp and review (with links to each explorer), quests running there, and who bookmarked it.
4. **Profiles** (`/profile/{id}`) show a user's stamps, quests, bookmarks, followers and following. Email and phone are hidden.
5. **Map** (`/map`) shows every place saved on CityDex.

### Explorers
1. **Register** (`/register`) and choose *Explorer*.
2. On a place's details page, pick a star rating, add an optional note and press **Collect stamp**. You get points for the place's rarity, +25 if you're the first finder, and 1.5× during a quest.
3. **Bookmark** places to visit later, **follow** other explorers from their profiles, and give stamps a 🙌 high five.
4. **My Dex** (`/dex`) lists your stamps with totals by rarity. Filter by rarity with the buttons.
5. **Home** shows your progress toward your weekly goal and a feed from the people you follow.

### Curators
1. Register and choose *Curator*. Your organization name is required. An admin can mark you as verified.
2. Find a place, open its details page and press **New quest**: give it a title, a description and the dates it runs.
3. **My Quests** (`/curator`) lists your quests with completion counts. Edit or delete them, or open the list of explorers who completed each one.

### Admins
1. Admin accounts can't be created by signing up. An existing admin promotes a user from the Admin page.
2. **Admin** (`/admin`) shows totals, lets you search users (by name or role), change roles, verify curators, delete accounts, and remove recent stamps.

### Your account
- **Profile** (`/profile`) shows your private details (email and phone). **Edit profile** changes your name, contact details, bio, avatar, role-specific fields and password. Usernames can't be changed.
- **Delete account** removes your stamps, bookmarks, follows, high fives and quests.
- The **privacy policy** appears on your first visit and is linked in the footer of every page.
