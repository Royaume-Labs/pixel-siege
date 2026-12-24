import { WAVES } from '../../data/waves.ts'
import { MOD_TIMERS } from '../../data/loot.ts'
import { MODS, type ModDefinition } from '../../data/mods.ts'
import { MOD_EFFECTS, magazineSize } from '../../weapons/weapon-modifiers.ts'
import { ENEMY_EVENTS, type EnemySystem } from '../enemies/enemy-system.ts'
import type { DifficultyDefinition } from '../../data/difficulties.ts'
import type { EventBus } from '../../core/event-bus.ts'
import type { Player } from '../../entities/player/player.ts'
import type { World } from '../../world/world.ts'
import type { Draw } from './loot-rolls.ts'

export const PROGRESSION_EVENTS = Object.freeze({
  WAVE_STARTED: 'wave-started',
  WAVE_CLEARED: 'wave-cleared',
  RUN_COMPLETED: 'run-completed',
  MOD_APPLIED: 'mod-applied',
  SCORE_CHANGED: 'score-changed',
})

export type WavePhase = 'idle' | 'fighting' | 'choosing' | 'completed'

export type ProgressionWorld = Pick<
  World,
  'rayWorld' | 'heightAt' | 'spawnManager'
>

export interface ProgressionSystemOptions {
  events: EventBus
  world: ProgressionWorld
  enemies: EnemySystem
  getPlayer: () => Player | null
  difficulty: DifficultyDefinition
  /** Gameplay RNG draw in `[0, 1)`. */
  random: Draw
}

/** Kinds of one wave, in spawn order (legacy `startWave`). */
export function waveQueue(wave: number, countFactor: number, random: Draw) {
  const total = Math.min(
    WAVES.maxCount,
    Math.max(
      WAVES.minCount,
      Math.round((WAVES.countBase + wave * WAVES.countPerWave) * countFactor),
    ),
  )
  const queue: string[] = []
  for (let i = 0; i < total; i++) {
    const roll = random()
    const band = WAVES.bands.find((band) => {
      if (wave < band.fromWave || roll < band.min) return false
      const width = band.widthPerWave
        ? Math.min(
            band.maxWidth!,
            band.widthPerWave * (wave - band.fromWave + 1),
          )
        : band.width
      return roll < band.min + width
    })
    queue.push(band?.kind ?? WAVES.fallbackKind)
  }
  for (const extra of WAVES.extras) {
    if (wave >= extra.fromWave) queue.push(extra.kind)
  }
  return queue
}

/** Waves, score, mods and shield timers of a run. */
export class ProgressionSystem {
  wave = 0
  score = 0
  phase: WavePhase = 'idle'
  /** Mods on offer while `phase` is `choosing`. */
  offer: readonly ModDefinition[] = []
  #queue: string[] = []
  #timer = 0
  #options: ProgressionSystemOptions
  #unsubscribe: () => void

