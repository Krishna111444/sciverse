import { GAMES, type GameId, type Tier } from "@/lib/types";

// Pure entitlement logic — safe to import from client OR server components.
// (No Supabase / next/headers imports here.)

/** Can this tier play this game at all? */
export function canPlayGame(tier: Tier, game: GameId): boolean {
  const meta = GAMES.find((g) => g.id === game);
  if (!meta || meta.status === "coming-soon") return false;
  if (tier === "pro" || tier === "school") return true;
  return meta.status === "live" && meta.freeLevels > 0;
}

/** Can this tier play a specific level of a game? */
export function canPlayLevel(tier: Tier, game: GameId, level: number): boolean {
  const meta = GAMES.find((g) => g.id === game);
  if (!meta || meta.status === "coming-soon") return false;
  if (tier === "pro" || tier === "school") return level <= meta.totalLevels;
  return meta.status === "live" && level <= meta.freeLevels;
}

/** AI hints are a paid perk. */
export function canUseHints(tier: Tier): boolean {
  return tier === "pro" || tier === "school";
}
