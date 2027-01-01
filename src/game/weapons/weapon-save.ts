/* A weapon as a save keeps it, and back. */
import type { SavedWeapon } from "@/shared/types/saved-run"
import { count } from "@/shared/utils/math"
import { attachmentOf, type AttachmentLoadout } from "@/game/weapons/attachments"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import type { WeaponRuntime } from "@/game/weapons/weapon-runtime"

/** What a save keeps of a weapon: what it is, what it holds and what was put into it. */
export const savedWeapon = (weapon: WeaponRuntime): SavedWeapon => {
  return {
    id: weapon.id,
    rarity: weapon.rarityIdx,
    mag: count(weapon.mag),
    ammo: count(weapon.ammo),
    magSize: count(weapon.magSize),
    ammoMax: count(weapon.ammoMax),
    tunes: { ...weapon.tunes },
    // Nothing mounted is left out, as saves from before the attachments are read without it.
    ...(Object.keys(weapon.attachments).length && {
      attachments: { ...weapon.attachments },
    }),
    tags: { ...weapon.tags },
  }
}

/** The weapon a save names, with what was put into it; `mods` size its magazine and its reserve when the save does not. `null` for one the game no longer has. */
export const weaponBack = (registry: WeaponRegistry, saved: SavedWeapon, mods: readonly string[] = []): WeaponRuntime | null => {
  if (!registry.has(saved.id)) return null

  // An attachment the game no longer has is not mounted back.
  let mounted: AttachmentLoadout = {}

  for (const [mount, id] of Object.entries(saved.attachments ?? {})) {
    if (attachmentOf(id)) mounted = { ...mounted, [mount]: id }
  }

  const weapon = registry.createInstance(saved.id, { rarityIdx: saved.rarity, mods, tunes: saved.tunes, attachments: mounted })
  weapon.tags = { ...(saved.tags ?? {}) }
  weapon.magSize = saved.magSize === undefined ? weapon.magazine(mods) : (saved.magSize ?? Infinity)
  weapon.ammoMax = saved.ammoMax === undefined ? weapon.ammoMax : (saved.ammoMax ?? Infinity)
  weapon.mag = saved.mag ?? Infinity
  weapon.ammo = saved.ammo ?? Infinity
  return weapon
}
