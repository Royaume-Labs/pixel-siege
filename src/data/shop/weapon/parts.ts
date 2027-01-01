import { STYLES } from "@/game/weapons/attachments"
import type { WeaponPart } from "@/types/shop"

/** The parts of the base of each redone weapon, where each stands on the bone it follows: what the game read of its delivery. A weapon left out has a whole model. */
export const WEAPON_PARTS: Readonly<Record<string, readonly WeaponPart[]>> = Object.fromEntries(
  Object.entries(STYLES).map(([model, { parts }]) => [model, Object.entries(parts).map(([id, { on, at, turn }]) => ({ id, on, at, turn }))]),
)
