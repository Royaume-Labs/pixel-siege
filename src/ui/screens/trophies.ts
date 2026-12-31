/** Kills a weapon needs for each trophy. */
export const TROPHY_TIERS = [
  { id: "none", name: "Aucun", kills: 0 },
  { id: "bronze", name: "Bronze", kills: 150 },
  { id: "silver", name: "Argent", kills: 750 },
  { id: "gold", name: "Or", kills: 7500 },
  { id: "platinum", name: "Platine", kills: 15000 },
] as const

export type TrophyTier = (typeof TROPHY_TIERS)[number]["id"]

/** The tier `kills` has reached, and the one to aim for. */
export const trophyOf = (kills: number) => {
  let index = 0

  while (kills >= (TROPHY_TIERS[index + 1]?.kills ?? Infinity)) index++

  return {
    tier: TROPHY_TIERS[index],
    next: TROPHY_TIERS[index + 1] ?? null,
  }
}
