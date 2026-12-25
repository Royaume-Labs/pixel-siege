/*
 * A private game kept on the server between two sittings: the state at the
 * start of its current wave. Sent by the browser, so checked on arrival.
 */

export interface SavedWeapon {
  id: string
  rarity: number
  mag: number
  ammo: number
}

export interface SavedGame {
  seed: string
  difficulty: string
  wave: number
  score: number
  /** Credits already spent in vending machines. */
  spent: number
  weapons: SavedWeapon[]
  mods: string[]
  guard: number
  streak: { count: number; charges: string[] }
}

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 64

/** `null` stands for "unlimited": JSON has no infinity. */
const isCount = (value: unknown) =>
  value === null || (Number.isFinite(value) && (value as number) >= 0)

const isList = (value: unknown, item: (entry: unknown) => boolean) =>
  Array.isArray(value) && value.length <= 32 && value.every(item)

/** @returns The game, or `null` when `value` is not one. */
export function parseSavedGame(value: unknown): SavedGame | null {
  const game = value as SavedGame
  if (!game || typeof game !== 'object') return null
  const valid =
    isText(game.seed) &&
    isText(game.difficulty) &&
    Number.isInteger(game.wave) &&
    game.wave >= 1 &&
    [game.score, game.spent, game.guard, game.streak?.count].every(
      (count) => count !== null && isCount(count),
    ) &&
    isList(game.weapons, (entry) => {
      const weapon = entry as SavedWeapon
      return (
        isText(weapon?.id) &&
        [weapon.rarity, weapon.mag, weapon.ammo].every(isCount)
      )
    }) &&
    isList(game.mods, isText) &&
    isList(game.streak?.charges, isText)
  return valid ? game : null
}
