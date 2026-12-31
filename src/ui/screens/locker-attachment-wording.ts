/*
 * An attachment in the words of the game: what it changes on the weapon, each
 * characteristic with its value before and after, in figures, as the
 * workbench counts a level; a fire mod, the way the weapon fires and the
 * recoil of its shots.
 */
import { TUNES, type Tunes, type TuneStat } from "@/game/data/stations"
import { WEAPON_PROFILES } from "@/game/data/weapon-profiles"
import type { AttachmentDefinition } from "@/game/weapons/attachments"
import { fireModeOf, triggerFor, type FireMode } from "@/game/weapons/attachment-fire"
import type { WeaponDefinition } from "@/game/data/weapons"
import { formatNumber } from "@/ui/screens/hud-format"
import { tuneValue } from "@/ui/screens/locker-stats"

/** What a line of the card is about: a characteristic of the workbench, the way the weapon fires, or its recoil. */
export type Changed = TuneStat | "fire" | "recoil-rested" | "recoil-chained"

export interface Change {
  stat: Changed
  /** What the characteristic is called, as the workbench names it. */
  label: string
  /** Its value on the weapon as it is, and once the attachment is on it. */
  before: string
  after: string
  /** A gain, up in green; a loss, down in red. */
  gain: boolean
}

/** How a weapon fires, as the player reads it. */
const modeWords = (mode: FireMode) =>
  mode.type === "automatic" ? "Automatique" : mode.type === "burst" ? `Rafales de ${formatNumber(mode.count)}` : "Par pressions"

/** A share of the recoil of a weapon, as the player reads it: a quarter more is « 125 % ». */
const recoilWords = (share: number) => `${formatNumber(Math.round((1 + share) * 100))} %`

/** Whether a change of the way a weapon fires is a gain: held fire gains, bursts lose it to a held weapon and gain it to a pressed one. */
const modeGains = (before: FireMode, after: FireMode) =>
  after.type === "automatic" ? before.type !== "automatic" : after.type === "burst" && before.type === "tap"

/**
 * What an attachment changes on a weapon, in the order of the workbench: its
 * gains and its losses, each with the value the weapon has before and after.
 * `fought` is what the weapon fights with, its levels and its other
 * attachments included. A fire mod changes no characteristic: it says how the
 * weapon fires and how it recoils.
 */
export const changesOf = (
  weapon: WeaponDefinition,
  fought: Tunes,
  { effects, fire, id }: AttachmentDefinition,
): {
  gains: Change[]
  losses: Change[]
} => {
  const gains: Change[] = []
  const losses: Change[] = []
  const put = (change: Change) => (change.gain ? gains : losses).push(change)

  for (const stat of Object.keys(TUNES) as TuneStat[]) {
    const level = effects[stat]

    if (!level) continue

    put({
      stat,
      label: TUNES[stat].name,
      before: tuneValue(weapon, fought, stat),
      after: tuneValue(weapon, { ...fought, [stat]: (fought[stat] ?? 0) + level }, stat),
      gain: level > 0,
    })
  }

  if (!fire) return { gains, losses }

  const own = WEAPON_PROFILES[weapon.id]!.trigger

  if (fire.trigger) {
    const before = fireModeOf(own)
    const after = fireModeOf(triggerFor(own, { fire: id }))

    put({ stat: "fire", label: "Tir", before: modeWords(before), after: modeWords(after), gain: modeGains(before, after) })
  }

  if (fire.match) {
    put({ stat: "recoil-rested", label: "Recul, tir posé", before: recoilWords(0), after: recoilWords(fire.match.rested), gain: fire.match.rested < 0 })
    put({ stat: "recoil-chained", label: "Recul, à la chaîne", before: recoilWords(0), after: recoilWords(fire.match.chained), gain: fire.match.chained < 0 })
  } else if (fire.recoil) {
    put({ stat: "recoil-rested", label: "Recul", before: recoilWords(0), after: recoilWords(fire.recoil), gain: fire.recoil < 0 })
  }

  return { gains, losses }
}
