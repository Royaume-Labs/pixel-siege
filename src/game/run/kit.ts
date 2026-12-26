/* What the player carries: at the start, from a save, and when it changes. */
import type { SavedKit } from '../../shared/types/saved-game.ts'
import { MAIN_SLOT, SIDE_SLOT } from '../components/player/weaponry.ts'
import type { Game } from '../core/game.ts'
import { WEAPON_EVENTS } from '../weapons/weapon-events.ts'

/** The knife of the arrival, carried where the big weapon will go. */
export const KNIFE_ID = 'axe'

/**
 * Give the starting weapons of the run. Difficulty selection does not exist
 * yet (progression task): `startingWeapons` defaults to the legacy normal
 * loadout (`pistol` only), with its `startAmmo` of 1.0. Mods are owned by the player and applied to the weapon
 * instances and formulas by the combat layer.
 */
export function giveStartingWeapons(game: Game) {
  const { difficulty } = game
  const player = game.player!
  const weaponry = player.weaponry

  for (const id of game.runWeapons) {
    weaponry.pushStartingWeapon(game.weaponRegistry.createInstance(id, { rarityIdx: 0, ammoFactor: difficulty.startAmmo, mods: player.mods }))
  }
  // The kingdom is reached with an assault rifle and a pistol.
  if (game.world?.kingdom && game.runWeapons.join() === KNIFE_ID) {
    weaponry.reset()

    for (const [id, slot] of [
      ['rifle', MAIN_SLOT],
      ['pistol', SIDE_SLOT],
    ] as const) {
      weaponry.pushStartingWeapon(game.weaponRegistry.createInstance(id, { rarityIdx: 0, ammoFactor: difficulty.startAmmo, mods: player.mods }), slot)
    }

    weaponry.select(MAIN_SLOT, { silent: true })
  }
}

/** The weapon in hand changed outside the combat system. */
export function announceWeapon(game: Game) {
  const { weaponry } = game.player!
  game.combatSystem?.syncSpeedScale()
  game.events.emit(WEAPON_EVENTS.SWITCHED, { player: game.player, weaponId: weaponry.current?.id ?? null, index: weaponry.curW, silent: false })
}

/** Give back to the local player what a save says they carried. */
export function restoreKit(game: Game, { weapons, mods, guard, supplies }: SavedKit) {
  const player = game.player!
  player.supplies = { grenade: 0, medkit: 0, ...supplies }

  for (const id of mods) game.progression!.applyMod(id)

  player.weaponry.reset()

  for (const { id, rarity, mag, ammo, tunes = {} } of weapons) {
    const weapon = game.weaponRegistry.createInstance(id, { rarityIdx: rarity, mods: player.mods })
    weapon.tunes = tunes
    weapon.magSize = weapon.magazine(player.mods)
    weapon.mag = mag ?? Infinity
    weapon.ammo = ammo ?? Infinity
    player.weaponry.pushStartingWeapon(weapon)
  }

  player.addGuard(guard)
  announceWeapon(game)
}
