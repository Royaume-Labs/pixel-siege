import type { Player } from "@/game/entities/player/player"
import { parseSavedKit, type SavedKit } from "@/shared/types/saved-game"
import { savedWeapon } from "@/game/weapons/weapon-save"

/** What a player carries, to find it again when the game is resumed. */
export const kitOf = (player: Player): SavedKit => {
  return {
    weapons: player.weaponry.weapons.flatMap((weapon) => (weapon ? [savedWeapon(weapon)] : [])),
    mods: [...player.mods],
    guard: player.guard,
    supplies: { ...player.supplies },
  }
}

/**
 * The kit of a stand-in, as its machine sent it; `null` when it sent none this
 * game reads. The line is another machine's word, read at the door: what is
 * not a kit there is no kit here, and the stand-in then holds what its row shows.
 */
export const sentKit = (player: Player): SavedKit | null => {
  try {
    return parseSavedKit(JSON.parse(player.kit ?? "null"))
  } catch {
    // Not JSON, or not a kit: refused, as a message of another shape is.
    return null
  }
}
