/* What a level opens, in the words of the game: only what is built in it, never a promise. */
import { DIFFICULTIES, type DifficultyId } from "@/game/data/difficulties"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { LEVEL_UNLOCKS, type FeatureId, type Unlocks } from "@/game/data/progression"
import { modOf } from "@/game/data/mods"
import { TUNES } from "@/game/data/stations"
import { ATTACHMENTS } from "@/game/weapons/attachments"
import { SLOT_LEVELS } from "@/shared/constants/classes"
import { formatNumber } from "@/engine/server/format"

/**
 * The features of the unlock table that no level-up announces: the ones the
 * game does not hold today (a player told of them would look for them in
 * vain), and the choice of the weapons of a class, which the casier offers at
 * every level already. Passed over in silence until the day each is built
 * where the table says, when its line comes back here and in `FEATURES`.
 */
export const NOT_ANNOUNCED: readonly FeatureId[] = [
  "daily-quests",
  "weekly-quest",
  "siege-mode",
  "crosshair",
  "fourth-mod",
  "fourth-daily-quest",
  "card-frame",
  "starting-main-weapon",
  "starting-sidearm",
]

/** The features that exist where the table says, as the player meets them. */
const FEATURES: Partial<Record<FeatureId, string>> = {
  medkits: "les trousses de soin à la station",
  grenades: "les grenades à la station",
  "armory-reroll": "le renouvellement de l’armurerie",
  forge: "la forge",
}

/** The slots of class, opened by the level alone: what the level-up says of the second and of the third, at the level `SLOT_LEVELS` opens each. */
const CLASS_SLOTS: Readonly<Record<number, string>> = { [SLOT_LEVELS[1]]: "le deuxième slot de classe", [SLOT_LEVELS[2]]: "le troisième slot de classe" }

const DIFFICULTY_LABELS: Readonly<Record<DifficultyId, string>> = {
  easy: DIFFICULTIES.easy.label,
  normal: DIFFICULTIES.normal.label,
  hard: DIFFICULTIES.hard.label,
  nightmare: DIFFICULTIES.nightmare.label,
}

const NOTHING: Unlocks = {
  level: 0,
  weapons: [],
  mods: [],
  tunes: [],
  difficulties: [],
  features: [],
}

/** What a level opens, as the unlock table says; nothing for a level left out. */
export const unlocksOfLevel = (level: number): Unlocks => LEVEL_UNLOCKS.find((row) => row.level === level) ?? { ...NOTHING, level }

const list = (parts: string[]) => parts.join(", ")

/** The lines of a level-up: what the level opens and the game holds, weapons, mods, tunes, attachments, difficulties, features and slots of class. */
export const levelUpLines = ({ level, weapons, mods, tunes, difficulties, features }: Unlocks): string[] => {
  const lines: string[] = []
  const built = features.filter((id) => !NOT_ANNOUNCED.includes(id) && FEATURES[id])
  const attachments = ATTACHMENTS.filter(({ unlock }) => "level" in unlock && unlock.level === level)

  const slot = CLASS_SLOTS[level]

  if (weapons.length) lines.push(`Armes : ${list(weapons.map((id) => KINGDOM_ARMS[id]?.name ?? id))}`)
  if (mods.length) lines.push(`Mods : ${list(mods.map((id) => modOf(id)?.name ?? id))}`)
  if (tunes.length) lines.push(`Réglages : ${list(tunes.map((stat) => TUNES[stat].name))}`)
  if (attachments.length) lines.push(`Accessoires : ${list(attachments.map(({ name }) => name))}`)
  if (difficulties.length) lines.push(`Difficultés : ${list(difficulties.map((id) => DIFFICULTY_LABELS[id]))}`)
  if (built.length) lines.push(`Ouvre ${list(built.map((id) => FEATURES[id]!))}`)
  if (slot) lines.push(`Ouvre ${slot}`)
  return lines
}

/** Nothing opens at this level. */
export const NOTHING_OPENED = "Ce niveau n’ouvre rien de nouveau."

/** The level at which a difficulty opens, `undefined` when none says so. */
export const difficultyLevel = (id: string): number | undefined => LEVEL_UNLOCKS.find((row) => row.difficulties.some((opened) => opened === id))?.level

/** What a difficulty shut waits for, as the player reads it. */
export const lockedAt = (level: number) => `Niveau ${formatNumber(level)}`
