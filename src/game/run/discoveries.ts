/*
 * A zombie enters the bestiary of a player once that player has seen it with
 * their own eyes: each machine judges of what its player sees, so a zombie
 * spotted by one is not spotted for the others.
 */
import { CORE_EVENTS } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import { ENEMY_TUNING } from "@/game/data/enemy-tuning"
import { ZOMBIES } from "@/game/data/zombies/index"
import type { Enemy } from "@/game/entities/enemy/enemy"
import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import type { Player } from "@/game/entities/player/player"

/** Seconds between two looks. */
const LOOK_EVERY = 0.2
/** Widest angle, in radians, between the aim and a zombie the player sees. */
const HALF_CONE = 1.25
/** Seen from this far at most: beyond, a model is a dot. */
const SIGHT = 80

export class Discoveries {
  readonly #game: Game
  /** Kinds already told of, in this run. */
  readonly #told = new Set<string>()
  #timer = 0

  constructor(game: Game) {
    this.#game = game
  }

  reset() {
    this.#told.clear()
    this.#timer = 0
  }

  update(dt: number) {
    const game = this.#game
    const player = game.player
    const enemies = game.enemySystem?.enemies

    if (!player || !enemies) return

    // Nothing left to find: every modelled kind was seen.
    if (this.#told.size >= Object.keys(ZOMBIES).length) return

    this.#timer -= dt

    if (this.#timer > 0) return

    this.#timer = LOOK_EVERY

    for (const enemy of enemies) {
      if (!enemy.alive || this.#told.has(enemy.kind) || !Object.hasOwn(ZOMBIES, enemy.kind)) continue
      if (!this.#sees(player, enemy)) continue

      this.#told.add(enemy.kind)
      game.events.emit(CORE_EVENTS.ZOMBIE_SEEN, { kind: enemy.kind, wave: game.progression?.wave || 1 })
    }
  }

  /** In front of the player, near enough, and nothing solid in between: seen from their eye. */
  #sees(player: Player, enemy: Enemy) {
    const eye = player.position.y + PLAYER_DIMENSIONS.eyeHeight
    const targetY = enemy.position.y + enemy.height * 0.6
    const x = enemy.position.x - player.position.x
    const y = targetY - eye
    const z = enemy.position.z - player.position.z
    const length = Math.hypot(x, y, z)

    if (length > SIGHT || length < 0.001) return false

    const cos = player.pitch
    const sin = Math.sin(player.pitch)
    // Forward is `(-sin yaw, -cos yaw)`; the aim rises with the pitch.
    const dot = ((-Math.sin(player.yaw) * x - Math.cos(player.yaw) * z) * cos + y * sin) / length

    if (dot < Math.cos(HALF_CONE)) return false

    return !this.#game.world.rayWorld(
      player.position.x,
      eye,
      player.position.z,
      x / length,
      y / length,
      z / length,
      Math.max(0, length - ENEMY_TUNING.playerGap),
    )
  }
}
