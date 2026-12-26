import { ZOMBIES } from '../../data/zombies/index.ts'
import { WAVES } from '../../data/waves.ts'
import { ENEMIES, type EnemyDefinition } from '../../data/enemies.ts'
import { MONSTERS } from '../../data/monsters.ts'
import { MEGA_BOSS_TUNING } from '../../data/mega-bosses.ts'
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

export type WavePhase = 'idle' | 'fighting' | 'choosing' | 'break' | 'completed'

export type MirroredRun = Pick<
  ProgressionSystem,
  'wave' | 'score' | 'phase' | 'breakLeft' | 'pending'
>

export type ProgressionWorld = Pick<
  World,
  'rayWorld' | 'heightAt' | 'spawnManager'
>

export interface ProgressionSystemOptions {
  events: EventBus
  world: ProgressionWorld
  enemies: EnemySystem
  getPlayer: () => Player | null
  /** Where waves spawn while this player is down, in a session. */
  getTarget?: () => Player | null
  /** Players the waves are sized for. */
  playerCount?: () => number
  difficulty: DifficultyDefinition
  /** Gameplay RNG draw in `[0, 1)`. */
  random: Draw
}

const playerFactor = (players: number) =>
  1 + (players - 1) * WAVES.countPerExtraPlayer

/** Rolled enemies of a wave; never shrinks as waves go by. */
function waveSize(wave: number, factor: number) {
  const legacy = (at: number) =>
    Math.round((WAVES.countBase + at * WAVES.countPerWave) * factor)
  if (wave <= WAVES.legacyTotal) {
    return Math.min(WAVES.maxCount, Math.max(WAVES.minCount, legacy(wave)))
  }
  const late = Math.round(
    (WAVES.countBase +
      WAVES.legacyTotal * WAVES.countPerWave +
      (wave - WAVES.legacyTotal) * WAVES.lateCountPerWave) *
      factor,
  )
  return Math.min(WAVES.lateMaxCount, Math.max(WAVES.minCount, late))
}

/** Index in `WAVES.tiers` of the tier of a wave. */
export function tierOf(wave: number) {
  return WAVES.tiers.findLastIndex((tier) => wave >= tier.fromWave)
}

/**
 * The kinds of a wave, the featured one first: two from its tier, in turn, and
 * the rest from the tiers before.
 */
export function waveLineup(wave: number) {
  const index = tierOf(wave)
  const { kinds, fromWave } = WAVES.tiers[index]
  const step = wave - fromWave
  const older = WAVES.tiers.slice(0, index).flatMap((tier) => tier.kinds)
  // A tier of one kind takes turns with the ones before it.
  const leads = kinds.length > 1 ? kinds : [...kinds, ...older.toReversed()]
  // A tier of one kind already leads with the older ones: fill from them all.
  const pool = kinds.length > 1 && older.length > 0 ? older : leads
  const lineup = new Set(
    [0, Math.ceil(leads.length / 2)].map(
      (offset) => leads[(step + offset) % leads.length],
    ),
  )
  for (let i = 0; lineup.size < WAVES.lineupSizes[index]; i++) {
    lineup.add(pool[(wave * 3 + i) % pool.length])
  }
  return [...lineup]
}

/** Kind of the mega boss of a wave, `null` on a normal wave. */
export function megaBossOf(wave: number) {
  const kinds = WAVES.bosses
  if (!kinds.length || wave % MEGA_BOSS_TUNING.every !== 0) return null
  return kinds[(wave / MEGA_BOSS_TUNING.every - 1) % kinds.length]
}

const isHeavy = (kind: string) =>
  (
    ({ ...ENEMIES, ...MONSTERS, ...ZOMBIES }) as Record<string, EnemyDefinition>
  )[kind].heavy

