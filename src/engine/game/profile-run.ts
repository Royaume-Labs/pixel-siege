/* What the page lends the game of the profile: what the level opens and the class of the next run. */
import { unlocksAt } from "@/game/data/progression"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import { classWeapons } from "@/game/run/kit"
import type { GameOptions } from "@/game/core/game-options"
import type { Profile } from "@/engine/server/profile"

export type RunProfile = NonNullable<GameOptions["profile"]>
export type ClassKit = NonNullable<GameOptions["classKit"]>

/** What tells two profiles apart for the game: the level that opens, and the weapons of the class with what they hold. */
export const progressionKey = (profile: RunProfile | undefined, kit: ClassKit | null | undefined): string =>
  JSON.stringify([profile?.unlocks.level ?? null, kit ? [kit.main, kit.side] : null])

/** What the level of the player opens, for the game to show only that. */
export const runProfileOf = (profile: Profile | null): RunProfile | undefined => (profile ? { unlocks: unlocksAt(profile.standing.level) } : undefined)

/** The class of the slot chosen, `null` while the server holds none. */
export const classKitOf = (profile: Profile | null): ClassKit | null => {
  const held = profile?.classes[profile.classSlot - 1]

  return held
    ? {
        main: { id: held.main.id, rarity: held.main.rarity, tunes: held.main.tunes, attachments: held.main.attachments },
        side: { id: held.side.id, rarity: held.side.rarity, tunes: held.side.tunes, attachments: held.side.attachments },
      }
    : null
}

/** What the class in use carries on a weapon that is one of its own, for a preview outside a run to draw it as the run will; `undefined` for any other weapon. */
export const carriedOn =
  (profile: Profile | null) =>
  (weapon: string): AttachmentLoadout | undefined => {
    const held = profile?.classes[profile.classSlot - 1]

    return held?.main.id === weapon ? held.main.attachments : held?.side.id === weapon ? held.side.attachments : undefined
  }

/**
 * The names of the weapons the class in use carries into a run, as the
 * deployment says its equipment: the class's own, a weapon the level does
 * not open giving way to the starter of its slot. `undefined` without a
 * class, and the deployment says the difficulty's own.
 */
export const classWeaponNames = (profile: Profile | null): string[] | undefined => {
  const kit = classKitOf(profile)

  return kit && profile ? classWeapons(kit, profile.unlocks).map(({ id }) => KINGDOM_ARMS[id]?.name ?? id) : undefined
}
