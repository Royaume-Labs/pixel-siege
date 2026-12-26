/*
 * A private game kept on the server between two sittings: the state at the
 * start of its current wave. Sent by the browser, so checked on arrival.
 */

export interface SavedWeapon {
  id: string
  rarity: number
  mag: number
  ammo: number
  /** Levels bought at the workbench. */
  tunes?: Record<string, number>
}

/** What one player carries. */
export interface SavedKit {
  weapons: SavedWeapon[]
  mods: string[]
  guard: number
  /** Grenades and medkits, absent from games saved before there were any. */
  supplies?: { grenade: number; medkit: number }
}

export interface SavedGame {
  seed: string
  difficulty: string
  wave: number
  score: number
  /** Fictive ROY already spent at the stations. */
  spent: number
  /** Kills of the run, which earned that ROY. */
  kills?: number
  weapons: SavedWeapon[]
  mods: string[]
  guard: number
  /** The other players of the session, in the order they joined. */
  guests?: SavedKit[]
}

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 64

/** `null` stands for "unlimited": JSON has no infinity. */
const isCount = (value: unknown) =>
  value === null || (Number.isFinite(value) && (value as number) >= 0)

const isList = (value: unknown, item: (entry: unknown) => boolean) =>
  Array.isArray(value) && value.length <= 32 && value.every(item)

const isWeapon = (entry: unknown) => {
  const weapon = entry as SavedWeapon
  return (
    isText(weapon?.id) &&
    [weapon.rarity, weapon.mag, weapon.ammo].every(isCount) &&
    (weapon.tunes === undefined ||
      (typeof weapon.tunes === 'object' &&
        Object.values(weapon.tunes ?? {}).every(isCount)))
  )
}

/** @returns The kit, or `null` when `value` is not one. */
export function parseSavedKit(value: unknown): SavedKit | null {
  const kit = value as SavedKit
  if (!kit || typeof kit !== 'object') return null
  const valid =
    isList(kit.weapons, isWeapon) &&
    isList(kit.mods, isText) &&
    Number.isFinite(kit.guard) &&
    kit.guard >= 0 &&
    (kit.supplies === undefined ||
      (isCount(kit.supplies?.grenade) && isCount(kit.supplies?.medkit)))
  return valid ? kit : null
}

/** @returns The game, or `null` when `value` is not one. */
export function parseSavedGame(value: unknown): SavedGame | null {
  const game = value as SavedGame
  if (!game || typeof game !== 'object') return null
  const valid =
    isText(game.seed) &&
    isText(game.difficulty) &&
    Number.isInteger(game.wave) &&
    game.wave >= 1 &&
    [game.score, game.spent, game.guard].every(
      (count) => count !== null && isCount(count),
    ) &&
    (game.kills === undefined ||
      (Number.isInteger(game.kills) && game.kills >= 0)) &&
    isList(game.weapons, isWeapon) &&
    isList(game.mods, isText) &&
    (game.guests === undefined ||
      isList(game.guests, (kit) => !!parseSavedKit(kit)))
  return valid ? game : null
}
