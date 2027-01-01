/*
 * The safety net under the ways of the map: a zombie caught on the world,
 * left far behind the squad, standing still where it helps nobody, or set
 * where no player comes, is brought back near the player it comes at, out of
 * their sight. It counts nowhere: it keeps its health, its wounds and its
 * pace, and digs its way out of the ground again as at its spawn, so that the
 * player sees it come rather than see it pop. A boss keeps its seat.
 */
import { ENEMY_TUNING } from "@/game/data/enemy-tuning"
import { WAVES } from "@/game/data/waves"
import { Zombie } from "@/game/entities/enemy/zombies/index"
import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import { randomSpotOutOfSight } from "@/game/world/spot-in-sight"
import type { CircleHit } from "@/game/world/collision/collision-queries"
import type { Point } from "@/game/world/world-constants"
import type { Enemy } from "@/game/entities/enemy/enemy"
import type { Player } from "@/game/entities/player/player"
import type { EnemyWorld } from "@/game/systems/enemies/enemy-system"

/** What one zombie went through since it last got somewhere. */
interface Patience {
  /** Seconds spent pushing on the world, or sliding along it. */
  stuck: number
  /** Seconds spent beyond `relocateDistance` of every living player. */
  far: number
  /** Farthest from a player since it last got closer: progress is measured from here. */
  farthest: number
  /** Where it stood when it last moved, and the seconds spent within `stillRadius` of it. */
  x: number
  z: number
  still: number
  /** Seconds spent where no player comes to it. */
  lost: number
  /** Seconds spent beyond a blow's reach without getting closer to a player, and the seconds it touched the world lately. */
  hover: number
  touch: number
}

/** Metres within which two other zombies make a crowd. */
const CROWD = 1.3

/**
 * Brings back the zombies nothing else frees. Only the machine that runs the
 * zombies has one: the others read its rows.
 */
export class EnemyRelocation {
  readonly #patience = new WeakMap<Enemy, Patience>()
  readonly #world: EnemyWorld
  readonly #random: () => number
  /** The enemies of the run: a zombie pressed among others waits its turn, it is not stuck. */
  readonly #others: () => readonly Enemy[]
  /** Reused from one search to the next: a search allocates nothing. */
  readonly #hit: CircleHit = { hit: false, support: null }
  readonly #at = { x: 0, z: 0 }
  /** Whom the spot of the moment keeps clear of, and where it must lead. */
  #players: readonly Player[] = []
  #enemy: Enemy | null = null
  #target: Player | null = null
  /** Whether the spot must be on a way to the player: so wherever the map knows its ways. */
  #side = false
  /** Whether the map knows no way out of the player's own place: the spot then comes nearer, within their room rather than outside its walls. */
  #blind = false
  /** Seconds before the next one is brought back. */
  #cooldown = 0
  readonly #clear = (x: number, z: number) => this.#stands(x, z)
  /** The round of bringing back, and when each zombie was last brought back in one: a zombie served this round waits for the others first. */
  #round = 0
  readonly #served = new WeakMap<Enemy, number>()
  #servedWaiting = false
  #relocated = false

  constructor({ world, random, others }: { world: EnemyWorld; random: () => number; others: () => readonly Enemy[] }) {
    this.#world = world
    this.#random = random
    this.#others = others
  }

