import { SLOT_LEVELS } from "@/shared/constants/classes"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { LEVEL_UNLOCKS, PRESTIGE_LEVELS, type Unlocks } from "@/game/data/progression"
import { TUNES } from "@/game/data/stations"

export type UnlockKind = "weapon" | "tune" | "difficulty" | "feature" | "class" | "quest"

export interface Unlock {
  level: number
  kind: UnlockKind
  name: string
}

/** The name of a difficulty or of a characteristic as a line of the interface writes it: capitalised, not shouted. */
const sentence = (shouted: string) => shouted.charAt(0) + shouted.slice(1).toLocaleLowerCase("fr")

const opened = (level: number, kind: UnlockKind, name: string): Unlock => ({ level, kind, name })

/**
 * What the interface calls the features of the unlock table: the game names
 * them by their id alone. The others are left out until the game gives them
 * a name; the mods too, which the interface keeps no row for.
 */
const FEATURES: Readonly<Record<string, string>> = { "siege-mode": "Mode Siège", "fourth-mod": "4ᵉ mod" }
const QUESTS: Readonly<Record<string, string>> = { "weekly-quest": "Quête hebdomadaire", "fourth-daily-quest": "4ᵉ quête par jour" }

/** The slots of class and the level that opens each, as the interface calls them. */
const CLASS_SLOTS: readonly (readonly [level: number, name: string])[] = [
  [SLOT_LEVELS[1], "2ᵉ classe"],
  [SLOT_LEVELS[2], "3ᵉ classe"],
]

/** What one row of the unlock table opens, in the words of the interface: a class, the weapons, the difficulties, the characteristics and the features it names. */
const ofLevel = ({ level, weapons, tunes, difficulties, features }: Unlocks): Unlock[] => [
  ...CLASS_SLOTS.filter(([opens]) => opens === level).map(([, name]) => opened(level, "class", name)),
  ...weapons.map((id) => opened(level, "weapon", KINGDOM_ARMS[id]?.name ?? id)),
  ...difficulties.map((id) => opened(level, "difficulty", sentence(DIFFICULTIES[id].label))),
  ...tunes.map((stat) => opened(level, "tune", sentence(TUNES[stat].name))),
  ...features.flatMap((id) => (FEATURES[id] ? [opened(level, "feature", FEATURES[id])] : [])),
  ...features.flatMap((id) => (QUESTS[id] ? [opened(level, "quest", QUESTS[id])] : [])),
]

/** What each level opens, read off the unlock table of the game, then the prestige at the last level. */
export const UNLOCKS: readonly Unlock[] = [...LEVEL_UNLOCKS.flatMap(ofLevel), opened(PRESTIGE_LEVELS, "feature", "Prestige")]

export const nextUnlock = (level: number) => UNLOCKS.find((unlock) => unlock.level > level)
