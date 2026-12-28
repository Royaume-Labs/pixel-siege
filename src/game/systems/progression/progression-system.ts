import { composeWave } from "@/game/systems/progression/zombie-spawner"
import { WAVES } from "@/game/data/waves"
import { BOSS } from "@/game/data/boss"
import { MOD_TIMERS } from "@/game/data/loot"
import { MOD_UPGRADE_WEIGHT, MODS, modOf, modRarityWeight, type ModDefinition } from "@/game/data/mods"
import { PLAYER_MOVEMENT } from "@/game/entities/player/player-state"
import { MOD_EFFECTS, bigMagMultiplier, hasMod, modEntry, modLevel } from "@/game/weapons/weapon-modifiers"
import { ENEMY_EVENTS, type EnemySystem } from "@/game/systems/enemies/enemy-system"
import { randomSpotInSight } from "@/game/world/spot-in-sight"
import type { DifficultyDefinition } from "@/game/data/difficulties"
import type { EventBus } from "@/game/core/event-bus"
import type { Player } from "@/game/entities/player/player"
import type { World } from "@/game/world/world"
import type { Draw } from "@/game/systems/progression/loot-rolls"
import type { SavedProgression } from "@/shared/types/saved-run"

export const PROGRESSION_EVENTS = Object.freeze({
  WAVE_STARTED: "wave-started",
  WAVE_CLEARED: "wave-cleared",
  RUN_COMPLETED: "run-completed",
  MOD_APPLIED: "mod-applied",
  SCORE_CHANGED: "score-changed",
})

export type WavePhase = "idle" | "fighting" | "choosing" | "break" | "completed"

/** What the host tells the others of the vote, in the row of the run. */
export interface VoteRow {
  /** Ids on offer, joined with `|`. */
  offer?: string
  /** Votes per offer, in the same order. */
  tally?: string
  voters?: number
  choiceLeft?: number
  /** The mod the squad took at the last vote. */
  chosen?: string
}

export type MirroredRun = Pick<ProgressionSystem, "wave" | "score" | "phase" | "breakLeft" | "pending"> & VoteRow

export type ProgressionWorld = Pick<World, "rayWorld" | "heightAt" | "spawnManager">

export interface ProgressionSystemOptions {
  events: EventBus
  world: ProgressionWorld
  enemies: EnemySystem
  getPlayer: () => Player | null
  /** Where waves spawn while this player is down, in a session. */
  getTarget?: () => Player | null
  /** Everyone playing, so that the wave comes at each of them and the mods suit them all. */
  getPlayers?: () => readonly Player[]
  /** Players the waves are sized for, and whose votes are waited for. */
  playerCount?: () => number
  difficulty: DifficultyDefinition
  /** Gameplay RNG draw in `[0, 1)`. */
  random: Draw
}

const playerFactor = (players: number) => 1 + (players - 1) * WAVES.countPerExtraPlayer

/** Rolled enemies of a wave; never shrinks as waves go by. */
function waveSize(wave: number, factor: number) {
  const size = WAVES.countBase + (Math.min(wave, WAVES.earlyWaves) - 1) * WAVES.countPerWave + Math.max(0, wave - WAVES.earlyWaves) * WAVES.lateCountPerWave
  return Math.min(WAVES.maxCount, Math.round(size * factor))
}

/** Kinds of one wave, in spawn order. */
export function waveQueue(wave: number, countFactor: number, random: Draw, players = 1, previous?: ReadonlySet<string>) {
  // The last wave is the king and his tiger alone.
  if (wave >= WAVES.total) return [BOSS.king, BOSS.tiger]

  const size = waveSize(wave, countFactor * playerFactor(players))
  return composeWave(wave, size, random, previous)
}

const join = (values: readonly number[]) => values.join("|")

const split = (text: string | undefined) => (text ? text.split("|").map(Number) : [])

/** How many of `actors` stand: counted where they are, as a list of them would be thrown away at once. */
const standing = (actors: readonly { alive: boolean }[]) => {
  let count = 0

  for (let i = 0; i < actors.length; i++) if (actors[i]!.alive) count++

  return count
}

