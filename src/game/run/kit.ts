/* What the player carries: at the start, from a save, and when it changes. */
import type { SavedKit } from '@/shared/types/saved-game'
import { MAIN_SLOT } from '@/game/components/player/weaponry'
import type { Game } from '@/game/core/game'
import { WEAPON_EVENTS } from '@/game/weapons/weapon-events'

/** The knife of the arrival, carried where the big weapon will go. */
export const KNIFE_ID = 'axe'

/** Give the starting weapons of the run, or the ones of a saved game. */
export function giveStartingWeapons(game: Game) {
  const { difficulty } = game
  const player = game.player!
  const weaponry = player.weaponry

  for (const id of game.runWeapons) {
    weaponry.pushStartingWeapon(game.weaponRegistry.createInstance(id, { rarityIdx: 0, ammoFactor: difficulty.startAmmo, mods: player.mods }))
  }
  // The deployment weapons of the difficulty: the big one is in hand first.
  if (game.world?.kingdom && game.runWeapons.length === 2) weaponry.select(MAIN_SLOT, { silent: true })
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

  player.weaponry.reset()
  player.mods.length = 0

  for (const entry of mods) {
    const [id, level] = entry.split(':')
    game.progression!.applyMod(id!, level ? Number(level) || 1 : 1)
  }

  for (const { id, rarity, mag, ammo, tunes = {}, tags = {} } of weapons) {
    const weapon = game.weaponRegistry.createInstance(id, { rarityIdx: rarity, mods: player.mods })
    weapon.tunes = { ...tunes }
    weapon.tags = { ...tags }
    weapon.magSize = weapon.magazine(player.mods)
    weapon.mag = mag ?? Infinity
    weapon.ammo = ammo ?? Infinity
    player.weaponry.pushStartingWeapon(weapon)
  }

  player.addGuard(guard)
  announceWeapon(game)
}