  constructor(options: ProgressionSystemOptions) {
    this.#options = options
    this.#unsubscribe = options.events.on(
      ENEMY_EVENTS.KILLED,
      ({ score }: { score: number }) => this.addScore(score),
    )
  }

  /** Enemies of the wave still to spawn. */
  get pending() {
    return this.#queue.length
  }

  /** Start the first wave. */
  start() {
    if (this.phase === 'idle') this.#startWave(1)
  }

  addScore(points: number) {
    this.score += Math.round(points * this.#options.difficulty.scoreMul)
    this.#options.events.emit(PROGRESSION_EVENTS.SCORE_CHANGED, {
      score: this.score,
    })
  }

  update(dt: number) {
    const player = this.#options.getPlayer()
    if (!player) return
    this.#tickShield(player, dt)
    if (this.phase !== 'fighting' || !player.alive) return
    if (this.#queue.length > 0) this.#spawnNext(player, dt)
    else if (!this.#options.enemies.enemies.some((enemy) => enemy.alive)) {
      this.#clearWave()
    }
  }

  /** Take one of the offered mods and start the next wave. */
  chooseMod(id: string) {
    const player = this.#options.getPlayer()
    if (!player || !this.offer.some((mod) => mod.id === id)) {
      throw new RangeError(`Mod "${id}" is not on offer`)
    }
    this.applyMod(id)
    this.offer = []
    this.#startWave(this.wave + 1)
  }

  applyMod(id: string) {
    const player = this.#options.getPlayer()
    if (!player || player.mods.includes(id)) return
    if (!MODS.some((mod) => mod.id === id)) {
      throw new RangeError(`Unknown mod: "${id}"`)
    }
    player.mods.push(id)
    if (id === 'bigmag') this.#growMagazines(player)
    if (id === 'dashplus') {
      player.movement.dashCooldown = MOD_TIMERS.dashCooldown
    }
    this.#options.events.emit(PROGRESSION_EVENTS.MOD_APPLIED, { id })
  }

  dispose() {
    this.#queue.length = 0
    this.#unsubscribe()
  }

  #growMagazines(player: Player) {
    for (const weapon of player.weaponry.weapons) {
      if (!weapon) continue
      if (weapon.magSize !== Infinity) {
        weapon.magSize = magazineSize(
          weapon.definition.stats.mag!,
          weapon.rarity,
          player.mods,
        )
        weapon.mag = weapon.magSize
      }
      if (weapon.ammo !== Infinity) {
        weapon.ammo = Math.round(weapon.ammo * MOD_EFFECTS.BIG_MAG_MULTIPLIER)
      }
    }
  }

  #tickShield(player: Player, dt: number) {
    if (player.shieldT > 0) {
      player.shieldT -= dt
      if (player.shieldT > 0) return
      const cooldown = Math.max(
        MOD_TIMERS.shieldCooldownMin,
        MOD_TIMERS.shieldCooldownBase -
          MOD_TIMERS.shieldCooldownPerWave * this.wave,
      )
      player.shieldCd = player.mods.includes('shieldplus')
        ? cooldown * MOD_TIMERS.shieldCooldownFactor
        : cooldown
    } else if (player.shieldCd > 0) {
      player.shieldCd = Math.max(0, player.shieldCd - dt)
    }
  }

  #startWave(wave: number) {
    const { difficulty, random, events } = this.#options
    this.wave = wave
    this.phase = 'fighting'
    this.#queue = waveQueue(wave, difficulty.count, random)
    this.#timer = WAVES.firstSpawnDelay
    events.emit(PROGRESSION_EVENTS.WAVE_STARTED, {
      wave,
      total: WAVES.total,
      enemies: this.#queue.length,
    })
  }

  #spawnNext(player: Player, dt: number) {
    this.#timer -= dt
    if (this.#timer > 0) return
    const spot = this.#spawnSpot(player)
    if (!spot) return
    const { enemies, difficulty, random } = this.#options
    const kind = this.#queue.shift()!
    enemies.spawn(kind, spot, this.wave)
    const { min, max } = WAVES.spawnInterval
    this.#timer =
      (enemies.registry.get(kind).heavy
        ? WAVES.heavySpawnInterval
        : min + random() * (max - min)) /
      Math.max(WAVES.minSpeedDivisor, difficulty.speed)
  }

  /** A free spot around the player, preferably one in sight. */
  #spawnSpot(player: Player) {
    const { world, random } = this.#options
    const { min, max } = WAVES.spawnDistance
    let spot: { x: number; z: number } | null = null
    for (let attempt = 0; attempt < WAVES.sightAttempts; attempt++) {
      const candidate = world.spawnManager.randomFreeSpot(
        random,
        player.position,
        min,
        max,
      )
      if (!candidate) continue
      spot = candidate
      const fromY = world.heightAt(candidate.x, candidate.z) + 1.2
      const x = player.position.x - candidate.x
      const y = player.position.y + 1.3 - fromY
      const z = player.position.z - candidate.z
      const length = Math.hypot(x, y, z) || 1
      const blocked = world.rayWorld(
        candidate.x,
        fromY,
        candidate.z,
        x / length,
        y / length,
        z / length,
        length,
      )
      if (!blocked) break
    }
    return spot
  }

  #clearWave() {
    const { events, random } = this.#options
    const wave = this.wave
    if (wave >= WAVES.total) {
      this.phase = 'completed'
      events.emit(PROGRESSION_EVENTS.RUN_COMPLETED, {
        score: this.score,
        kills: this.#options.enemies.kills,
      })
      return
    }
    const owned = this.#options.getPlayer()?.mods ?? []
    const pool = MODS.filter((mod) => !owned.includes(mod.id))
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    this.offer = pool.slice(0, WAVES.modChoices)
    this.phase = 'choosing'
    events.emit(PROGRESSION_EVENTS.WAVE_CLEARED, { wave, offer: this.offer })
  }
}
