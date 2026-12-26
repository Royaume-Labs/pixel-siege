import type { BurnState } from '../../weapons/capabilities/status.ts'
import { DIFFICULTIES } from '../../data/difficulties.ts'
import { ENEMY_TUNING } from '../../data/enemy-behaviour-profiles.ts'
import { ACTOR_EVENTS, type ActorKilledEvent } from '../../entities/actor.ts'
import { Enemy } from '../../entities/enemy/enemy.ts'
import { MegaBoss } from '../../entities/enemy/mega-boss.ts'
import {
  KingZombie,
  TigerZombie,
  Zombie,
} from '../../entities/enemy/zombies/index.ts'
import { MEGA_BOSS_TUNING } from '../../data/mega-bosses.ts'
import { WAVES } from '../../data/waves.ts'
import {
  DAMAGE_TYPES,
  applyDamage,
  createDamageSource,
  type DamageSource,
} from '../../weapons/damage.ts'
import {
  createEnemyBehaviourRegistry,
  type BehaviourContext,
  type EnemyBehaviourRegistry,
} from './enemy-behaviours.ts'
import { createEnemyRegistry, type EnemyRegistry } from './enemy-registry.ts'
import type { DifficultyDefinition } from '../../data/difficulties.ts'
import type { EventBus } from '../../core/event-bus.ts'
import type { Player } from '../../entities/player/player.ts'
import type { Vector3Like } from '../../entities/entity.ts'
import type { World } from '../../world/world.ts'

export const ENEMY_EVENTS = Object.freeze({
  SPAWNED: 'enemy-spawned',
  KILLED: 'enemy-killed',
  ORB_FIRED: 'enemy-orb-fired',
  ORB_IMPACTED: 'enemy-orb-impacted',
  PLAYER_HURT: 'enemy-hurt-player',
})

/** Enemy projectile in flight. */
export interface EnemyOrb extends Vector3Like {
  vx: number
  vy: number
  vz: number
  damage: number
  life: number
  owner: Enemy
}

export type EnemyWorld = Pick<
  World,
  'collideCircle' | 'rayWorld' | 'heightAt' | 'halfExtent'
>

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
  /** Length of the entrance of a kind, when not the default one. */
  spawnTime?: (kind: string) => number
}

const MAX_COLLISION_RADIUS = 1
/** Gap between a boss and the monsters it calls. */
const SUMMON_DISTANCE = 2

/** Ids below are kept for the players. */
const FIRST_ENEMY_ID = 1000

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

/** The closest living player, any of them when all are down. */
function nearest(players: readonly Player[], from: Vector3Like) {
  const range = ({ alive, position }: Player) =>
    alive ? Math.hypot(position.x - from.x, position.z - from.z) : Infinity
  return players.reduce((best, player) =>
    range(player) < range(best) ? player : best,
  )
}

/** A monster on slippery ground misses half of its blows. */
function slips(enemy: Enemy, random: () => number) {
  return enemy.statusEffects.has('slip') && random() < 0.5
}

/** A shrunk monster hits a lot less hard. */
const SHRUNK_DAMAGE = 0.4

function damageOf(enemy: Enemy) {
  return enemy.statusEffects.has('shrink')
    ? enemy.damage * SHRUNK_DAMAGE
    : enemy.damage
}

/**
 * Owns the enemies of a run and their projectiles: spawn, behaviours,
 * movement against the world, attacks and cleanup. Score, loot and waves
 * belong to the listeners of `ENEMY_EVENTS`.
 */
export class EnemySystem {
  readonly #lastSeen = new WeakMap<Vector3Like, { x: number; z: number }>()
  readonly #moving = new WeakSet<Vector3Like>()
  readonly registry: EnemyRegistry
  readonly orbs: EnemyOrb[] = []
  /** Enemies killed during the run. */
  kills = 0
  #enemies: Enemy[] = []
  #behaviours: EnemyBehaviourRegistry
  #options: EnemySystemOptions
  #difficulty: DifficultyDefinition
  #nextId = FIRST_ENEMY_ID
  #time = 0
  /** Wave of the last spawn, the one summoned monsters belong to. */
  #wave = 1
  #unsubscribe: () => void

