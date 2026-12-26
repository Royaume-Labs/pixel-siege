import { ENEMIES, type EnemyDefinition } from '../../data/enemies.ts'
import {
  ENEMY_BEHAVIOUR_PROFILES,
  ENEMY_TUNING,
} from '../../data/enemy-behaviour-profiles.ts'
import type { DifficultyDefinition } from '../../data/difficulties.ts'
import { Enemy } from '../../entities/enemy/enemy.ts'
import { MegaBoss } from '../../entities/enemy/mega-boss.ts'
import {
  MEGA_BOSSES,
  MEGA_BOSS_MINIONS,
  MEGA_BOSS_TUNING,
  type MegaBossDefinition,
} from '../../data/mega-bosses.ts'
import { MONSTERS } from '../../data/monsters.ts'
import { ZOMBIES, type ZombieKind } from '../../data/zombies/index.ts'
import { ZOMBIE_CLASSES } from '../../entities/enemy/zombies/index.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import type { Vector3Like } from '../../entities/entity.ts'

export interface EnemyArchetype extends EnemyDefinition {
  id: string
  /** Behaviour ids, in execution order. */
  behaviours: readonly string[]
  boss?: MegaBossDefinition['boss']
}

export interface EnemySpawn {
  id: number
  position: Vector3Like
  difficulty: Pick<DifficultyDefinition, 'hp' | 'dmg' | 'speed'>
  wave: number
  events: EventEmitter
  /** Gameplay RNG draw in `[0, 1)`. */
  random: () => number
}

const POSITIVE_FIELDS = ['hp', 'speed', 'dmg', 'radius', 'height'] as const
const RANGED_FIELDS = ['range', 'fireCd', 'projSpd'] as const

/** Open set of enemy archetypes: a new one is data, never a new branch. */
export class EnemyRegistry {
  #definitions = new Map<string, Readonly<EnemyArchetype>>()

  register(definition: EnemyArchetype) {
    const { id } = definition
    if (!id) throw new TypeError('Enemy definition requires an id')
    if (this.#definitions.has(id)) {
      throw new RangeError(`Enemy "${id}" is already registered`)
    }
    const fields = definition.ranged
      ? [...POSITIVE_FIELDS, ...RANGED_FIELDS]
      : POSITIVE_FIELDS
    for (const field of fields) {
      const value = definition[field]
      if (!(Number.isFinite(value) && value! > 0)) {
        throw new RangeError(`Enemy "${id}": ${field} must be positive`)
      }
    }
    if (definition.behaviours.length === 0) {
      throw new RangeError(`Enemy "${id}" requires at least one behaviour`)
    }
    this.#definitions.set(id, Object.freeze({ ...definition }))
    return this
  }

  get(id: string): Readonly<EnemyArchetype> {
    const definition = this.#definitions.get(id)
    if (!definition) throw new RangeError(`Unknown enemy: "${id}"`)
    return definition
  }

  ids() {
    return [...this.#definitions.keys()]
  }

  /** New runtime enemy with its stats scaled by difficulty and wave. */
  create(id: string, spawn: EnemySpawn) {
    const definition = this.get(id)
    const { difficulty, wave, random } = spawn
    const between = (min: number, max: number) => min + random() * (max - min)
    const step = wave - 1
    // Bosses come back stronger once their list starts over.
    const cycle = definition.boss
      ? Math.floor(
          Math.max(0, wave / MEGA_BOSS_TUNING.every - 1) /
            Object.keys(MEGA_BOSSES).length,
        )
      : 0
    const Kind = definition.boss
      ? MegaBoss
      : (ZOMBIE_CLASSES[id as ZombieKind] ?? Enemy)
    return new Kind({
      id: spawn.id,
      kind: id,
      definition,
      behaviours: definition.behaviours,
      events: spawn.events,
      position: spawn.position,
      maxHp:
        definition.hp *
        difficulty.hp *
        (1 + cycle * MEGA_BOSS_TUNING.hpPerCycle) *
        (1 + Math.min(step, ENEMY_TUNING.maxHpSteps) * ENEMY_TUNING.hpPerWave),
      speed:
        definition.speed *
        difficulty.speed *
        (1 +
          Math.min(step, ENEMY_TUNING.maxSpeedSteps) *
            ENEMY_TUNING.speedPerWave),
      damage: definition.dmg * difficulty.dmg,
      attackCd: between(0.2, 0.9),
      fireCd: between(0.8, definition.fireCd ?? 2),
      phase: random() * 6,
      yaw: random() * Math.PI * 2,
      strafe: random() < 0.5 ? 1 : -1,
      strafeT: between(0.8, 2.2),
      avoidDir: random() < 0.5 ? 1 : -1,
    })
  }
}

/** Registry holding every monster and mega boss. */
export function createEnemyRegistry() {
  const registry = new EnemyRegistry()
  for (const [id, definition] of Object.entries(ENEMIES)) {
    registry.register({
      ...definition,
      id,
      behaviours:
        ENEMY_BEHAVIOUR_PROFILES[id as keyof typeof ENEMY_BEHAVIOUR_PROFILES],
    })
  }
  for (const [id, definition] of Object.entries({
    ...MONSTERS,
    ...MEGA_BOSSES,
    ...MEGA_BOSS_MINIONS,
  })) {
    registry.register({ ...definition, id })
  }
  for (const [id, definition] of Object.entries(ZOMBIES)) {
    registry.register({
      ...definition,
      id,
      behaviours: ['chase', 'zombie-attack', 'separation', 'avoid-obstacles'],
    })
  }
  return registry
}
