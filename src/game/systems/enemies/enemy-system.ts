import { clamp } from "@/shared/utils/math"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { ENEMY_TUNING } from "@/game/data/enemy-tuning"
import { ACTOR_EVENTS, type ActorKilledEvent } from "@/game/entities/actor"
import { Enemy } from "@/game/entities/enemy/enemy"
import { Zombie } from "@/game/entities/enemy/zombies/index"
import { BOSS } from "@/game/data/boss"
import { WAVES } from "@/game/data/waves"
import { MOD_EFFECTS } from "@/game/data/mods"
import { DAMAGE_TYPES, applyDamage, createDamageSource, resolveDamageAttacker } from "@/game/weapons/damage"
import { modLevel } from "@/game/weapons/weapon-modifiers"
import { createEnemyBehaviourRegistry, type BehaviourContext, type EnemyBehaviourRegistry } from "@/game/systems/enemies/enemy-behaviours"
import { createEnemyRegistry, type EnemyRegistry } from "@/game/systems/enemies/enemy-registry"
import { EnemyRelocation } from "@/game/systems/enemies/enemy-relocation"
import type { DifficultyDefinition } from "@/game/data/difficulties"
import type { EventBus } from "@/game/core/event-bus"
import type { Player } from "@/game/entities/player/player"
import type { Vector3Like } from "@/game/entities/entity"
import type { World } from "@/game/world/world"
import type { Point } from "@/game/world/world-constants"

export const ENEMY_EVENTS = Object.freeze({ SPAWNED: "enemy-spawned", KILLED: "enemy-killed", PLAYER_HURT: "enemy-hurt-player" })

export type EnemyWorld = Pick<
  World,
  "collideCircle" | "rayWorld" | "heightAt" | "halfExtent" | "spawnManager" | "directionAt" | "reaches" | "walkableAt" | "map"
> & {
  directionsFrame?: () => void
  knowsWays?: (target: Readonly<Point>) => boolean
}

export interface EnemySystemOptions {
  events: EventBus
  world: EnemyWorld
  getPlayer: () => Player | null
  /** Every player of the run; `getPlayer` alone when absent. */
  getPlayers?: () => readonly Player[]
  /** Gameplay RNG draw in `[0, 1)`. */
  random: () => number
  difficulty?: DifficultyDefinition
  registry?: EnemyRegistry
  behaviours?: EnemyBehaviourRegistry
  /** A zombie that walks into a door of the map pushes it open; told where it stands. */
  pushDoor?: (x: number, z: number) => void
}

const MAX_COLLISION_RADIUS = 1
/** Gap between a boss and the monsters it calls. */
const SUMMON_DISTANCE = 2

/** Ids below are kept for the players. */
const FIRST_ENEMY_ID = 1000

/** Distance from `from` to a player; the downed ones are out of reach. */
const range = ({ alive, position }: Player, from: Vector3Like) => {
  return alive ? Math.hypot(position.x - from.x, position.z - from.z) : Infinity
}

/** The closest living player, any of them when all are down. */
const nearest = (players: readonly Player[], from: Vector3Like) => {
  let best = players[0]!

  for (let i = 1; i < players.length; i++) {
    if (range(players[i]!, from) < range(best, from)) best = players[i]!
  }

  return best
}

/**
 * A blow reached a player: `applied` is what got through, `damage` what was
 * meant. A short invulnerability follows, and the player is told on their own
 * bus: the stand-in of a player on another machine has one of its own, so
 * what reaches it is told nowhere but there.
 */
export const hurtPlayer = (player: Player, applied: number, damage: number) => {
  if (applied === 0) return false

  player.invuln = ENEMY_TUNING.playerInvulnerability
  player.hurtT = ENEMY_TUNING.playerHurtTime
  player.events.emit(ENEMY_EVENTS.PLAYER_HURT, { damage })
  return true
}

/**
 * Owns the enemies of a run: spawn, behaviours,
 * movement against the world, attacks and cleanup. Score, loot and waves
 * belong to the listeners of `ENEMY_EVENTS`.
 */
export class EnemySystem {
  readonly #lastSeen = new WeakMap<
    Vector3Like,
    {
      x: number
      z: number
    }
  >()
  readonly #moving = new WeakSet<Vector3Like>()
  /** What one enemy perceives: filled for each of them, never rebuilt. */
  readonly #context: BehaviourContext
  readonly #away = { x: 0, z: 0 }
  readonly #velocity = { x: 0, z: 0 }
  /** The way through the map of the enemy of the frame: filled for each of them, never made. */
  readonly #field = { x: 0, z: 0 }
  /** The player the enemy of the frame goes for. */
  #target: Player | null = null
  readonly registry: EnemyRegistry
  /** Enemies killed during the run. */
  kills = 0
  #enemies: Enemy[] = []
  #behaviours: EnemyBehaviourRegistry
  #relocation: EnemyRelocation
  #options: EnemySystemOptions
  #difficulty: DifficultyDefinition
  #nextId = FIRST_ENEMY_ID
  /** Wave of the last spawn, the one summoned monsters belong to. */
  #wave = 1
  #unsubscribe: () => void

