/* A fallen player: the second wind, the wait for the next wave, the end. */
import { RESPAWN_SECONDS } from '../core/constants.ts'
import type { Game } from '../core/game.ts'
import { SECOND_WINDS } from '../entities/player/player.ts'
import { announceWeapon, giveStartingWeapons } from './kit.ts'

// ponytail: comes back at the spawn, until the end screen exists.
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

  game.deadTimer = 0

  if ((waves || game.link) && player.revive()) {
    game.notify('SECOND SOUFFLE')
    return
  }
  // A death ends a run with waves (legacy `endGame(false)`).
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

/** A player who fell is back when the next wave starts. */
export function reviveForWave(game: Game) {
  const player = game.player

  if (!player) return
  // Every wave gives the second winds back.
  if (player.alive) player.winds = SECOND_WINDS
  if (!game.link || player.alive) return

  const { x = 0, z = 0 } = game.world.spawn ?? {}
  player.reset({
    position: { x, y: game.world.heightAt(x, z), z },
  })
  giveStartingWeapons(game)
  announceWeapon(game)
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
