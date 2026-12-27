/* A fallen player: the second winds, the second chance bought, the end. */
import { RESPAWN_SECONDS } from '../core/constants.ts'
import type { Game } from '../core/game.ts'
import { REVIVE_GRACE } from '../entities/player/player.ts'
import { modLevel } from '../weapons/weapon-modifiers.ts'
import { announceWeapon, giveStartingWeapons } from './kit.ts'

/** Immunity a level of Dernier souffle adds to the one of every second wind. */
const LASTSTAND_GRACE = 2

export function updateRespawn(game: Game, dt: number) {
  const player = game.player!

  if (player.alive) {
    game.deadTimer = 0
    return
  }
  // In a session those who are out wait for the next wave; the host ends
  // the run.
  const waves = game.progression && game.progression.phase !== 'idle'

  if (game.link && player.out) return

  game.deadTimer += dt

  if (game.deadTimer < RESPAWN_SECONDS) return

  game.deadTimer = RESPAWN_SECONDS

  if (player.winds <= 0) {
    // Nothing left to get up with: a second chance is offered, once it is gone the end comes.
    game.chances.update(dt)

    if (!player.out) return
  } else if ((waves || game.link) && player.revive()) {
    player.invuln = REVIVE_GRACE + LASTSTAND_GRACE * Math.max(0, modLevel(player.mods, 'laststand') - 1)
    game.deadTimer = 0
    game.notify('SECOND SOUFFLE')
    return
  }
  // A death ends a run with waves.
  if (waves) {
    game.publishHud()
    game.endRun()
    return
  }

  const { x = 0, z = 0 } = game.world.spawn ?? {}
  player.reset({
    position: { x, y: game.world.heightAt(x, z), z },
  })
  // The reset empties the inventory.
  giveStartingWeapons(game)
  announceWeapon(game)
}

/** A player who fell is back, with what they carry, when the next wave starts. */
export function reviveForWave(game: Game) {
  const player = game.player

  if (!player || !game.link || player.alive) return

  const { x = 0, z = 0 } = game.world.spawn ?? {}
  player.getUp({ x, y: game.world.heightAt(x, z), z })
  // Back on their feet, with no second wind to spare.
  player.winds = 0
  game.deadTimer = 0
  game.chances.decline()
}

/**
 * Who the camera follows: the player, or one still standing once they are
 * out. A shot moves on to the next.
 */
export function watchedPlayer(game: Game) {
  const player = game.player!
  const standing = game.link?.others.filter((other) => other.alive) ?? []

  if (!player.out || standing.length === 0) return player

  return standing[game.watching % standing.length]
}
