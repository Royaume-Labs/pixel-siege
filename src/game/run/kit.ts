/* What the player carries: at the start, from a save, and when it changes. */
import type { SavedKit } from '@/shared/types/saved-game'
import { MAIN_SLOT } from '@/game/components/player/weaponry'
import type { Game } from '@/game/core/game'
import { modOf } from '@/game/data/mods'
import { WEAPON_EVENTS } from '@/game/weapons/weapon-events'
import { weaponBack } from '@/game/weapons/weapon-save'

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

/** Give back to the local player what a save says they carried, `held` being the slot of the weapon they had in hand. */
export function restoreKit(game: Game, { weapons, mods, guard, supplies }: SavedKit, held?: number) {
  const player = game.player!
  player.supplies = { grenade: 0, medkit: 0, ...supplies }

  player.weaponry.reset()
  player.mods.length = 0

  for (const entry of mods) {
    const [id, level] = entry.split(':')
    // A mod the game no longer has is not given back.
    if (modOf(id!)) game.progression!.applyMod(id!, level ? Number(level) || 1 : 1)
  }

  for (const saved of weapons) {
    const weapon = weaponBack(game.weaponRegistry, saved, player.mods)

    if (weapon) player.weaponry.pushStartingWeapon(weapon)
  }

  if (held !== undefined && player.weaponry.weapons[held]) player.weaponry.curW = held
  player.addGuard(guard)
  announceWeapon(game)
}
