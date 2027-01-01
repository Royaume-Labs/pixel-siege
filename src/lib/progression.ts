const FIRST_LEVEL_XP = 500
const LEVEL_XP_RISE = 200

export const PRESTIGE_LEVELS = 50

/** What a level costs, from the first: five hundred, two hundred more each time. */
export const xpForLevel = (level: number) => FIRST_LEVEL_XP + LEVEL_XP_RISE * (Math.max(1, level) - 1)

/** The price of going from `level` to the next one. */
export const levelCost = (level: number) => (level >= PRESTIGE_LEVELS ? 0 : xpForLevel(level + 1))

export const cumulativeXp = (level: number) => FIRST_LEVEL_XP * level + (LEVEL_XP_RISE / 2) * level * (level - 1)

export const levelShare = (standing: { level: number; into: number }) => {
  const cost = levelCost(standing.level)
  return cost > 0 ? Math.max(0, Math.min(1, standing.into / cost)) : 1
}

export interface StandingLike {
  level: number
  prestige: number
  into: number
}

/** The standing after a gain of XP: the levels passed are taken out of the XP, the last level kept until a prestige. */
export const addXp = (standing: StandingLike, gained: number) => {
  let level = standing.level
  let into = standing.into + gained
  while (level < PRESTIGE_LEVELS && into >= xpForLevel(level + 1)) {
    into -= xpForLevel(level + 1)
    level += 1
  }
  return {
    level,
    prestige: standing.prestige,
    into,
    needed: levelCost(level),
    ready: level >= PRESTIGE_LEVELS,
  }
}
