import { ENEMY_TUNING } from '../../data/enemy-tuning.ts'
import type { Enemy } from '../../entities/enemy/enemy.ts'
import {
  KingZombie,
  TigerZombie,
  Zombie,
} from '../../entities/enemy/zombies/index.ts'
import { BOSS } from '../../data/boss.ts'

/** What one enemy perceives during one frame. */
export interface BehaviourContext {
  enemy: Enemy
  others: readonly Enemy[]
  /** Horizontal unit vector from the target to the enemy. */
  away: { x: number; z: number }
  /** Horizontal distance to the target. */
  distance: number
  /** Whether nothing stands between the eyes of the enemy and the target. */
  visible: boolean
  /** Velocity of the frame, accumulated by the behaviours. */
  move: { x: number; z: number }
  dt: number
  random: () => number
  /** A blow that throws the target back, and up by `launch`. */
  strike(damage: number, push: number, launch: number): void
  /** Call `count` monsters of `kind` around the enemy. */
  summon(kind: string, count: number): void
}

export interface EnemyBehaviour {
  id: string
  update(context: BehaviourContext): void
}

/** Walk straight at the target until in melee reach. */
const chase: EnemyBehaviour = {
  id: 'chase',
  update({ enemy, away, distance, move }) {
    if (enemy instanceof Zombie && enemy.rooted) {
      // Planted on its feet for the whole swing, unless the blow rushes.
      enemy.state = 'holding'
      const dash = enemy.attack?.dash
      if (!dash || enemy.elapsed < dash[0] || enemy.elapsed > dash[1]) return
      if (distance <= enemy.radius + ENEMY_TUNING.meleeReach) return
      const speed = enemy.speed * DASH_SPEED
      move.x -= away.x * speed
      move.z -= away.z * speed
    } else if (distance > enemy.radius + ENEMY_TUNING.meleeReach) {
      const speed = enemy.speed
      move.x -= away.x * speed
      move.z -= away.z * speed
    } else {
      enemy.state = 'holding'
    }
  },
}

/** How much faster than its walk a body rushes during a blow. */
const DASH_SPEED = 3

/** Picks a blow in reach; it hurts only if the target is still there. */
const zombieAttack: EnemyBehaviour = {
  id: 'zombie-attack',
  update(context) {
    const { enemy, distance, dt, random } = context
    if (!(enemy instanceof Zombie)) return
    const reach = enemy.radius + ENEMY_TUNING.meleeReach
    if (
      (enemy instanceof KingZombie || enemy instanceof TigerZombie) &&
      distance <= BOSS.wakeDistance
    ) {
      enemy.wake()
    }
    const landed = enemy.advanceAttack(dt)
    if (landed?.summons) {
      context.summon(landed.summons.kind, landed.summons.count)
    } else if (
      landed &&
      distance <= reach + landed.reach + ENEMY_TUNING.strikeGrace
    ) {
      context.strike(landed.damage, landed.push, landed.launch)
    }
    enemy.attackCd -= dt
    if (enemy.attack || enemy.attackCd > 0) return
    // Beyond the melee reach, only a long blow with a clear line starts.
    if (distance > reach && !context.visible) return
    const attacks = enemy.attacksAt(distance - reach)
    if (!attacks.length) return
    const attack = enemy.startAttack(random, attacks)
    enemy.attackCd =
      attack.duration +
      (enemy.definition.heavy
        ? ENEMY_TUNING.heavyMeleeCooldown
        : ENEMY_TUNING.meleeCooldown) /
        3
  },
}

const separation: EnemyBehaviour = {
  id: 'separation',
  update({ enemy, others, move }) {
    for (const other of others) {
      if (other === enemy || !other.alive) continue
      const x = enemy.position.x - other.position.x
      const z = enemy.position.z - other.position.z
      const squared = x * x + z * z
      const min = enemy.radius + other.radius + ENEMY_TUNING.separationMargin
      if (squared <= 0.0001 || squared >= min * min) continue
      const distance = Math.sqrt(squared)
      const push = (min - distance) * ENEMY_TUNING.separationForce
      move.x += (x / distance) * push
      move.z += (z / distance) * push
    }
  },
}

/** Slide sideways for a while after being blocked. */
const avoidObstacles: EnemyBehaviour = {
  id: 'avoid-obstacles',
  update({ enemy, away, move, dt }) {
    if (enemy.avoidT <= 0) return
    enemy.avoidT -= dt
    const speed = enemy.speed
    move.x = move.x * 0.35 - away.z * enemy.avoidDir * speed
    move.z = move.z * 0.35 + away.x * enemy.avoidDir * speed
  },
}

/** Open set of behaviour modules, referenced by id from the profiles. */
export class EnemyBehaviourRegistry {
  #behaviours = new Map<string, EnemyBehaviour>()

  register(behaviour: EnemyBehaviour) {
    if (!behaviour.id || typeof behaviour.update !== 'function') {
      throw new TypeError('Enemy behaviour requires an id and update()')
    }
    if (this.#behaviours.has(behaviour.id)) {
      throw new RangeError(`Behaviour "${behaviour.id}" is already registered`)
    }
    this.#behaviours.set(behaviour.id, behaviour)
    return this
  }

  require(id: string) {
    const behaviour = this.#behaviours.get(id)
    if (!behaviour) throw new RangeError(`Unknown enemy behaviour: "${id}"`)
    return behaviour
  }
}

export function createEnemyBehaviourRegistry() {
  const registry = new EnemyBehaviourRegistry()
  for (const behaviour of [
    chase,
    zombieAttack,
    separation,
    avoidObstacles,
  ]) {
    registry.register(behaviour)
  }
  return registry
}