  constructor(options: EnemySystemOptions) {
    this.#options = options
    this.#difficulty = options.difficulty ?? DIFFICULTIES.normal
    this.registry = options.registry ?? createEnemyRegistry()
    this.#behaviours = options.behaviours ?? createEnemyBehaviourRegistry()
    this.#relocation = new EnemyRelocation({
      world: options.world,
      random: options.random,
      others: () => this.#enemies,
    })
    const context = (this.#context = {
      enemy: null as unknown as Enemy,
      others: this.#enemies,
      away: this.#away,
      distance: 0,
      visible: false,
      field: null,
      move: this.#velocity,
      dt: 0,
      random: options.random,
      strike: (share, push, launch) => this.#strike(share, push, launch),
      summon: (kind, count) => this.#summon(context.enemy, kind, count),
    })
    this.#unsubscribe = options.events.on(ACTOR_EVENTS.KILLED, (event: ActorKilledEvent) => this.#onKilled(event))
  }

  /** The difficulty of the enemies to come; those already standing stay as they were made. */
  setDifficulty(difficulty: DifficultyDefinition) {
    this.#difficulty = difficulty
  }

  /** Live enemies. Dead ones leave at the end of the next update. */
  get enemies(): readonly Enemy[] {
    return this.#enemies
  }

  spawn(
    kind: string,
    {
      x,
      z,
    }: {
      x: number
      z: number
    },
    wave = 1,
  ) {
    this.#wave = wave
    const { world, events, random } = this.#options
    const ground = world.heightAt(x, z)
    const enemy = this.registry.create(kind, {
      id: this.#nextId++,
      position: { x, y: ground, z },
      difficulty: this.#difficulty,
      wave,
      events,
      random,
    })
    // Comes in facing its target.
    const player = this.#options.getPlayer()

    if (player) {
      enemy.yaw = Math.atan2(x - player.position.x, z - player.position.z)
    }
    // Fail here, not mid-frame, on a behaviour id that does not exist.
    for (const id of enemy.behaviours) this.#behaviours.require(id)

    this.#enemies.push(enemy)
    events.emit(ENEMY_EVENTS.SPAWNED, { enemy })
    return enemy
  }

  update(dt: number) {
    const players = this.#players()

    for (const player of players) this.#track(player, dt)

    this.#removeDead()
    this.#relocation.tick(dt)
    this.#options.world.directionsFrame?.()

    if (players.length) {
      for (const enemy of this.#enemies) {
        this.#updateEnemy(enemy, players, dt)
      }
    }

    this.#removeDead()
  }

  /** An enemy whose state comes from the host of a session. */
  adopt(id: number, kind: string, position: Vector3Like, wave: number) {
    const enemy = this.registry.create(kind, {
      id,
      position: { ...position },
      difficulty: this.#difficulty,
      wave,
      events: this.#options.events,
      random: this.#options.random,
    })
    this.#enemies.push(enemy)
    // A host who takes over numbers its spawns after these.
    this.#nextId = Math.max(this.#nextId, id + 1)
    this.#wave = wave
    return enemy
  }

  /** Forget an adopted enemy, without any kill. */
  release(enemy: Enemy) {
    const index = this.#enemies.indexOf(enemy)
    if (index >= 0) this.#enemies.splice(index, 1)
  }

  #players() {
    const { getPlayers, getPlayer } = this.#options

    if (getPlayers) return getPlayers()

    const player = getPlayer()
    return player ? [player] : []
  }

  reset() {
    this.#enemies.length = 0
    this.kills = 0
    this.#relocation.reset()
  }

  dispose() {
    this.reset()
    this.#unsubscribe()
  }

  #removeDead() {
    for (let i = this.#enemies.length - 1; i >= 0; i--) {
      if (!this.#enemies[i].alive) this.#enemies.splice(i, 1)
    }
  }

  #updateEnemy(enemy: Enemy, players: readonly Player[], dt: number) {
    if (!enemy.alive) return

    const player = nearest(players, enemy.position)

    if (enemy.definition.boss) enemy.knock = null

    if (enemy.spawnT > 0) {
      enemy.spawnT -= dt

      if (enemy.spawnT > 0) return
    }

    const { position } = enemy
    const x = position.x - player.position.x
    const z = position.z - player.position.z
    const distance = Math.hypot(x, z) || 1
    const away = this.#away
    away.x = x / distance
    away.z = z / distance

    const visible = player.alive && this.#sees(enemy, player)
    const field =
      visible && this.#options.world.spawnManager.walks(position.x, position.z, player.position.x, player.position.z) ? null : this.#way(enemy, player)

    // Face the target, or the way when the map leads elsewhere (models look towards -Z).
    let turn = (field ? Math.atan2(-field.x, -field.z) : Math.atan2(x, z)) - enemy.yaw
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    // A boss at rest keeps the pose it was placed in.
    if (enemy instanceof Zombie && enemy.dormant) turn = 0
    enemy.yaw += clamp(turn, -ENEMY_TUNING.turnRate * dt, ENEMY_TUNING.turnRate * dt)

    const move = this.#velocity
    move.x = 0
    move.z = 0

    if (enemy.knock) {
      move.x += enemy.knock.x
      move.z += enemy.knock.z
      enemy.knock.t -= dt
      enemy.knock.x *= 0.86
      enemy.knock.z *= 0.86
      if (enemy.knock.t <= 0) enemy.knock = null
    }

    if (player.alive) {
      const context = this.#context
      context.enemy = enemy
      context.distance = distance
      context.visible = visible
      context.field = field
      context.dt = dt
      this.#target = player
      enemy.state = "moving"

      for (const id of enemy.behaviours) {
        this.#behaviours.require(id).update(context)
      }

      this.#touch(context, player)
    }

    const blocked = this.#move(enemy, move, dt, players)
    this.#relocation.watch(enemy, players, player, distance, blocked, dt)
  }

  /**
   * The way through the map to a player the enemy cannot walk straight to, as
   * the map knows one; `null` when it knows none, and the chase stays straight.
   */
  #way(
    enemy: Enemy,
    player: Player,
  ): {
    x: number
    z: number
  } | null {
    const field = this.#field
    const { position } = enemy

    return this.#options.world.directionAt(position.x, position.z, player.position, field) ? field : null
  }

  /** A blow of the enemy of the frame, thrown by `strike`. */
  #strike(share: number, push: number, launch: number) {
    const enemy = this.#context.enemy
    const player = this.#target

    if (!player) return

    enemy.touchCd = ENEMY_TUNING.touchCooldown
    const damage = enemy.damage * share

    if (this.#hurt(player, damage, enemy, DAMAGE_TYPES.MELEE)) {
      player.shove(-this.#away.x * push, -this.#away.z * push, launch)
    }
  }

  /** Line of sight from the enemy eyes to the player. */
  #sees(enemy: Enemy, player: Player) {
    const { position, height } = enemy
    const x = player.position.x - position.x
    const y = player.position.y + ENEMY_TUNING.aimHeight - (position.y + height * ENEMY_TUNING.eyeRatio)
    const z = player.position.z - position.z
    const length = Math.hypot(x, y, z) || 1
    return !this.#options.world.rayWorld(
      position.x,
      position.y + height * ENEMY_TUNING.eyeRatio,
      position.z,
      x / length,
      y / length,
      z / length,
      Math.min(length, ENEMY_TUNING.sightDistance),
    )
  }

  /** Note whether a player is on the move, from where it was last. */
  #track({ position }: Player, dt: number) {
    const last = this.#lastSeen.get(position)

    if (last) {
      const speed = Math.hypot(position.x - last.x, position.z - last.z) / dt
      if (speed > 1) this.#moving.add(position)
      else this.#moving.delete(position)
      last.x = position.x
      last.z = position.z
      return
    }

    this.#moving.delete(position)
    this.#lastSeen.set(position, { x: position.x, z: position.z })
  }

  /**
   * The player walked into a melee body: it hurts at once, without waiting for
   * a swing the player would have run past.
   */
  #touch({ enemy, distance, dt, strike }: BehaviourContext, player: Player) {
    enemy.touchCd -= dt

    if (enemy.touchCd > 0 || !this.#moving.has(player.position)) return
    if (enemy instanceof Zombie && enemy.dormant) return
    if (Math.abs(enemy.position.y - player.position.y) >= enemy.height) return
    // Just past the gap, and short of where it stops to swing on its own.
    if (distance > enemy.radius + ENEMY_TUNING.playerGap + 0.03) return

    strike(ENEMY_TUNING.touchShare, 0, 0)
  }

  /** Push a body out of the players it walked, or was shoved, into. */
  #keepOff(enemy: Enemy, players: readonly Player[]) {
    const { position, radius, height } = enemy
    const min = radius + ENEMY_TUNING.playerGap

    for (const player of players) {
      if (!player.alive) continue
      if (Math.abs(position.y - player.position.y) >= height) continue

      const x = position.x - player.position.x
      const z = position.z - player.position.z
      const distance = Math.hypot(x, z)

      if (distance >= min || distance <= 0.0001) continue

      position.x = player.position.x + (x / distance) * min
      position.z = player.position.z + (z / distance) * min
    }
  }

  #move(
    enemy: Enemy,
    move: {
      x: number
      z: number
    },
    dt: number,
    players: readonly Player[],
  ) {
    const { world, random } = this.#options
    const { position } = enemy
    const fromX = position.x
    const fromZ = position.z
    position.x += move.x * dt
    position.z += move.z * dt
    this.#keepOff(enemy, players)
    const { support, hit } = world.collideCircle(
      position,
      // Capped so that the biggest still fit between the buildings.
      Math.min(enemy.radius * 0.82, MAX_COLLISION_RADIUS),
      position.y,
      enemy.height,
      true,
    )

    const wanted = Math.hypot(move.x, move.z) * dt
    const got = Math.hypot(position.x - fromX, position.z - fromZ)

    // Only one that walks can push a door: a boss asleep on his seat does not.
    if (wanted > 0.004 && !(enemy instanceof Zombie && enemy.dormant)) this.#options.pushDoor?.(position.x, position.z)

    if (wanted > 0.004 && got < wanted * 0.35) {
      enemy.stuckT += dt

      if (enemy.stuckT > ENEMY_TUNING.stuckTime) {
        enemy.stuckT = 0
        enemy.avoidT = ENEMY_TUNING.avoidTime
        if (random() < 0.35) enemy.avoidDir *= -1
      }
    } else {
      enemy.stuckT = Math.max(0, enemy.stuckT - dt * 0.5)
    }

    const limit = world.halfExtent - ENEMY_TUNING.worldMargin
    position.x = clamp(position.x, -limit, limit)
    position.z = clamp(position.z, -limit, limit)
    // A boss asleep on his seat keeps the height he was set at: the seat stands over the floor.
    if (!(enemy instanceof Zombie && enemy.dormant)) position.y = support ?? world.heightAt(position.x, position.z)

    // Catching on the world: leaning on a box, or sliding along one after a bump.
    return wanted > 0.004 && (hit || enemy.avoidT > 0)
  }

  /** Ring of monsters around a boss, within its own and the live caps. */
  #summon(boss: Enemy, kind: string, count: number) {
    const own = this.#enemies.filter((enemy) => enemy.alive && enemy.summonedBy === boss.id).length
    const room = Math.min(count, BOSS.maxSummoned - own, WAVES.liveCap - this.#enemies.length)
    const { world, random } = this.#options
    const turn = random() * Math.PI * 2
    const limit = world.halfExtent - ENEMY_TUNING.worldMargin

    for (let i = 0; i < room; i++) {
      const angle = turn + (i / room) * Math.PI * 2
      const reach = boss.radius + SUMMON_DISTANCE
      const spot = {
        x: clamp(boss.position.x + Math.cos(angle) * reach, -limit, limit),
        y: boss.position.y,
        z: clamp(boss.position.z + Math.sin(angle) * reach, -limit, limit),
      }
      // Pushed out of the walls the ring may cross.
      world.collideCircle(spot, this.registry.get(kind).radius, spot.y, 1.8, true)
      this.spawn(kind, spot, this.#wave).summonedBy = boss.id
    }
  }

  /** Hardened mod, then a short invulnerability. */
  #hurt(player: Player, amount: number, enemy: Enemy, damageType: string) {
    const damage = amount * MOD_EFFECTS.hardened.damage ** modLevel(player.mods, "hardened")
    return hurtPlayer(player, applyDamage(player, damage, createDamageSource({ attacker: enemy, damageType })), damage)
  }

  #onKilled({ actor, source }: { actor: unknown; source: unknown }) {
    if (!(actor instanceof Enemy) || !this.#enemies.includes(actor)) return

    this.kills += 1
    // Vampire heals the one who killed, not whoever simulates the zombies.
    const player = this.#options.getPlayer()
    const vampire = modLevel(player?.mods ?? [], "vampire")

    if (player && vampire && resolveDamageAttacker(source) === player) {
      player.heal(MOD_EFFECTS.vampire.heal * vampire)
    }

    this.#options.events.emit(ENEMY_EVENTS.KILLED, { enemy: actor, score: actor.definition.score, corpseTime: ENEMY_TUNING.corpseTime })
  }
}
