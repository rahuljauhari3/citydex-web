export type Role = "EXPLORER" | "CURATOR" | "ADMIN";
export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";

export interface User {
  _id: string;
  username: string;
  firstName: string;
  lastName: string;
  /** Only present on your own profile (or for admins). */
  email?: string;
  phone?: string;
  bio: string;
  avatar: string;
  role: Role;
  homeNeighborhood?: string;
  weeklyGoal?: number;
  organization?: string;
  website?: string;
  verified?: boolean;
  permissions?: string[];
  createdAt: string;
}

export type UserSummary = Pick<
  User,
  "_id" | "username" | "firstName" | "lastName" | "avatar" | "role" | "organization" | "verified"
> & { bio?: string; createdAt?: string };

export interface UserStats {
  points: number;
  stamps: number;
  followers: number;
  following: number;
  bookmarks: number;
  quests: number;
}

/** A place saved in the CityDex database (a local copy of an OpenStreetMap place). */
export interface Place {
  _id: string;
  name: string;
  displayName: string;
  category: string;
  type: string;
  lat: number;
  lng: number;
  neighborhood: string;
  city: string;
  wikipedia: string;
  collectCount: number;
  firstCollectedBy?: string | null;
  firstCollectedAt?: string | null;
  bookmarkedAt?: string;
}

export type PlaceSummary = Pick<Place, "_id" | "name" | "neighborhood" | "city" | "category" | "type"> &
  Partial<Pick<Place, "lat" | "lng">>;

/** A place as returned by the remote OpenStreetMap Nominatim API. */
export interface RemotePlace {
  id: string;
  name: string;
  displayName: string;
  category: string;
  type: string;
  lat: number;
  lng: number;
  neighborhood: string;
  city: string;
  wikipedia: string;
  website: string;
  openingHours: string;
}

export interface Stamp {
  _id: string;
  user: UserSummary;
  place: PlaceSummary;
  quest: { _id: string; title: string } | null;
  rating: number;
  note: string;
  rarity: Rarity;
  points: number;
  firstFinder: boolean;
  createdAt: string;
  likes: number;
  liked: boolean;
}

export interface Quest {
  _id: string;
  curator: UserSummary;
  place: PlaceSummary;
  title: string;
  description: string;
  startsOn: string;
  endsOn: string;
  completions: number;
}

export interface AdminStats {
  users: Partial<Record<Role, number>>;
  places: number;
  stamps: number;
  quests: number;
  follows: number;
  bookmarks: number;
}