  tick(dt: number) {
    this.#cooldown = Math.max(0, this.#cooldown - dt)
    // A slot stayed free for a frame while only zombies already served this round waited: the round starts over.
    if (this.#cooldown === 0 && this.#servedWaiting && !this.#relocated) this.#round++
    this.#servedWaiting = false
    this.#relocated = false
  }

  reset() {
    this.#cooldown = 0
    this.#round++
  }

  /**
   * Counts what `enemy` went through this frame, and brings it back when it
   * has had enough. `target` is the nearest living player, `distance` metres
   * away; `blocked` when the zombie pushed on the world it wanted to cross,
   * or slid along it.
   */
  watch(enemy: Enemy, players: readonly Player[], target: Player, distance: number, blocked: boolean, dt: number) {
    if (!target.alive || enemy.summonedBy !== null || enemy.definition.boss) return
    // A blow under way lands first.
    if (enemy instanceof Zombie && enemy.attack) return

    const patience = this.#patience.get(enemy) ?? this.#endure(enemy, distance)
    const { stuckRelocate, relocateProgress, relocateDistance, relocateRing, farRelocate, stillRelocate, lostRelocate, hoverRelocate } = ENEMY_TUNING
    const reach = enemy.radius + ENEMY_TUNING.meleeReach

    if (distance <= patience.farthest - relocateProgress) {
      // It got somewhere: the count starts over from here.
      patience.stuck = 0
      patience.hover = 0
      patience.farthest = distance
    } else if (distance > patience.farthest) {
      // The player walked away: progress is measured from where they stand.
      patience.farthest = distance
    }

    patience.far = distance > relocateDistance ? patience.far + dt : 0
    // Nearer than the ring it would come up in, a zombie has nothing to gain.
    patience.stuck = blocked && distance > relocateRing.min ? patience.stuck + dt : Math.max(0, patience.stuck - dt)

    // Hover: beyond a blow's reach, no closer to the player for long, touching the world as it goes, and not pressed among others waiting their turn.
    patience.touch = blocked ? patience.touch + dt : Math.max(0, patience.touch - dt)
    patience.hover = distance > reach && !this.#crowded(enemy) ? patience.hover + dt : 0

    // Still: within a metre of where it stood, a player out of its reach and beyond the ring it would come up in.
    const { position } = enemy

    if (Math.hypot(position.x - patience.x, position.z - patience.z) > ENEMY_TUNING.stillRadius) {
      patience.x = position.x
      patience.z = position.z
      patience.still = 0
    } else if (distance > reach && distance > relocateRing.min) patience.still += dt

    // Lost: off the ground one walks, over a roof, or, where the map knows its ways, behind what it gives no way through.
    const stray = !this.#world.walkableAt(position.x, position.z) || position.y - this.#world.heightAt(position.x, position.z) > ENEMY_TUNING.roofRise
    const knows = this.#world.map?.reaches !== undefined
    // Where it knows no way out of the player's own place, a crowd at a wall never moves: one touching the world there is lost too.
    const blind = knows && this.#world.knowsWays !== undefined && !this.#world.knowsWays(target.position)
    const beyond = knows && distance > reach && (blind ? patience.touch > 0 : !this.#world.reaches(position.x, position.z, target.position))

    patience.lost = stray || beyond ? patience.lost + dt : 0

    const hovering = patience.hover >= hoverRelocate && patience.touch > 0

    if (
      this.#cooldown > 0 ||
      (!hovering && patience.far < farRelocate && patience.stuck < stuckRelocate && patience.still < stillRelocate && patience.lost < lostRelocate)
    ) {
      return
    }

    // Served this round already: the others go first, and the round turns when none of them waits.
    if (this.#served.get(enemy) === this.#round) {
      this.#servedWaiting = true
      return
    }

    this.#players = players
    this.#enemy = enemy
    this.#target = target
    // Where the map knows its ways, the spot is on one of them.
    this.#side = this.#world.map?.reaches !== undefined
    this.#blind = this.#side && this.#world.knowsWays !== undefined && !this.#world.knowsWays(target.position)
    // Far enough to be met, or as far as the player's side of the map allows.
    const spot =
      randomSpotOutOfSight(
        this.#world,
        this.#random,
        target.position,
        target.yaw,
        target.position.y + PLAYER_DIMENSIONS.eyeHeight,
        relocateRing,
        WAVES.sightAttempts,
        this.#clear,
      ) ??
      randomSpotOutOfSight(
        this.#world,
        this.#random,
        target.position,
        target.yaw,
        target.position.y + PLAYER_DIMENSIONS.eyeHeight,
        { min: relocateRing.min / 2, max: relocateRing.min },
        WAVES.sightAttempts,
        this.#clear,
      )

    this.#enemy = null
    this.#cooldown = ENEMY_TUNING.relocateInterval

    if (!spot) {
      // Nothing free around the player now: it is looked for again later.
      this.#forget(patience)
      return
    }

    this.#relocate(enemy, target, spot, patience)
  }

  #endure(enemy: Enemy, distance: number) {
    const patience: Patience = { stuck: 0, far: 0, farthest: distance, x: enemy.position.x, z: enemy.position.z, still: 0, lost: 0, hover: 0, touch: 0 }

    this.#patience.set(enemy, patience)
    return patience
  }

  /** Whether two other living zombies stand within a body of `enemy`: it waits behind a crowd, not at a wall. */
  #crowded(enemy: Enemy): boolean {
    const { x, z } = enemy.position
    const others = this.#others()
    let near = 0

    for (let k = 0; k < others.length; k++) {
      const other = others[k]!

      if (other === enemy || !other.alive) continue

      if (Math.hypot(other.position.x - x, other.position.z - z) < CROWD) near++
      if (near === 2) return true
    }

    return false
  }

  /** The counts start over: whatever it went through is behind it. */
  #forget(patience: Patience) {
    patience.far = 0
    patience.stuck = 0
    patience.still = 0
    patience.lost = 0
    patience.hover = 0
  }

  /** Whether the zombie of the moment fits at `(x, z)`, clear of every player, and on a way to the player when the map knows the ways. */
  #stands(x: number, z: number): boolean {
    const enemy = this.#enemy
    const target = this.#target

    if (!enemy || !target) return false

    // Out of a blind place the spot comes as near as half the ring: in the player's room, not beyond its walls.
    const keepOff = this.#blind ? ENEMY_TUNING.relocateRing.min / 2 : ENEMY_TUNING.relocateKeepOff

    for (const player of this.#players) {
      if (Math.hypot(player.position.x - x, player.position.z - z) < keepOff) return false
    }

    const at = this.#at
    at.x = x
    at.z = z

    if (this.#world.collideCircle(at, enemy.radius, this.#world.heightAt(x, z), enemy.height, false, this.#hit).hit) return false

    // The spot is the player's own cell, or on a way to them: never another pocket nobody comes from.
    return !this.#side || this.#world.reaches(x, z, target.position)
  }

  /** Under the ground again at `spot`, to dig its way out as at its spawn. */
  #relocate(enemy: Enemy, target: Player, spot: Point, patience: Patience) {
    this.#served.set(enemy, this.#round)
    this.#relocated = true
    const { position } = enemy

    position.x = spot.x
    position.z = spot.z
    position.y = this.#world.heightAt(spot.x, spot.z)
    // It comes up facing the player, as a spawn does.
    enemy.yaw = Math.atan2(spot.x - target.position.x, spot.z - target.position.z)
    enemy.state = "spawning"
    enemy.spawnT = enemy.spawnDuration
    enemy.stuckT = 0
    enemy.avoidT = 0
    this.#forget(patience)
    patience.x = spot.x
    patience.z = spot.z
    patience.farthest = Math.hypot(spot.x - target.position.x, spot.z - target.position.z)
  }
}
