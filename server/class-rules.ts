/*
 * The rules of a class, as numbers and booleans: what a slot needs to be open,
 * the class a player starts with, what a weapon may enter a class with, and
 * the levels of workbench and the attachments a weapon takes. The profile
 * API refuses on them.
 */
import { isInPlay } from "@/game/data/kingdom-arms"
import { weaponsAt } from "@/game/data/progression"
import { RARITIES } from "@/game/data/rarities"
import { SIDEARMS } from "@/game/data/sidearms"
import { TUNE_LEVELS, tunesOf, type Tunes, type TuneStat } from "@/game/data/stations"
import { ATTACHMENT_MOUNTS, attachmentsFor, attachmentOf, type AttachmentMount } from "@/game/weapons/attachments"
import { buildWeaponDefinitions } from "@/game/weapons/weapon-arsenal"
import type { ClassRow, ClassWeapon } from "./game-store.ts"

export const SLOTS = 3
/** The level at which each slot of class opens: the second at 10, the third at 20. */
export const SLOT_LEVELS: readonly number[] = [0, 10, 20]
/** A class is named with a player, at most this long. */
export const NAME_MAX = 24

const TUNEABLE = new Map(buildWeaponDefinitions().map((definition) => [definition.id, definition]))
const TUNES_BY_ID = new Map<string, readonly TuneStat[]>([...TUNEABLE.keys()].map((id) => [id, tunesOf({ definition: TUNEABLE.get(id)! })]))

/** The first class: what level 0 opens, the sidearm in the small slot and the other weapon in the big one. */
const OPEN_AT_START = weaponsAt(0)
const FIRST_SIDE = OPEN_AT_START.find((id) => SIDEARMS.has(id))!
const FIRST_MAIN = OPEN_AT_START.find((id) => !SIDEARMS.has(id))!

const bare = (id: string): ClassWeapon => ({
  id,
  rarity: 0,
  tunes: {},
  attachments: {},
})

/** The name of a class nobody named. */
export const className = (slot: number) => `Classe ${slot}`

/** The class of the first slot, before the player says otherwise. */
export const DEFAULT_CLASS: ClassRow = { slot: 1, name: className(1), main: bare(FIRST_MAIN), side: bare(FIRST_SIDE) }

/** Whether `row` is the class every player starts with, weapon for weapon. */
export const isDefaultClass = ({ main, side }: ClassRow) =>
  main.id === FIRST_MAIN &&
  side.id === FIRST_SIDE &&
  main.rarity === 0 &&
  side.rarity === 0 &&
  !Object.keys(main.tunes).length &&
  !Object.keys(side.tunes).length &&
  !Object.keys(main.attachments).length &&
  !Object.keys(side.attachments).length

/** The level needed for a slot of class, `null` for a slot that does not exist. */
export const slotLevel = (slot: unknown): number | null =>
  Number.isInteger(slot) && Number(slot) >= 1 && Number(slot) <= SLOTS ? SLOT_LEVELS[Number(slot) - 1]! : null

/** The characteristics a weapon in play can take; none for any other id. */
export const tuneableBy = (weapon: string): readonly TuneStat[] => TUNES_BY_ID.get(weapon) ?? []

/** A rarity as the game counts it: the index of one of `RARITIES`. */
export const rarityIn = (value: unknown): number | null =>
  Number.isInteger(value) && Number(value) >= 0 && Number(value) < RARITIES.length ? Number(value) : null

/** Whether a weapon may take the big slot of a class at `level`. */
export const canEnterMain = (id: string, level: number) => isInPlay(id) && !SIDEARMS.has(id) && weaponsAt(level).includes(id)

/** Whether a weapon may take the small slot of a class at `level`. */
export const canEnterSide = (id: string, level: number) => SIDEARMS.has(id) && isInPlay(id) && weaponsAt(level).includes(id)

/**
 * The levels of workbench sent for `weapon`, `null` when one cannot be true:
 * a characteristic the weapon does not have, or a level past the last.
 * A level of 0 says none, and is left out.
 */
export const tunesIn = (sent: unknown, weapon: string): Tunes | null => {
  if (sent === undefined || sent === null) return {}
  if (typeof sent !== "object" || Array.isArray(sent)) return null

  const allowed = TUNES_BY_ID.get(weapon) ?? []
  const tunes: Tunes = {}

  for (const [stat, level] of Object.entries(sent as Record<string, unknown>)) {
    if (!Number.isInteger(level) || Number(level) < 0 || Number(level) > TUNE_LEVELS) return null
    if (!(allowed as readonly string[]).includes(stat)) return null

    if (Number(level) > 0) tunes[stat as TuneStat] = Number(level)
  }

  return tunes
}

/** Whether a player may mount an attachment at `level`: their level opens it, or they bought it. */
export const mayMount = (id: string, level: number, owned: readonly string[]): boolean => {
  const attachment = attachmentOf(id)

  if (!attachment) return false

  return "level" in attachment.unlock ? attachment.unlock.level <= level : owned.includes(id)
}

/**
 * The attachment sent for the `mount` of `weapon`, as the class keeps it:
 * `"locked"` for one made for the weapon that the player may not mount yet,
 * `null` for a mount that is not one, or an attachment that is not made for it.
 */
export const attachmentIn = (sent: unknown, weapon: string, mount: unknown, level: number, owned: readonly string[]): string | "locked" | null => {
  if (typeof sent !== "string" || !ATTACHMENT_MOUNTS.includes(mount as AttachmentMount)) return null
  if (!attachmentsFor(weapon, mount as AttachmentMount).some(({ id }) => id === sent)) return null

  return mayMount(sent, level, owned) ? sent : "locked"
}

/** The name sent for a class, `null` when it cannot be one. */
export const nameIn = (value: unknown): string | null => {
  if (typeof value !== "string") return null

  const name = value
    .replace(/[\p{C}]/gu, "")
    .trim()
    .slice(0, NAME_MAX)

  return name ? name : null
}
