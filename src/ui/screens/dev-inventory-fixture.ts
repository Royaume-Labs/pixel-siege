/*
 * A run that never was, for the owner to see the inventory of a run from the
 * development tools without playing one: what the game would publish of it.
 */
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { MOD_RARITIES, MODS } from "@/game/data/mods"
import { RARITIES } from "@/game/data/rarities"
import { tuneCap, type Tunes } from "@/game/data/stations"
import { WEAPONS } from "@/game/data/weapons"
import type { HudMod, HudWeapon, HudWeapons } from "@/shared/types/hud"

/** A weapon as the game publishes it to the HUD: at a rarity, with the levels bought on it and its attachments, and its ammunition. */
const carried = (id: string, rarity: number, tunes: Tunes, magazine?: number, reserve?: number, attachments: Record<string, string> = {}): HudWeapon => {
  const { name, type } = WEAPONS.find((weapon) => weapon.id === id)!
  const { css } = RARITIES[rarity]!

  return {
    id,
    name,
    type,
    model: KINGDOM_ARMS[id]?.model ?? id,
    rarity: { name: RARITIES[rarity]!.name, color: css },
    magazine,
    reserve,
    skin: "base",
    tunes,
    attachments,
    tuneLevels: tuneCap(rarity),
  }
}

const weapons = {
  activeSlot: 0,
  items: [
    carried("smg", 2, { damage: 2, magazine: 1 }, 24, 230, { muzzle: "compensator", sight: "red-dot-sight" }),
    carried("pistol", 1, {}, 12, 48),
    carried("axe", 0, {}),
  ],
} satisfies HudWeapons

const mods: HudMod[] = MODS.slice(0, 6).map((mod) => ({
  id: mod.id,
  name: mod.name,
  desc: mod.desc,
  col: mod.col,
  rarity: { name: MOD_RARITIES[mod.rarity].name, color: MOD_RARITIES[mod.rarity].css },
  level: 2,
  levels: MOD_RARITIES[mod.rarity].levels,
}))

/** An SMG worked at the workbench, its sidearm, the knife, six mods, grenades and a medkit. */
export const INVENTORY_RUN = {
  weapons,
  mods,
  supplies: { grenade: 3, medkit: 1 },
}
