import { ENEMY_TUNING } from '../../data/enemy-behaviour-profiles.ts'
import type { Enemy } from '../../entities/enemy/enemy.ts'
import {
  KingZombie,
  TigerZombie,
  Zombie,
} from '../../entities/enemy/zombies/index.ts'
import { BOSS } from '../../data/boss.ts'
import { MegaBoss } from '../../entities/enemy/mega-boss.ts'
import {
  MEGA_BOSS_TUNING,
  type MegaBossDefinition,
} from '../../data/mega-bosses.ts'

/** What one enemy perceives during one frame. */
export interface BehaviourContext {
  enemy: Enemy
  others: readonly Enemy[]
  /** Horizontal unit vector from the target to the enemy. */
  away: { x: number; z: number }
  /** Horizontal distance to the target. */
  distance: number
  /** Unit vector from the enemy eyes to the target. */
  aim: { x: number; y: number; z: number }
  visible: boolean
  /** Velocity of the frame, accumulated by the behaviours. */
  move: { x: number; z: number }
  dt: number
  time: number
  /** Ground height under the enemy. */
  ground: number
  difficultySpeed: number
  random: () => number
  meleeHit(push: number): void
  /** A blow that throws the target back, and up by `launch`. */
  strike(damage: number, push: number, launch: number): void
  fireOrb(): void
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
      const speed = enemy.speed * DASH_SPEED * enemy.movementScale
      move.x -= away.x * speed
      move.z -= away.z * speed
    } else if (distance > enemy.radius + ENEMY_TUNING.meleeReach) {
      const speed = enemy.speed * enemy.movementScale
      move.x -= away.x * speed
      move.z -= away.z * speed
    } else {
      enemy.state = 'holding'
    }
  },
}

/** How much faster than its walk a body rushes during a blow. */
const DASH_SPEED = 3

const meleeAttack: EnemyBehaviour = {
  id: 'melee-attack',
  update(context) {
    const { enemy, distance, dt } = context
    enemy.attackCd -= dt
    if (distance > enemy.radius + ENEMY_TUNING.meleeReach) return
    if (enemy.attackCd > 0) return
    const heavy = enemy.definition.heavy
    enemy.attackCd = heavy
      ? ENEMY_TUNING.heavyMeleeCooldown
      : ENEMY_TUNING.meleeCooldown
    context.meleeHit(
      heavy ? ENEMY_TUNING.heavyMeleePush : ENEMY_TUNING.meleePush,
    )
  },
}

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

/** Close in when far or blind, back off when close, strafe in between. */
const keepRange: EnemyBehaviour = {
  id: 'keep-range',
  update({ enemy, away, distance, visible, move, dt, random }) {
    enemy.strafeT -= dt
    if (enemy.strafeT <= 0) {
      enemy.strafeT = 0.9 + random() * 1.5
      enemy.strafe *= -1
    }
    const range = enemy.definition.range ?? 0
    const speed = enemy.speed * enemy.movementScale
    if (!visible || distance > range * ENEMY_TUNING.advanceBeyond) {
      move.x -= away.x * speed
      move.z -= away.z * speed
    } else if (distance < range * ENEMY_TUNING.retreatWithin) {
      move.x += away.x * speed * ENEMY_TUNING.retreatSpeed
      move.z += away.z * speed * ENEMY_TUNING.retreatSpeed
    } else {
      move.x -= away.z * speed * ENEMY_TUNING.strafeSpeed * enemy.strafe
      move.z += away.x * speed * ENEMY_TUNING.strafeSpeed * enemy.strafe
      enemy.state = 'holding'
    }
  },
}

const rangedAttack: EnemyBehaviour = {
  id: 'ranged-attack',
  update(context) {
    const { enemy, distance, visible, dt, random } = context
    const { range = 0, fireCd = 0 } = enemy.definition
    enemy.fireCd -= dt
    if (enemy.fireCd <= 0 && visible && distance < range) {
      enemy.fireCd =
        (fireCd * (0.8 + random() * 0.45)) /
        Math.max(0.7, context.difficultySpeed)
      context.fireOrb()
    } else if (!visible) {
      enemy.fireCd = Math.min(enemy.fireCd, ENEMY_TUNING.blindFireCooldown)
    }
  },
}

const hover: EnemyBehaviour = {
  id: 'hover',
  update({ enemy, dt, time, ground }) {
    const height =
      ground +
      ENEMY_TUNING.hoverHeight +
      Math.sin(time * 2 + enemy.phase) * ENEMY_TUNING.hoverSwing
    const step = ENEMY_TUNING.hoverRate * dt
    enemy.position.y += Math.max(
      -step,
      Math.min(step, height - enemy.position.y),
    )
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

/** Slide sideways for a while after being blocked (legacy wall detour). */
const avoidObstacles: EnemyBehaviour = {
  id: 'avoid-obstacles',
  update({ enemy, away, move, dt }) {
    if (enemy.avoidT <= 0) return
    enemy.avoidT -= dt
    const speed = enemy.speed * enemy.movementScale
    move.x = move.x * 0.35 - away.z * enemy.avoidDir * speed
    move.z = move.z * 0.35 + away.x * enemy.avoidDir * speed
  },
}

/** A mega boss calls for help, more often and in numbers as it weakens. */
const summon: EnemyBehaviour = {
  id: 'summon',
  update(context) {
    const { enemy, dt } = context
    if (!(enemy instanceof MegaBoss)) return
    enemy.summonT -= dt
    if (enemy.summonT > 0) return
    const { summonCooldown, summonCount } = MEGA_BOSS_TUNING.stages[enemy.stage]
    enemy.summonT = summonCooldown
    context.summon(
      (enemy.definition as MegaBossDefinition).boss.minion,
      summonCount,
    )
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
    meleeAttack,
    zombieAttack,
    keepRange,
    rangedAttack,
    hover,
    separation,
    avoidObstacles,
    summon,
  ]) {
    registry.register(behaviour)
  }
  return registry
}
