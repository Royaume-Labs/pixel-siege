/* What a player without a profile has open, and how the game asks what is. */
import { DIFFICULTIES, type DifficultyId } from "@/game/data/difficulties"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { MODS } from "@/game/data/mods"
import { PRESTIGE_LEVELS, unlocksAt, type FeatureId, type Unlocks } from "@/game/data/progression"
import { TUNES, type TuneStat } from "@/game/data/stations"
import { deepFreeze } from "@/shared/utils/deep-freeze"

/** Everything open: every weapon in play, mod, tune, difficulty and feature. */
export const EVERYTHING_OPEN: Unlocks = deepFreeze({
  level: PRESTIGE_LEVELS,
  weapons: Object.keys(KINGDOM_ARMS),
  mods: MODS.map(({ id }) => id),
  tunes: Object.keys(TUNES) as TuneStat[],
  difficulties: Object.keys(DIFFICULTIES) as DifficultyId[],
  features: unlocksAt(PRESTIGE_LEVELS).features,
})

/** Whether a feature is open. */
export const hasFeature = (unlocks: Unlocks, feature: FeatureId): boolean => unlocks.features.includes(feature)

/** Whether a weapon is open. */
export const isUnlocked = (unlocks: Unlocks, id: string): boolean => unlocks.weapons.includes(id)