/** The `n`-th of `actors` that stands, `undefined` without so many. */
const standingAt = <T extends { alive: boolean }>(actors: readonly T[], n: number): T | undefined => {
  for (let i = 0; i < actors.length; i++) if (actors[i]!.alive && n-- === 0) return actors[i]!
}

/** Whom a zombie comes up around: the local player alone, or one at random of those standing when others play. One draw, whoever stands. */
const aroundWhom = (player: Player, squad: readonly Player[] | undefined, random: Draw): Player => {
  if (!squad) return player

  const count = standing(squad)
  return count > 1 ? (standingAt(squad, Math.floor(random() * count)) ?? player) : player
}

/** Waves, score, mods and shield timers of a run. */
export class ProgressionSystem {
  wave = 0
  /** Kinds of the last wave, drawn less often in the next one. */
  #previous: ReadonlySet<string> = new Set()
  score = 0
  phase: WavePhase = "idle"
  /** Seconds left before the next wave while `phase` is `break`. */
  breakLeft = 0
  /** Mods on offer while `phase` is `choosing`: the same for the whole squad. */
  offer: readonly ModDefinition[] = []
  /** Votes each offer has, from the whole squad. */
  tally: readonly number[] = []
  /** Votes cast, from the whole squad. */
  voters = 0
  /** Seconds left to vote; the most voted mod wins alone once they run out. */
  choiceLeft = 0
  /** The mod the local player voted for, `null` while they have not. */
  voted: string | null = null
  /** The mod the squad took at the last vote, told to those who mirror. */
  chosen: string | null = null
  #queue: string[] = []
  #mirroredPending: number | null = null
  #timer = 0
  #regenT = 0
  /** Seconds left to watch the king die. */
  #victoryLeft = 0
  /** Mean seconds between two spawns of the wave. */
  #pace = 0
  #options: ProgressionSystemOptions
  #unsubscribe: () => void

  constructor(options: ProgressionSystemOptions) {
    this.#options = options
    this.#unsubscribe = options.events.on(ENEMY_EVENTS.KILLED, ({ score }: { score: number }) => this.addScore(score))
  }

  /** Enemies of the wave still to spawn. */
  get pending() {
    return this.#mirroredPending ?? this.#queue.length
  }

