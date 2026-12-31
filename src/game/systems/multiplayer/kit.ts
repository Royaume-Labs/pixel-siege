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

/** The kit of a stand-in, when its machine sent a sound one. */
export const sentKit = (player: Player): SavedKit | null => {
  try {
    return parseSavedKit(JSON.parse(player.kit ?? "null"))
  } catch {
    return null
  }
}
