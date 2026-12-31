import { ARSENAL } from "@/game/data/arsenal"
import { deepFreeze } from "@/shared/utils/deep-freeze"

const DEFAULT_BEAM = Object.freeze({ color: 0xffe9a8, life: 0.06, thickness: 0.035, pierceLife: 0.18, pierceThickness: 0.07 })

export interface BeamStyle {
  color: number
  life: number
  thickness: number
  pierceLife: number
  pierceThickness: number
  primaryThickness?: number
  chainThickness?: number
}

export interface WeaponPresentation {
  sfx: string
  beam: BeamStyle
}

const weaponPresentation = ({ sfx, beam }: { sfx: string; beam?: Partial<BeamStyle> }): WeaponPresentation => {
  return {
    sfx,
    beam: { ...DEFAULT_BEAM, ...(beam ?? {}) },
  }
}

/** A catalogue weapon sounds and shoots like its base. */
const withArsenal = (presentations: Record<string, WeaponPresentation>) => {
  for (const { id, base } of ARSENAL) presentations[id] = presentations[base]!

  return presentations
}

/** How each weapon sounds and what its shots look like. Gameplay never reads it. */
export const WEAPON_PRESENTATION: Readonly<Record<string, WeaponPresentation>> = deepFreeze(
  withArsenal({
    pistol: weaponPresentation({ sfx: "pistol" }),
    smg: weaponPresentation({ sfx: "smg" }),
    shotgun: weaponPresentation({ sfx: "shotgun" }),
    rifle: weaponPresentation({ sfx: "pistol" }),
    sniper: weaponPresentation({
      sfx: "sniper",
      beam: { color: 0xb48cff },
    }),
    railgun: weaponPresentation({
      sfx: "rail",
      beam: { color: 0x7df9ff },
    }),
    minigun: weaponPresentation({ sfx: "minigun" }),
    rocket: weaponPresentation({ sfx: "rocket" }),
    tesla: weaponPresentation({
      sfx: "tesla",
      beam: { color: 0x9df5ff, life: 0.16, thickness: 0.07, primaryThickness: 0.07, chainThickness: 0.05 },
    }),
    axe: weaponPresentation({
      sfx: "melee",
      beam: { color: 0xfff2c0, life: 0.12, thickness: 0.05 },
    }),
    grenade: weaponPresentation({ sfx: "melee" }),
  }),
)
