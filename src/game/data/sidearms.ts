import { KNIFE_ID } from "@/game/data/weapons"

/**
 * Weapons of the small slot: pistols, blades and clubs, and what is thrown by
 * hand. Every other weapon takes the big one.
 */
export const SIDEARMS: ReadonlySet<string> = new Set([
  "pistol",
  "semi-automatic-pistol",
  "magnum-revolver",
  "compact-pistol",
  KNIFE_ID,
  "machette",
  "katana",
  "battle-axe",
  "grenade",
])
