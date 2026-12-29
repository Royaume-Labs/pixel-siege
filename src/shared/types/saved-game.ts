/*
 * A private game kept on the server between two sittings: the run as it was
 * left. Sent by the browser, so checked on arrival.
 */
import { isWeapon, parseSavedRun, type SavedRun, type SavedWeapon } from "@/shared/types/saved-run"
import { isAmount, isCount, isList, isShape, isText } from "@/shared/utils/shape"

/** What one player carries. */
export interface SavedKit {
  weapons: SavedWeapon[]
  mods: string[]
  /** The shield as a blow leaves it, with its fraction: not always whole. */
  guard: number
  /** Grenades and medkits, absent from games saved before there were any. */
  supplies?: {
    grenade: number
    medkit: number
  }
}

export interface SavedGame {
  seed: string
  difficulty: string
  wave: number
  score: number
  /** Kills of the run. */
  kills?: number
  weapons: SavedWeapon[]
  mods: string[]
  guard: number
  supplies?: SavedKit["supplies"]
  /** The other players of the session, in the order they joined: from the games saved before the server held those of a session alone. */
  guests?: SavedKit[]
  /**
   * Room of an online run, from the same old saves: coming back to it joins
   * the room, not a solo game.
   */
  code?: string
  /** The run whole, as it was left. A game saved without it goes on from the start of its wave. */
  state?: SavedRun
}

const isSupplies = isShape({ grenade: isCount, medkit: isCount })
const mod = isText(64, false)

/** @returns The kit, or `null` when `value` is not one. */
export function parseSavedKit(value: unknown): SavedKit | null {
  const kit = value as SavedKit

  if (!isShape({ weapons: isList(32, isWeapon), mods: isList(32, mod), guard: isAmount }, ["supplies"])(value)) {
    return null
  }

  return kit.supplies === undefined || isSupplies(kit.supplies) ? kit : null
}

/** @returns The game, or `null` when `value` is not one. */
export function parseSavedGame(value: unknown): SavedGame | null {
  const game = value as SavedGame

  if (
    !isShape({ seed: mod, difficulty: mod, wave: isCount, score: isCount, weapons: isList(32, isWeapon), mods: isList(32, mod), guard: isAmount }, [
      "kills",
      "supplies",
      "guests",
      "code",
      "state",
    ])(value) ||
    game.wave < 1 ||
    (game.kills !== undefined && !isCount(game.kills)) ||
    (game.supplies !== undefined && !isSupplies(game.supplies)) ||
    (game.guests !== undefined && !isList(32, (kit) => !!parseSavedKit(kit))(game.guests)) ||
    (game.code !== undefined && !(typeof game.code === "string" && /^[A-Z2-9]{5}$/.test(game.code))) ||
    (game.state !== undefined && !parseSavedRun(game.state))
  ) {
    return null
  }

  return game
}
