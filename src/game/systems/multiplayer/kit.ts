import type { Player } from '../../entities/player/player.ts'
import { parseSavedKit, type SavedKit } from '../../../shared/types/saved-game.ts'

/** `null` stands for "unlimited": JSON has no infinity. */
const count = (value: number) => (Number.isFinite(value) ? value : null) as number

/** What a player carries, to find it again when the game is resumed. */
export function kitOf(player: Player): SavedKit {
  return {
    weapons: player.weaponry.weapons.flatMap((weapon) =>
      weapon
        ? [
            {
              id: weapon.id,
              rarity: weapon.rarityIdx,
              mag: count(weapon.mag),
              ammo: count(weapon.ammo),
              tunes: { ...weapon.tunes },
              tags: { ...weapon.tags },
            },
          ]
        : [],
    ),
    mods: [...player.mods],
    guard: player.guard,
    supplies: { ...player.supplies },
  }
}

/** The kit of a stand-in, when its machine sent a sound one. */
export function sentKit(player: Player): SavedKit | null {
  try {
    return parseSavedKit(JSON.parse(player.kit ?? 'null'))
  } catch {
    return null
  }
}
