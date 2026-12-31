/* What a run sets up on the world, and what it leaves nothing of when over. */
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { applyRunSettings } from "@/game/core/apply-settings"
import type { Game } from "@/game/core/game"
import type { RunOptions } from "@/game/core/game-options"
import { TRANSITIONS } from "@/game/core/transitions"
import { Player } from "@/game/entities/player/player"
import { GroundWeaponSystem } from "@/game/systems/ground-weapon-system"
import type { Checkpoint } from "@/game/systems/multiplayer/checkpoint"
import { giveStartingWeapons, keepClassMain } from "@/game/run/kit"
import { createRunSystems, disposeRunSystems } from "@/game/run/run-systems"
import type { SavedGame } from "@/shared/types/saved-game"

/** The player, the systems and the views of a run, before its arrival. */
export const prepareRun = (game: Game, seed: string) => {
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

/** The run is over, or another one starts: nothing of it stays but the main weapon it ended with. */
export const teardownRun = (game: Game) => {
  // Read before the player goes: the interface may still ask the class to take it.
  keepClassMain(game)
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
  game.streams = null
  game.player?.dispose()
  game.player = null
  game.cameraController?.reset?.()
}

/**
 * Enters the run of `seed` from the menu: what the run keeps of the player
 * is taken here, then the run is prepared, its arrival armed, and the state
 * entered. The state it comes from is checked by the game.
 */
export const enterRun = (game: Game, seed: string, { weapons, difficulty = "normal", session = null, drop = null, profile, classKit }: RunOptions = {}) => {
  game.seed = seed
  teardownRun(game)
  game.session = session
  game.time = 0
  game.difficulty = DIFFICULTIES[difficulty]
  game.notice = null
  game.announcement = null
  game.runWeapons = weapons ?? game.startingWeapons ?? game.difficulty.start
  // The run keeps these from here, whatever the player's become since.
  game.setProgression(profile, classKit)
  game.runUnlocks = game.unlocks
  game.runClassKit = game.classKit
  prepareRun(game, seed)
  game.arrival.arm(seed, drop)
  applyRunSettings(game)
  game.applyState(TRANSITIONS.startRun.to)
}

/** Starts the waves of the run, at the one of `save` when there is one. */
export const startWavesOf = (game: Game, save?: SavedGame) => {
  // The waves of a guest are those of its host.
  if (game.link?.role === "guest") return
  if (!game.progression || game.progression.phase !== "idle") return
  // A run everybody had left is taken up where it stood.
  const checkpoint = game.link && game.session?.takeCheckpoint()

  if (checkpoint) return game.squad.resume(checkpoint as Checkpoint)
  // The first wave waits for the squad to be on the ground.
  if (game.arrival.underway) {
    game.arrival.wavesDue = { save }
    return
  }
  // A run saved whole goes on from where it was left.
  if (save?.state) return game.squad.takeUp(save)

  game.loot!.placeChests(1 + (game.link?.others.length ?? 0))
  if (save) game.squad.restore(save)
  game.progression.start(save?.wave)
}