/** Kinds of one wave, in spawn order. A mega boss leads its wave. */
export function waveQueue(
  wave: number,
  countFactor: number,
  random: Draw,
  players = 1,
) {
  const boss = megaBossOf(wave)
  const size = waveSize(wave, countFactor * playerFactor(players))
  const total = boss ? Math.round(size * MEGA_BOSS_TUNING.escortShare) : size
  const lineup = waveLineup(wave)
  const light = lineup.find((kind) => !isHeavy(kind)) ?? 'zombie-standard'
  const { heavyShare } = WAVES.tiers[tierOf(wave)]
  let heavies = Math.max(1, Math.floor(total * heavyShare))
  const { featured, second } = WAVES.lineupShares
  const queue: string[] = []
  for (let i = 0; i < total; i++) {
    // The first ones show the whole lineup; the others are rolled.
    let kind = lineup[i]
    if (!kind) {
      const roll = random()
      const rest = (roll - featured - second) / (1 - featured - second)
      if (roll < featured) kind = lineup[0]
      else if (roll < featured + second) kind = lineup[1]
      else
        kind = lineup[2 + Math.floor(rest * (lineup.length - 2))] ?? lineup[0]
    }
    if (isHeavy(kind) && heavies-- <= 0) kind = light
    queue.push(kind)
  }
  if (boss) queue.unshift(boss)
  return queue
}

/** Waves, score, mods and shield timers of a run. */
export class ProgressionSystem {
  wave = 0
  score = 0
  phase: WavePhase = 'idle'
  /** Seconds left before the next wave while `phase` is `break`. */
  breakLeft = 0
  /** Mods on offer while `phase` is `choosing`. */
  offer: readonly ModDefinition[] = []
  #queue: string[] = []
  #mirroredPending: number | null = null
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
    return this.#mirroredPending ?? this.#queue.length
  }

  /** Follow the waves of the host, which alone runs them. */
  mirror({ wave, score, phase, breakLeft, pending }: MirroredRun) {
    const { events, random } = this.#options
    const started = wave !== this.wave
    const cleared = this.phase === 'fighting' && phase !== 'fighting'
    this.wave = wave
    this.score = score
    this.phase = phase
    this.breakLeft = breakLeft
    this.#mirroredPending = pending
    if (started) {
      this.offer = []
      events.emit(PROGRESSION_EVENTS.WAVE_STARTED, {
        wave,
        total: WAVES.total,
        enemies: pending,
      })
    } else if (cleared && phase !== 'completed') {
      // Each player is offered their own mods.
      this.offer = this.#rollOffer(random)
      if (this.offer.length) {
        events.emit(PROGRESSION_EVENTS.WAVE_CLEARED, {
          wave,
          offer: this.offer,
        })
      }
    }
  }

  /** Start the waves, from the first one unless told otherwise. */
  start(wave = 1) {
    if (this.phase === 'idle') this.#startWave(wave)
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
    this.tickShield(player, dt)
    const target = player.alive ? player : this.#options.getTarget?.()
    if (!target?.alive) return
    if (this.phase === 'break') {
      this.breakLeft -= dt
      if (this.breakLeft <= 0) this.#startWave(this.wave + 1)
      return
    }
    if (this.phase !== 'fighting') return
    if (this.#queue.length > 0) this.#spawnNext(target, dt)
    else if (!this.#options.enemies.enemies.some((enemy) => enemy.alive)) {
      this.#clearWave()
    }
  }

  /** Take one of the offered mods; the break starts. */
  chooseMod(id: string) {
    const player = this.#options.getPlayer()
    if (!player || !this.offer.some((mod) => mod.id === id)) {
      throw new RangeError(`Mod "${id}" is not on offer`)
    }
    this.applyMod(id)
    this.offer = []
    this.#startBreak()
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

  tickShield(player: Player, dt: number) {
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

  #rollOffer(random: Draw) {
    const owned = this.#options.getPlayer()?.mods ?? []
    const pool = MODS.filter((mod) => !owned.includes(mod.id))
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    return pool.slice(0, WAVES.modChoices)
  }

  #startBreak() {
    this.phase = 'break'
    this.breakLeft = WAVES.breakTime
  }

  #startWave(wave: number) {
    const { difficulty, random, events } = this.#options
    this.wave = wave
    this.phase = 'fighting'
    this.#queue = waveQueue(
      wave,
      difficulty.count,
      random,
      this.#options.playerCount?.(),
    )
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
    const alive = this.#options.enemies.enemies.filter((enemy) => enemy.alive)
    if (alive.length >= WAVES.liveCap) return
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
    this.offer = this.#rollOffer(random)
    // Every mod is owned: nothing to choose between waves.
    if (this.offer.length === 0) {
      this.#startBreak()
      return
    }
    this.phase = 'choosing'
    events.emit(PROGRESSION_EVENTS.WAVE_CLEARED, { wave, offer: this.offer })
  }
}
