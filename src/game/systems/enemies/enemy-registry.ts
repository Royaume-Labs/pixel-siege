import { ZOMBIES, type ZombieKind } from '../../data/zombies/index.ts'
import { ENEMY_TUNING } from '../../data/enemy-tuning.ts'
import type { DifficultyDefinition } from '../../data/difficulties.ts'
import { Enemy } from '../../entities/enemy/enemy.ts'
import { ZOMBIE_CLASSES } from '../../entities/enemy/zombies/index.ts'
import type { EnemyDefinition } from '../../data/enemy-definition.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import type { Vector3Like } from '../../entities/entity.ts'

export interface EnemyArchetype extends EnemyDefinition {
  id: string
  /** Behaviour ids, in execution order. */
  behaviours: readonly string[]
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

/** Open set of enemy archetypes: a new one is data, never a new branch. */
export class EnemyRegistry {
  #definitions = new Map<string, Readonly<EnemyArchetype>>()

  register(definition: EnemyArchetype) {
    const { id } = definition
    if (!id) throw new TypeError('Enemy definition requires an id')
    if (this.#definitions.has(id)) {
      throw new RangeError(`Enemy "${id}" is already registered`)
    }
    for (const field of POSITIVE_FIELDS) {
      const value = definition[field]
      if (!(Number.isFinite(value) && value > 0)) {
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
    const Kind = ZOMBIE_CLASSES[id as ZombieKind] ?? Enemy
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
        (1 + Math.min(step, ENEMY_TUNING.maxHpSteps) * ENEMY_TUNING.hpPerWave),
      speed:
        definition.speed *
        difficulty.speed *
        (1 +
          Math.min(step, ENEMY_TUNING.maxSpeedSteps) *
            ENEMY_TUNING.speedPerWave),
      damage: definition.dmg * difficulty.dmg,
      attackCd: between(0.2, 0.9),
      yaw: random() * Math.PI * 2,
      avoidDir: random() < 0.5 ? 1 : -1,
    })
  }
}

/** Registry holding every zombie. */
export function createEnemyRegistry() {
  const registry = new EnemyRegistry()
  for (const [id, definition] of Object.entries(ZOMBIES)) {
    registry.register({
      ...definition,
      id,
      behaviours: ['chase', 'zombie-attack', 'separation', 'avoid-obstacles'],
    })
  }
  return registry
}
