/*
 * A zombie caught on the world, or left far behind the squad, is brought back
 * within sight of the player it comes at. It counts nowhere: it keeps its
 * health, its wounds and its pace, and digs its way out of the ground again as
 * at its spawn, so that the player sees it come rather than see it pop.
 */
import { ENEMY_TUNING } from '@/game/data/enemy-tuning'
import { WAVES } from '@/game/data/waves'
import { KingZombie, TigerZombie, Zombie } from '@/game/entities/enemy/zombies/index'
import { PLAYER_DIMENSIONS } from '@/game/entities/player/player-state'
import { randomSpotInSight } from '@/game/world/spot-in-sight'
import type { CircleHit } from '@/game/world/collision/collision-queries'
import type { Point } from '@/game/world/world-constants'
import type { Enemy } from '@/game/entities/enemy/enemy'
import type { Player } from '@/game/entities/player/player'
import type { EnemyWorld } from '@/game/systems/enemies/enemy-system'

/** What one zombie endured since it last got somewhere. */
interface Patience {
  /** Seconds spent pushing on the world, or sliding along it. */
  stuck: number
  /** Seconds spent beyond `relocateDistance` of every living player. */
  far: number
  /** Farthest from a player since it last got closer: progress is measured from here. */
  farthest: number
}

/**
 * Brings back the zombies nothing else frees. Only the machine that runs the
 * zombies has one: the others read its rows.
 */
export class EnemyRelocation {
  readonly #patience = new WeakMap<Enemy, Patience>()
  readonly #world: EnemyWorld
  readonly #random: () => number
  /** Reused from one search to the next: a search allocates nothing. */
  readonly #hit: CircleHit = { hit: false, support: null }
  readonly #at = { x: 0, z: 0 }
  /** Whom the spot of the moment keeps clear of. */
  #players: readonly Player[] = []
  #enemy: Enemy | null = null
  /** Seconds before the next one is brought back. */
  #cooldown = 0
  readonly #clear = (x: number, z: number) => this.#stands(x, z)

  constructor({ world, random }: { world: EnemyWorld; random: () => number }) {
    this.#world = world
    this.#random = random
  }

  tick(dt: number) {
    this.#cooldown = Math.max(0, this.#cooldown - dt)
  }

  reset() {
    this.#cooldown = 0
  }

  /**
   * Counts what `enemy` went through this frame, and brings it back when it
   * has had enough. `target` is the nearest living player, `distance` metres
   * away; `blocked` when the zombie pushed on the world it wanted to cross,
   * or slid along it.
   */
  watch(enemy: Enemy, players: readonly Player[], target: Player, distance: number, blocked: boolean, dt: number) {
    if (!target.alive || enemy.summonedBy !== null || enemy instanceof KingZombie || enemy instanceof TigerZombie) return
    // A blow under way lands first.
    if (enemy instanceof Zombie && enemy.attack) return

    const patience = this.#patience.get(enemy) ?? this.#endure(enemy, distance)
    const { stuckRelocate, relocateProgress, relocateDistance, relocateRing, farRelocate } = ENEMY_TUNING

    if (distance <= patience.farthest - relocateProgress) {
      // It got somewhere: the count starts over from here.
      patience.stuck = 0
      patience.farthest = distance
    } else if (distance > patience.farthest) {
      // The player walked away: progress is measured from where they stand.
      patience.farthest = distance
    }

    patience.far = distance > relocateDistance ? patience.far + dt : 0
    // Nearer than the ring it would come up in, a zombie has nothing to gain.
    patience.stuck = blocked && distance > relocateRing.min ? patience.stuck + dt : Math.max(0, patience.stuck - dt)

    if (this.#cooldown > 0 || (patience.far < farRelocate && patience.stuck < stuckRelocate)) return

    const { position } = target

    this.#players = players
    this.#enemy = enemy
    const spot = randomSpotInSight(
      this.#world,
      this.#random,
      position,
      position.y + PLAYER_DIMENSIONS.eyeHeight,
      relocateRing,
      WAVES.sightAttempts,
      this.#clear,
    )

    this.#enemy = null
    this.#cooldown = ENEMY_TUNING.relocateInterval

    if (!spot) {
      // Nothing free around the player now: it is looked for again later.
      patience.far = 0
      patience.stuck = 0
      return
    }

    this.#relocate(enemy, target, spot, patience)
  }

  #endure(enemy: Enemy, distance: number) {
    const patience: Patience = { stuck: 0, far: 0, farthest: distance }

    this.#patience.set(enemy, patience)
    return patience
  }

  /** Whether the zombie of the moment fits at `(x, z)`, clear of every player. */
  #stands(x: number, z: number): boolean {
    const enemy = this.#enemy!

    for (const player of this.#players) {
      if (Math.hypot(player.position.x - x, player.position.z - z) < ENEMY_TUNING.relocateKeepOff) return false
    }

    const at = this.#at
    at.x = x
    at.z = z
    return !this.#world.collideCircle(at, enemy.radius, this.#world.heightAt(x, z), enemy.height, false, this.#hit).hit
  }

  /** Under the ground again at `spot`, to dig its way out as at its spawn. */
  #relocate(enemy: Enemy, target: Player, spot: Point, patience: Patience) {
    const { position } = enemy

    position.x = spot.x
    position.z = spot.z
    position.y = this.#world.heightAt(spot.x, spot.z)
    // It comes up facing the player, as a spawn does.
    enemy.yaw = Math.atan2(spot.x - target.position.x, spot.z - target.position.z)
    enemy.state = 'spawning'
    enemy.spawnT = enemy.spawnDuration
    enemy.stuckT = 0
    enemy.avoidT = 0
    patience.stuck = 0
    patience.far = 0
    patience.farthest = Math.hypot(spot.x - target.position.x, spot.z - target.position.z)
  }
}