  constructor(options: EnemySystemOptions) {
    this.#options = options
    this.#difficulty = options.difficulty ?? DIFFICULTIES.normal
    this.registry = options.registry ?? createEnemyRegistry()
    this.#behaviours = options.behaviours ?? createEnemyBehaviourRegistry()
    this.#unsubscribe = options.events.on(
      ACTOR_EVENTS.KILLED,
      ({ actor }: ActorKilledEvent) => this.#onKilled(actor),
    )
  }

  /** Live enemies. Dead ones leave at the end of the next update. */
  get enemies(): readonly Enemy[] {
    return this.#enemies
  }

  spawn(kind: string, { x, z }: { x: number; z: number }, wave = 1) {
    this.#wave = wave
    const { world, events, random } = this.#options
    const ground = world.heightAt(x, z)
    const lift = this.registry.get(kind).flying
      ? ENEMY_TUNING.spawnHoverHeight
      : 0
    const enemy = this.registry.create(kind, {
      id: this.#nextId++,
      position: { x, y: ground + lift, z },
      difficulty: this.#difficulty,
      wave,
      events,
      random,
    })
    if (this.#options.spawnTime) {
      enemy.spawnDuration = this.#options.spawnTime(kind)
      enemy.spawnT = enemy.spawnDuration
    }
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
    this.#time += dt
    const players = this.#players()
    for (const player of players) this.#track(player, dt)
    this.#removeDead()
    if (players.length) {
      for (const enemy of this.#enemies) {
        this.#updateEnemy(enemy, players, dt)
      }
      this.#updateOrbs(players, dt)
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
    this.orbs.length = 0
    this.kills = 0
    this.#time = 0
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
    if (enemy instanceof MegaBoss) {
      enemy.guardT = Math.max(0, enemy.guardT - dt)
      // Too big to be pushed around.
      enemy.knock = null
    }
    if (enemy instanceof KingZombie || enemy instanceof TigerZombie) {
      enemy.knock = null
    }
    if (enemy.spawnT > 0) {
      enemy.spawnT -= dt
      if (enemy.spawnT > 0) return
    }
    const burn = enemy.statusEffects.get('burn') as BurnState | null
    if (burn?.due) {
      enemy.isAttacked(burn.due, burn.source as DamageSource)
      burn.due = 0
      if (!enemy.alive) return
    }
    const { world, random } = this.#options
    const { position } = enemy
    const x = position.x - player.position.x
    const z = position.z - player.position.z
    const distance = Math.hypot(x, z) || 1
    const away = { x: x / distance, z: z / distance }

    // Face the target (models look towards -Z).
    let turn = Math.atan2(x, z) - enemy.yaw
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    // A boss at rest keeps the pose it was placed in.
    if (enemy instanceof Zombie && enemy.dormant) turn = 0
    enemy.yaw += clamp(
      turn,
      -ENEMY_TUNING.turnRate * dt,
      ENEMY_TUNING.turnRate * dt,
    )

    const move = { x: 0, z: 0 }
    if (enemy.knock) {
      move.x += enemy.knock.x
      move.z += enemy.knock.z
      enemy.knock.t -= dt
      enemy.knock.x *= 0.86
      enemy.knock.z *= 0.86
      if (enemy.knock.t <= 0) enemy.knock = null
    }

    // A dead player is not a target, and a blinded monster sees none.
    const unable = ['blind', 'dance'].some((id) => enemy.statusEffects.has(id))
    if (player.alive && !unable) {
      const aim = this.#aim(enemy, player)
      const context: BehaviourContext = {
        enemy,
        others: this.#enemies,
        away,
        distance,
        aim,
        visible: aim.visible,
        move,
        dt,
        time: this.#time,
        ground: world.heightAt(position.x, position.z),
        difficultySpeed: this.#difficulty.speed,
        random,
        meleeHit: (push) => {
          if (slips(enemy, random)) return
          enemy.touchCd = ENEMY_TUNING.touchCooldown
          this.#hurt(player, damageOf(enemy), enemy, DAMAGE_TYPES.MELEE)
          // Legacy quirk: the push moves the player towards the attacker.
          player.position.x += away.x * push
          player.position.z += away.z * push
        },
        strike: (share, push, launch) => {
          if (slips(enemy, random)) return
          enemy.touchCd = ENEMY_TUNING.touchCooldown
          const damage = damageOf(enemy) * share
          if (this.#hurt(player, damage, enemy, DAMAGE_TYPES.MELEE)) {
            player.shove(-away.x * push, -away.z * push, launch)
          }
        },
        fireOrb: () => {
          if (!slips(enemy, random)) this.#fireOrb(enemy, aim)
        },
        summon: (kind, count) => this.#summon(enemy, kind, count),
      }
      enemy.state = 'moving'
      for (const id of enemy.behaviours) {
        this.#behaviours.require(id).update(context)
      }
      this.#touch(context, player)
    }

    this.#move(enemy, move, dt, players)
  }

  /** Line of sight from the enemy eyes to the player. */
  #aim(enemy: Enemy, player: Player) {
    const { position, height, definition } = enemy
    const x = player.position.x - position.x
    const y =
      player.position.y +
      ENEMY_TUNING.aimHeight -
      (position.y + height * ENEMY_TUNING.eyeRatio)
    const z = player.position.z - position.z
    const length = Math.hypot(x, y, z) || 1
    const reach = definition.ranged
      ? (definition.range ?? 0) + 2
      : ENEMY_TUNING.sightDistance
    const aim = { x: x / length, y: y / length, z: z / length }
    const blocked = this.#options.world.rayWorld(
      position.x,
      position.y + height * ENEMY_TUNING.eyeRatio,
      position.z,
      aim.x,
      aim.y,
      aim.z,
      Math.min(length, reach),
    )
    return { ...aim, visible: !blocked }
  }

  /** Note whether a player is on the move, from where it was last. */
  #track({ position }: Player, dt: number) {
    const last = this.#lastSeen.get(position)
    const speed = last
      ? Math.hypot(position.x - last.x, position.z - last.z) / dt
      : 0
    if (speed > 1) this.#moving.add(position)
    else this.#moving.delete(position)
    this.#lastSeen.set(position, { x: position.x, z: position.z })
  }

  /**
   * The player walked into a melee body: it hurts at once, without waiting for
   * a swing the player would have run past.
   */
  #touch({ enemy, distance, dt, strike }: BehaviourContext, player: Player) {
    enemy.touchCd -= dt
    const melee = enemy.behaviours.some(
      (id) => id === 'zombie-attack' || id === 'melee-attack',
    )
    if (!melee || enemy.touchCd > 0 || !this.#moving.has(player.position))
      return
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
    move: { x: number; z: number },
    dt: number,
    players: readonly Player[],
  ) {
    const { world, random } = this.#options
    const { position, definition } = enemy
    const fromX = position.x
    const fromZ = position.z
    position.x += move.x * dt
    position.z += move.z * dt
    this.#keepOff(enemy, players)
    const { support } = world.collideCircle(
      position,
      // Capped so that the biggest still fit between the buildings.
      Math.min(enemy.radius * 0.82, MAX_COLLISION_RADIUS),
      definition.flying ? position.y - 0.6 : position.y,
      definition.flying ? 1.2 : enemy.height,
      true,
    )

    const wanted = Math.hypot(move.x, move.z) * dt
    const got = Math.hypot(position.x - fromX, position.z - fromZ)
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
    if (!definition.flying) {
      position.y = support ?? world.heightAt(position.x, position.z)
    }
  }

  /** Ring of monsters around a boss, within its own and the live caps. */
  #summon(boss: Enemy, kind: string, count: number) {
    const own = this.#enemies.filter(
      (enemy) => enemy.alive && enemy.summonedBy === boss.id,
    ).length
    const room = Math.min(
      count,
      MEGA_BOSS_TUNING.maxMinions - own,
      WAVES.liveCap - this.#enemies.length,
    )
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
      world.collideCircle(
        spot,
        this.registry.get(kind).radius,
        spot.y,
        1.8,
        true,
      )
      this.spawn(kind, spot, this.#wave).summonedBy = boss.id
    }
  }

  #fireOrb(enemy: Enemy, aim: Vector3Like) {
    const speed = enemy.definition.projSpd ?? 0
    const orb: EnemyOrb = {
      x: enemy.position.x,
      y: enemy.position.y + enemy.height * ENEMY_TUNING.eyeRatio,
      z: enemy.position.z,
      vx: aim.x * speed,
      vy: aim.y * speed + ENEMY_TUNING.orbSpeedLift,
      vz: aim.z * speed,
      damage: damageOf(enemy) * ENEMY_TUNING.orbDamageFactor,
      life: ENEMY_TUNING.orbLife,
      owner: enemy,
    }
    this.orbs.push(orb)
    this.#options.events.emit(ENEMY_EVENTS.ORB_FIRED, { orb })
  }

  #updateOrbs(players: readonly Player[], dt: number) {
    const { world, events } = this.#options
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i]
      const fromX = orb.x
      const fromY = orb.y
      const fromZ = orb.z
      orb.life -= dt
      orb.x += orb.vx * dt
      orb.y += orb.vy * dt
      orb.z += orb.vz * dt
      orb.vy -= ENEMY_TUNING.orbGravity * dt

      let gone =
        orb.life <= 0 ||
        Math.abs(orb.x) > world.halfExtent ||
        Math.abs(orb.z) > world.halfExtent
      const player =
        !gone &&
        players.find((player) => {
          const x = orb.x - player.position.x
          const y = orb.y - (player.position.y + 1)
          const z = orb.z - player.position.z
          return (
            player.alive &&
            x * x + z * z < ENEMY_TUNING.orbHitDistanceSq &&
            Math.abs(y) < ENEMY_TUNING.orbHitHeight
          )
        })
      if (player) {
        this.#hurt(player, orb.damage, orb.owner, DAMAGE_TYPES.PROJECTILE)
        gone = true
      }
      if (!gone) {
        const sx = orb.x - fromX
        const sy = orb.y - fromY
        const sz = orb.z - fromZ
        const step = Math.hypot(sx, sy, sz)
        gone =
          step > 0 &&
          world.rayWorld(
            fromX,
            fromY,
            fromZ,
            sx / step,
            sy / step,
            sz / step,
            step + 0.18,
          ) !== null
      }
      if (gone) {
        this.orbs.splice(i, 1)
        events.emit(ENEMY_EVENTS.ORB_IMPACTED, { orb })
      }
    }
  }

  /** Legacy `hurtPlayer`: hardened mod, then a short invulnerability. */
  #hurt(player: Player, amount: number, enemy: Enemy, damageType: string) {
    const damage = player.mods.includes('hardened')
      ? amount * ENEMY_TUNING.hardenedDamageFactor
      : amount
    const applied = applyDamage(
      player,
      damage,
      createDamageSource({ attacker: enemy, damageType }),
    )
    if (applied === 0) return false
    player.invuln = ENEMY_TUNING.playerInvulnerability
    player.hurtT = ENEMY_TUNING.playerHurtTime
    this.#options.events.emit(ENEMY_EVENTS.PLAYER_HURT, { enemy, damage })
    return true
  }

  #onKilled(actor: unknown) {
    if (!(actor instanceof Enemy) || !this.#enemies.includes(actor)) return
    this.kills += 1
    const player = this.#options.getPlayer()
    if (player?.mods.includes('vampire')) player.heal(ENEMY_TUNING.vampireHeal)
    this.#options.events.emit(ENEMY_EVENTS.KILLED, {
      enemy: actor,
      score: actor.definition.score,
      corpseTime: ENEMY_TUNING.corpseTime,
    })
  }
}
