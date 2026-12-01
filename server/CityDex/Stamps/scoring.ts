import { RARITIES, type Rarity } from "./schema";

/** Starting rarity tier by OpenStreetMap category (0 common … 4 legendary). */
const CATEGORY_TIER: Record<string, number> = {
  amenity: 0,
  shop: 0,
  highway: 0,
  leisure: 1,
  natural: 1,
  building: 1,
  office: 1,
  tourism: 2,
  historic: 2,
  man_made: 2,
};

export const BASE_POINTS: Record<Rarity, number> = {
  common: 10,
  uncommon: 20,
  rare: 35,
  epic: 60,
  legendary: 100,
};

export const FIRST_FINDER_BONUS = 25;
export const QUEST_MULTIPLIER = 1.5;

/**
 * Rarity comes from the kind of place and how many explorers have collected
 * it: a place nobody has collected yet is one tier rarer, a place ten or more
 * people have collected is one tier more common.
 */
export function rarityFor(place: { category: string; collectCount: number }): Rarity {
  let tier = CATEGORY_TIER[place.category] ?? 1;
  if (place.collectCount === 0) tier += 1;
  if (place.collectCount >= 10) tier -= 1;
  tier = Math.max(0, Math.min(RARITIES.length - 1, tier));
  return RARITIES[tier];
}

export function pointsFor(rarity: Rarity, options: { firstFinder: boolean; quest: boolean }) {
  const base = BASE_POINTS[rarity] + (options.firstFinder ? FIRST_FINDER_BONUS : 0);
  return Math.round(base * (options.quest ? QUEST_MULTIPLIER : 1));
}
