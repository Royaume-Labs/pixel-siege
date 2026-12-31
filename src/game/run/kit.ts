/* What the player carries: at the start, from a save, and when it changes. */
import type { SavedKit } from "@/shared/types/saved-game"
import type { ClassKit } from "@/game/core/game-options"
import { MAIN_SLOT, SIDE_SLOT } from "@/game/components/player/weaponry"
import type { Game } from "@/game/core/game"
import { modOf } from "@/game/data/mods"
import { weaponsAt, type Unlocks } from "@/game/data/progression"
import { RARITIES } from "@/game/data/rarities"
import { SIDEARMS } from "@/game/data/sidearms"
import type { Tunes } from "@/game/data/stations"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import { WEAPON_EVENTS } from "@/game/weapons/weapon-events"
import { weaponBack } from "@/game/weapons/weapon-save"
import type { WeaponRuntime } from "@/game/weapons/weapon-runtime"

/** The knife of the arrival, carried where the big weapon will go. */
export const KNIFE_ID = "axe"

/** What the main weapon of the class is, as the server keeps it. */
export type ClassMain = {
  id: string
  rarity: number
}

type Carried = {
  id: string
  rarity: number
  tunes?: Tunes
  attachments?: AttachmentLoadout
}

const isSidearm = (id: string) => SIDEARMS.has(id)

/** The first weapon of level 0 that sits in the large slot (`side` false), or in the small one. */
const starterOf = (side: boolean) => weaponsAt(0).find((id) => isSidearm(id!) === side)!

/**
 * A weapon of the class: itself when open and of the slot it goes to, `side`
 * saying the small one; else the weapon of level 0 of that slot, with
 * nothing bought for it.
 */
const carried = ({ id, rarity, tunes, attachments }: Carried, side: boolean, unlocks: Unlocks): Carried =>
  unlocks.weapons.includes(id) && isSidearm(id) === side
    ? { id, rarity: Math.min(RARITIES.length - 1, Math.max(0, rarity)), tunes, attachments }
    : { id: starterOf(side), rarity: 0 }

/** The two weapons a class starts with: the main one in the large slot, the sidearm in the small one. */
export const classWeapons = (kit: ClassKit, unlocks: Unlocks): [Carried, Carried] => [
  carried(kit.main, false, unlocks),
  carried(kit.side, true, unlocks),
]

/** A weapon of the class, with the levels bought for it, its attachments and its magazines full. */
const classWeapon = (game: Game, { id, rarity, tunes, attachments }: Carried) => {
  const player = game.player!
  const weapon = game.weaponRegistry.createInstance(id, { rarityIdx: rarity, ammoFactor: game.difficulty.startAmmo, mods: player.mods })

  weapon.tunes = { ...tunes }
  weapon.attachments = { ...attachments }

  if (weapon.magSize !== Infinity) {
    weapon.magSize = weapon.magazine(player.mods)
    weapon.mag = weapon.magSize
  }

  return weapon
}

/** Give the starting weapons of the run, or the ones of a saved game. */
export const giveStartingWeapons = (game: Game) => {
  const { difficulty } = game
  const player = game.player!
  const weaponry = player.weaponry

  if (game.runClassKit) {
    const [main, side] = classWeapons(game.runClassKit, game.runUnlocks)

    weaponry.pushStartingWeapon(classWeapon(game, main), MAIN_SLOT)
    weaponry.pushStartingWeapon(classWeapon(game, side), SIDE_SLOT)
    if (game.world?.kingdom) weaponry.select(MAIN_SLOT, { silent: true })
    return
  }

  for (const id of game.runWeapons) {
    weaponry.pushStartingWeapon(game.weaponRegistry.createInstance(id, { rarityIdx: 0, ammoFactor: difficulty.startAmmo, mods: player.mods }))
  }
  // The deployment weapons of the difficulty: the big one is in hand first.
  if (game.world?.kingdom && game.runWeapons.length === 2) weaponry.select(MAIN_SLOT, { silent: true })
}

/** The weapon in hand changed outside the combat system. */
export const announceWeapon = (game: Game) => {
  const { weaponry } = game.player!
  game.combatSystem?.syncSpeedScale()
  game.events.emit(WEAPON_EVENTS.SWITCHED, { player: game.player, weaponId: weaponry.current?.id ?? null, index: weaponry.curW, silent: false })
}

/** A main weapon as it is carried, the one of the last run ended by game: it goes with the game. */
type Held = {
  id: string
  rarityIdx: number
}

const endedMain = new WeakMap<Game, Held>()

/**
 * The main weapon in the large slot while a run goes on, else the one it
 * ended with: `null` when it is still the one of the class. The interface
 * asks the player whether the class takes it; the server keeps the class.
 */
export const classChange = (game: Game): ClassMain | null => {
  const { runClassKit: classKit } = game
  const main = game.player?.weaponry.weapons[MAIN_SLOT] ?? endedMain.get(game)

  if (!classKit || !main || (main.id === classKit.main.id && main.rarityIdx === classKit.main.rarity)) return null

  return { id: main.id, rarity: main.rarityIdx }
}

/** The run ends: keep the main weapon it ended with, which `classChange` then answers. */
export const keepClassMain = (game: Game) => {
  const main = game.player?.weaponry.weapons[MAIN_SLOT]

  if (main) endedMain.set(game, { id: main.id, rarityIdx: main.rarityIdx })
  else endedMain.delete(game)
}
/**
 * A weapon of a run taken up again wears what the class wears that day, as
 * the skin it shows is the one worn that day: the attachments of the class's
 * weapon of the same name, none on a weapon the class does not hold. The
 * weapon stays the run's, its rarity, its levels and its rounds with it; its
 * magazine takes the size the attachments give it, the rounds kept within.
 */
const wearsThatDay = (game: Game, weapon: WeaponRuntime, mods: readonly string[]) => {
  const kit = game.runClassKit
  const mine = kit?.main.id === weapon.id ? kit.main : kit?.side.id === weapon.id ? kit.side : undefined

  weapon.attachments = { ...(mine?.attachments ?? {}) }
  weapon.magSize = weapon.magazine(mods)
  if (weapon.mag > weapon.magSize) weapon.mag = weapon.magSize
  return weapon
}

/** Give back to the local player what a save says they carried, `held` being the slot of the weapon they had in hand; the attachments are the class's of that day. */
export const restoreKit = (game: Game, { weapons, mods, guard, supplies }: SavedKit, held?: number) => {
  const player = game.player!
  player.supplies = { grenade: 0, medkit: 0, ...supplies }

  player.weaponry.reset()
  player.mods.length = 0

  for (const entry of mods) {
    const [id, level] = entry.split(":")
    // A mod the game no longer has is not given back.
    if (modOf(id!)) game.progression!.applyMod(id!, level ? Number(level) || 1 : 1)
  }

  for (const saved of weapons) {
    const weapon = weaponBack(game.weaponRegistry, saved, player.mods)

    if (weapon) player.weaponry.pushStartingWeapon(wearsThatDay(game, weapon, player.mods))
  }

  if (held !== undefined && player.weaponry.weapons[held]) player.weaponry.curW = held
  player.addGuard(guard)
  announceWeapon(game)
}
