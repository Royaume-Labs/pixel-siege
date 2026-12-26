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

/** What a drone delivers. */
export interface SupplyContent {
  type: 'weapon' | 'ammo' | 'shield'
  weaponId?: string
  rarity?: number
}

/** Orders of the host before the coming mega boss. */
export interface SavedOrders {
  block: number
  taken: number[]
  upgrades?: number
  /** Paid and not yet taken out of its crate. */
  pending: SupplyContent[]
}

/** `[x, y, z, radius, levelRadius]` of an explosion that marked the town. */
export type SavedBlast = [number, number, number, number, number]

export interface SavedGame {
  seed: string
  difficulty: string
  wave: number
  score: number
  /** Fictive ROY already spent in vending machines. */
  spent: number
  /** Kills of the run, which earned that ROY. */
  kills?: number
  orders?: SavedOrders
  weapons: SavedWeapon[]
  mods: string[]
  guard: number
  /** The other players of the session, in the order they joined. */
  guests?: SavedKit[]
  /** Replayed to find the buildings and the ground as they were. */
  blasts?: SavedBlast[]
}

/** Explosions a save remembers; the oldest are forgotten first. */
export const SAVED_BLASTS = 200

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

const isContent = (entry: unknown) => {
  const content = entry as SupplyContent
  if (content?.type === 'ammo' || content?.type === 'shield') return true
  return (
    content?.type === 'weapon' &&
    isText(content.weaponId) &&
    isCount(content.rarity)
  )
}

const isOrders = (value: unknown) => {
  const orders = value as SavedOrders
  return (
    Number.isInteger(orders?.block) &&
    isList(orders.taken, isCount) &&
    (orders.upgrades === undefined || isCount(orders.upgrades)) &&
    isList(orders.pending, isContent)
  )
}

const isBlast = (entry: unknown) =>
  Array.isArray(entry) &&
  entry.length === 5 &&
  entry.every((value) => Number.isFinite(value))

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
      isList(game.guests, (kit) => !!parseSavedKit(kit))) &&
    (game.orders === undefined || isOrders(game.orders)) &&
    (game.blasts === undefined ||
      (Array.isArray(game.blasts) &&
        game.blasts.length <= SAVED_BLASTS &&
        game.blasts.every(isBlast)))
  return valid ? game : null
}