  /** The level an offered mod would reach for the local player. */
  offerLevel(id: string) {
    return modLevel(this.#options.getPlayer()?.mods ?? [], id) + 1
  }

  /** What the host publishes of the vote. */
  voteRow(): VoteRow {
    return {
      offer: this.offer.map(({ id }) => id).join("|"),
      tally: join(this.tally),
      voters: this.voters,
      choiceLeft: Math.ceil(this.choiceLeft),
      chosen: this.chosen ?? undefined,
    }
  }

  /** Follow the waves of the host, which alone runs them. */
  mirror(run: MirroredRun) {
    const { events } = this.#options
    const started = run.wave !== this.wave
    // Also one who joins while the squad votes: the offer comes with the row.
    const cleared = run.phase === "choosing" && !this.offer.length
    const decided = this.phase === "choosing" && run.phase !== "choosing"
    this.wave = run.wave
    this.score = run.score
    this.phase = run.phase
    this.breakLeft = run.breakLeft
    this.#mirroredPending = run.pending

    if (started) {
      this.offer = []
      this.voted = null
      events.emit(PROGRESSION_EVENTS.WAVE_STARTED, { wave: run.wave, total: WAVES.total, enemies: run.pending })
      return
    }

    this.tally = split(run.tally)
    this.voters = run.voters ?? this.voters
    this.choiceLeft = run.choiceLeft ?? this.choiceLeft

    // The host took a mod for everybody: it is ours as well.
    if (decided) {
      this.offer = []
      this.voted = null
      if (run.chosen) this.applyMod(run.chosen)
      return
    }

    if (cleared) {
      this.offer = (run.offer ?? "")
        .split("|")
        .map((id) => modOf(id))
        .filter((mod): mod is ModDefinition => !!mod)
      this.voted = null

      if (this.offer.length) {
        events.emit(PROGRESSION_EVENTS.WAVE_CLEARED, { wave: run.wave, offer: this.offer })
      }
    }
  }

  save(): SavedProgression {
    return {
      wave: this.wave,
      score: this.score,
      phase: this.phase,
      breakLeft: this.breakLeft,
      queue: [...this.#queue],
      previous: [...this.#previous],
      timer: this.#timer,
      pace: this.#pace,
      victoryLeft: this.#victoryLeft,
    }
  }

  /** Go on where `save()` left off, without starting the wave again; a vote that was under way offers the same mods again. */
  restore(saved: SavedProgression) {
    this.wave = saved.wave
    this.score = saved.score
    this.phase = saved.phase
    this.breakLeft = saved.breakLeft
    this.#queue = [...saved.queue]
    this.#previous = new Set(saved.previous)
    this.#timer = saved.timer
    this.#pace = saved.pace
    this.#victoryLeft = saved.victoryLeft
    this.#mirroredPending = null
    this.offer = (saved.offer ?? []).map((id) => modOf(id)).filter((mod): mod is ModDefinition => !!mod)
    this.tally = this.offer.map(() => 0)
    this.voters = 0
    this.voted = null
    this.chosen = null
    this.choiceLeft = saved.choiceLeft ?? (this.offer.length ? WAVES.choiceSeconds : this.choiceLeft)
  }

  /** Between two waves, put the mods to the vote again. */
  reoffer() {
    if (this.phase === "choosing" && !this.offer.length) this.#openVote()
  }

  /** The waves go on without waiting for a mod to be chosen. */
  skipChoice() {
    if (this.phase === "choosing" && !this.offer.length) this.#startBreak()
  }

  /**
   * Bring in at once, where given, up to as many zombies of the wave as there
   * are spots: they were already standing there.
   */
  surge(
    spots: readonly {
      x: number
      z: number
      yaw: number
    }[],
  ) {
    if (this.phase !== "fighting" || this.wave >= WAVES.total) return

    for (const { x, z, yaw } of spots.slice(0, WAVES.liveCap)) {
      const kind = this.#queue.shift()

      if (!kind) return

      const enemy = this.#options.enemies.spawn(kind, { x, z }, this.wave)
      enemy.spawnT = 0
      enemy.yaw = yaw
    }
  }

  /** Start the waves, from the first one unless told otherwise. */
  start(wave = 1) {
    if (this.phase === "idle") this.#startWave(wave)
  }

  addScore(points: number) {
    this.score += Math.round(points * this.#options.difficulty.scoreMul)
    this.#options.events.emit(PROGRESSION_EVENTS.SCORE_CHANGED, { score: this.score })
  }

  update(dt: number) {
    if (this.phase === "choosing") {
      this.choiceLeft -= dt
      // Left alone to choose, the squad takes what most of it asked for.
      if (this.choiceLeft <= 0) this.#closeVote()
    }

    const player = this.#options.getPlayer()

    if (!player) return

    this.tickShield(player, dt)
    const target = player.alive ? player : this.#options.getTarget?.()

    if (!target?.alive) return
    if (this.phase === "break") {
      this.breakLeft -= dt
      if (this.breakLeft <= 0) this.#startWave(this.wave + 1)
      return
    }
    if (this.phase !== "fighting") return

    if (this.wave >= WAVES.total) this.#fightTheKing(dt)
    else if (this.#queue.length > 0) this.#spawnNext(target, dt)
    else if (standing(this.#options.enemies.enemies) === 0) {
      this.#clearWave()
    }
  }

  /** Vote for an offered mod; the break starts once everybody voted. */
  chooseMod(id: string) {
    const player = this.#options.getPlayer()
    const index = this.offer.findIndex((mod) => mod.id === id)

    if (!player || index < 0 || this.voted) {
      throw new RangeError(`Mod "${id}" is not on offer`)
    }

    this.voted = id
    this.#countVote(index)
  }

  /** A guest says which mod they vote for; the host counts it. */
  voteMod(id: string) {
    if (!this.offer.some((mod) => mod.id === id) || this.voted) {
      throw new RangeError(`Mod "${id}" is not on offer`)
    }

    this.voted = id
  }

  /**
   * Count on the host the vote of another player, whose own link made
   * sure they vote once: the local `voted` is not theirs.
   */
  countVote(id: string) {
    const index = this.offer.findIndex((mod) => mod.id === id)

    if (index < 0) {
      throw new RangeError(`Mod "${id}" is not on offer`)
    }

    this.#countVote(index)
  }

  #countVote(index: number) {
    const tally = [...this.tally]
    tally[index] += 1
    this.tally = tally
    this.voters += 1

    if (this.voters >= (this.#options.playerCount?.() ?? 1)) this.#closeVote()
  }

  applyMod(id: string, level = modLevel(this.#options.getPlayer()?.mods ?? [], id) + 1) {
    const player = this.#options.getPlayer()
    const definition = modOf(id)

    if (!player) return
    if (!definition) {
      throw new RangeError(`Unknown mod: "${id}"`)
    }
    if (level > definition.levels) return

    const before = modLevel(player.mods, id)
    const index = player.mods.findIndex((mod) => mod === id || mod.startsWith(`${id}:`))

    // In place: the weapons hold the same list.
    if (index < 0) player.mods.push(modEntry(id, level))
    else player.mods[index] = modEntry(id, level)

    if (id === "bigmag") this.#growMagazines(player, before)

    if (id === "dashplus") {
      player.movement.dashCooldown = Math.max(MOD_TIMERS.dashCooldown, PLAYER_MOVEMENT.dashCooldown / 2 ** level)
    }

    this.#options.events.emit(PROGRESSION_EVENTS.MOD_APPLIED, { id, level })
  }

  dispose() {
    this.#queue.length = 0
    this.#unsubscribe()
  }

  #growMagazines(player: Player, before: number) {
    const growth = bigMagMultiplier(player.mods) / (1 + MOD_EFFECTS.BIG_MAG_MULTIPLIER * before)

    for (const weapon of player.weaponry.weapons) {
      if (!weapon) continue

      if (weapon.magSize !== Infinity) {
        weapon.magSize = weapon.magazine(player.mods)
        weapon.mag = weapon.magSize
      }

      if (weapon.ammoMax !== Infinity) {
        weapon.ammoMax = Math.round(weapon.ammoMax * growth)
      }

      if (weapon.initialAmmo !== Infinity) {
        weapon.initialAmmo = Math.round(weapon.initialAmmo * growth)
      }

      if (weapon.ammo !== Infinity) {
        weapon.ammo = Math.round(weapon.ammo * growth)
      }
    }
  }

  tickShield(player: Player, dt: number) {
    if (player.shieldT > 0) {
      player.shieldT -= dt

      if (player.shieldT > 0) return

      const cooldown = Math.max(MOD_TIMERS.shieldCooldownMin, MOD_TIMERS.shieldCooldownBase - MOD_TIMERS.shieldCooldownPerWave * this.wave)
      player.shieldCd = cooldown * MOD_TIMERS.shieldCooldownFactor ** modLevel(player.mods, "shieldplus")
    } else if (player.shieldCd > 0) {
      player.shieldCd = Math.max(0, player.shieldCd - dt)
    }

    // A point of health a second, by level, for whoever stands.
    const regen = modLevel(player.mods, "regen")

    if (!regen || !player.alive || player.hp >= player.maxHp) return

    this.#regenT += dt

    if (this.#regenT >= 1) {
      this.#regenT -= 1
      player.heal(regen)
    }
  }

  /** The mods to vote for: new ones by rarity, owned ones to improve. */
  #rollOffer(random: Draw) {
    const player = this.#options.getPlayer()
    const squad = this.#options.getPlayers?.() ?? (player ? [player] : [])
    // A mod nobody can improve any more is out of the pool.
    const pool = MODS.filter((mod) => squad.some(({ mods }) => modLevel(mods, mod.id) < mod.levels))

    const picked: ModDefinition[] = []

    while (picked.length < WAVES.modChoices && pool.length) {
      const weights = pool.map((mod) => modRarityWeight(mod.rarity, this.wave) * (squad.some(({ mods }) => hasMod(mods, mod.id)) ? MOD_UPGRADE_WEIGHT : 1))

      let draw = random() * weights.reduce((sum, weight) => sum + weight, 0)
      const index = Math.max(
        0,
        weights.findIndex((weight) => (draw -= weight) < 0),
      )

      picked.push(pool.splice(index, 1)[0]!)
    }

    return picked
  }

  /** Puts the same mods to the vote of everybody; nothing when all are at their top. */
  #openVote() {
    this.offer = this.#rollOffer(this.#options.random)
    this.tally = this.offer.map(() => 0)
    this.voters = 0
    this.voted = null
    this.chosen = null
    this.choiceLeft = WAVES.choiceSeconds
    this.phase = "choosing"

    if (this.offer.length) {
      this.#options.events.emit(PROGRESSION_EVENTS.WAVE_CLEARED, { wave: this.wave, offer: this.offer })
    }
  }

  /** The most voted mod goes to the local player; the others take it from the row. */
  #closeVote() {
    const best = Math.max(...this.tally)
    const tied = this.offer.filter((_, index) => this.tally[index] === best)

    const winner = tied[Math.floor(this.#options.random() * tied.length)]

    if (winner) {
      this.chosen = winner.id
      this.applyMod(winner.id)
    }

    this.offer = []
    this.voted = null
    this.#startBreak()
  }

  #startBreak() {
    this.phase = "break"
    this.breakLeft = WAVES.breakTime
  }

  #startWave(wave: number) {
    const { difficulty, random, events } = this.#options
    this.wave = wave
    this.phase = "fighting"
    this.#queue = waveQueue(wave, difficulty.count, random, this.#options.playerCount?.(), this.#previous)
    this.#previous = new Set(this.#queue)
    if (wave >= WAVES.total) this.#enthrone()
    this.#victoryLeft = BOSS.victoryDelay
    this.#timer = WAVES.firstSpawnDelay
    this.#pace = WAVES.spawnSeconds / this.#queue.length
    events.emit(PROGRESSION_EVENTS.WAVE_STARTED, { wave, total: WAVES.total, enemies: this.#queue.length })
  }

  #spawnNext(player: Player, dt: number) {
    this.#timer -= dt

    if (this.#timer > 0) return

    const { enemies, random } = this.#options

    if (standing(enemies.enemies) >= WAVES.liveCap) return
    // With others, each zombie comes up around one of them, not all on one.
    const around = aroundWhom(player, this.#options.getPlayers?.(), random)
    const spot = this.#spawnSpot(around)

    if (!spot) return

    const kind = this.#queue.shift()!
    enemies.spawn(kind, spot, this.wave)
    const spread = 1 + (random() * 2 - 1) * WAVES.spawnJitter
    this.#timer = this.#pace * spread
  }

  /** The king takes his throne, his tiger lies beside it, facing south. */
  #enthrone() {
    this.#queue.length = 0
    const { enemies, playerCount } = this.#options
    const extra = Math.max(0, (playerCount?.() ?? 1) - 1)
    const health = 1 + extra * BOSS.healthPerExtraPlayer
    const { throne, tigerOffset } = BOSS

    for (const [kind, x, z] of [
      [BOSS.king, throne.x, throne.z],
      [BOSS.tiger, throne.x + tigerOffset.x, throne.z + tigerOffset.z],
    ] as const) {
      const enemy = enemies.spawn(kind, { x, z })
      enemy.maxHp *= health
      enemy.hp = enemy.maxHp
      enemy.spawnT = 0
      enemy.yaw = Math.PI
    }
  }

  /** The run is won a moment after the king falls, and all fall with him. */
  #fightTheKing(dt: number) {
    const { enemies } = this.#options

    for (const enemy of enemies.enemies) {
      if (enemy.alive && enemy.kind === BOSS.king) return
    }

    for (const enemy of enemies.enemies) if (enemy.alive) enemy.die()

    this.#victoryLeft -= dt
    if (this.#victoryLeft <= 0) this.#clearWave()
  }

  /** A free spot around the player, preferably one in sight. */
  #spawnSpot(player: Player) {
    const { world, random } = this.#options
    const { position } = player

    return randomSpotInSight(world, random, position, position.y + 1.3, WAVES.spawnDistance, WAVES.sightAttempts)
  }

  #clearWave() {
    const { events } = this.#options

    if (this.wave >= WAVES.total) {
      this.phase = "completed"
      events.emit(PROGRESSION_EVENTS.RUN_COMPLETED, { score: this.score, kills: this.#options.enemies.kills })
      return
    }

    this.#openVote()
    // Every mod is at its top level for everybody: nothing to choose between waves.
    if (this.offer.length === 0) this.#startBreak()
  }
}
