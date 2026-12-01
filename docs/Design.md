# Design

This page is the **Design** wiki page for CityDex: the UML class diagram and the data model. Copy it into the repository's GitHub wiki as a page named `Design` (GitHub wikis render the Mermaid diagram below).

## UML class diagram

```mermaid
classDiagram
  direction LR

  class User {
    <<abstract>>
    +ObjectId _id
    +String username «unique, immutable»
    +String password «bcrypt hash, never returned»
    +String firstName
    +String lastName
    +String email «private»
    +String phone «private»
    +String bio
    +String avatar
    +Role role «discriminator»
    +Date createdAt
  }
  class Explorer {
    +String homeNeighborhood
    +Number weeklyGoal
  }
  class Curator {
    +String organization
    +String website
    +Boolean verified
  }
  class Admin {
    +String[] permissions
  }
  class Place {
    +String _id «OSM id: N/W/R + number»
    +String name
    +String displayName
    +String category
    +String type
    +Number lat
    +Number lng
    +String neighborhood
    +String city
    +String wikipedia
    +Number collectCount
    +Date firstCollectedAt
  }
  class Stamp {
    +ObjectId _id
    +Number rating «1–5»
    +String note
    +Rarity rarity
    +Number points
    +Boolean firstFinder
    +Date createdAt
  }
  class Quest {
    +ObjectId _id
    +String title
    +String description
    +Date startsOn
    +Date endsOn
  }
  class Follow {
    +ObjectId follower
    +ObjectId following
    +Date createdAt
  }
  class Bookmark {
    +ObjectId user
    +String place
    +Date createdAt
  }
  class Like {
    +ObjectId user
    +ObjectId stamp
    +Date createdAt
  }

  User <|-- Explorer
  User <|-- Curator
  User <|-- Admin

  Explorer "1" --> "*" Stamp : collects
  Place "1" --> "*" Stamp : is stamped in
  Curator "1" --> "*" Quest : publishes
  Place "1" --> "*" Quest : hosts
  Quest "0..1" --> "*" Stamp : completed by
  Place "0..1" --> "1" User : first collected by

  User "*" -- "*" User : follows (Follow)
  User "*" -- "*" Place : bookmarks (Bookmark)
  User "*" -- "*" Stamp : likes (Like)

  Follow ..> User
  Bookmark ..> User
  Bookmark ..> Place
  Like ..> User
  Like ..> Stamp
```

## Collections

| Collection | Mongoose model | Notes |
|---|---|---|
| `users` | `UserModel` + discriminators `ExplorerModel`, `CuratorModel`, `AdminModel` | One collection; `role` is the discriminator key. Each role has its own attributes. |
| `places` | `PlaceModel` | Local copy of an OpenStreetMap place, saved the first time someone stamps, bookmarks or adds a quest to it. `_id` is the OSM id, the same id the details page uses. |
| `stamps` | `StampModel` | Unique on `(user, place)`: one stamp per explorer per place. |
| `quests` | `QuestModel` | Belongs to a curator and a place. |
| `follows` | `FollowModel` | Join collection, unique on `(follower, following)`. |
| `bookmarks` | `BookmarkModel` | Join collection, unique on `(user, place)`. |
| `likes` | `LikeModel` | Join collection, unique on `(user, stamp)`. |
| `sessions` | connect-mongo | Express sessions. |

## How this meets the data model requirements (graduate level)

| Requirement | CityDex |
|---|---|
| 3 domain object models | `Place`, `Stamp`, `Quest` |
| 3 user models with distinct attributes | `Explorer` (homeNeighborhood, weeklyGoal), `Curator` (organization, website, verified), `Admin` (permissions) |
| 2 one-to-many relationships | Explorer → Stamps, Place → Stamps, Curator → Quests, Place → Quests, Quest → Stamps |
| 2 many-to-many relationships | User ↔ User (`follows`), User ↔ Place (`bookmarks`), User ↔ Stamp (`likes`) |
| At least 5 classes in the diagram | 11 classes |

## Scoring rules

- **Rarity** starts from the OpenStreetMap category (shops and cafés are common, parks uncommon, museums and monuments rare). It goes up a tier if nobody has collected the place yet, and down a tier once 10 or more explorers have.
- **Points**: common 10, uncommon 20, rare 35, epic 60, legendary 100. The first finder gets +25, and a stamp collected during an active quest at that place is worth 1.5×.

The code lives in `server/CityDex/Stamps/scoring.ts`.
