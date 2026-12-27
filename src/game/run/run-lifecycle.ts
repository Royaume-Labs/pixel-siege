/* What a run sets up on the world, and what it leaves nothing of when over. */
import { hashSeed, SeededRandom } from '../core/rng.ts'
import type { Game } from '../core/game.ts'
import { Player } from '../entities/player/player.ts'
import { GroundWeaponSystem } from '../systems/ground-weapon-system.ts'
import { giveStartingWeapons } from './kit.ts'
import { createRunSystems, disposeRunSystems } from './run-systems.ts'

/** The player, the systems and the views of a run, before its arrival. */
export function prepareRun(game: Game, seed: string) {
  game.squad.clear()
  game.chances.reset()
  game.discoveries.reset()
  game.hunt.reset()
  game.ownKills = 0
  game.mapOpen = false
  if (game.world.generator) game.world.regenerate(seed)
  const { x = 0, z = 0 } = game.world.spawn ?? {}
  game.rng = new SeededRandom(hashSeed(`combat:${seed}`))
  const player = new Player({
    id: 1,
    events: game.events,
    position: { x, y: game.world.heightAt(x, z), z },
  })
  player.look = game.look
  game.player = player
  giveStartingWeapons(game)
  if (game.world.kingdom) game.groundWeapons = new GroundWeaponSystem(game.world)
  createRunSystems(game, seed)
  game.cameraController?.reset?.()
  game.cameraController?.setWorld?.(game.world)
  game.cameraController?.setPlayer?.(player)
  game.views.create()
  game.squad.join()
  game.hudTimer = 0
  game.deadTimer = 0
}

/** The run is over, or another one starts: nothing of it stays. */
export function teardownRun(game: Game) {
  game.squad.leave()
  game.discoveries.reset()
  game.hunt.reset()
  game.arrival.reset()
  game.nightVision = false
  game.teammates.clear()
  game.pendingMods = false
  game.sound.reset()
  game.shop.reset()
  game.supplies.hand.stow()
  game.views.dispose()
  disposeRunSystems(game)
  game.groundWeapons = null
  game.rng = null
  game.player?.dispose()
  game.player = null
  game.cameraController?.reset?.()
}
