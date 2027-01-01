import type { BoostDefinition, BoostId } from "@/types/profile"

export const BOOSTS: Readonly<Record<BoostId, BoostDefinition>> = {
  "xp-30": { id: "xp-30", name: "Boost d'XP 30 minutes", short: "30 min", minutes: 30, price: 200, multiplier: 2 },
  "xp-60": { id: "xp-60", name: "Boost d'XP 1 heure", short: "1 h", minutes: 60, price: 350, multiplier: 2 },
  "xp-180": { id: "xp-180", name: "Boost d'XP 3 heures", short: "3 h", minutes: 180, price: 900, multiplier: 2 },
}

export const BOOST_LIST: readonly BoostDefinition[] = Object.values(BOOSTS)
