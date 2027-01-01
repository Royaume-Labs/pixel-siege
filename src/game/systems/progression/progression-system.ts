import { WAVES } from "@/game/data/waves"
import { BOSS, BOSS_SEATS, isKingWave } from "@/game/data/boss"
import { MOD_UPGRADE_WEIGHT, MODS, modOf, modRarityWeight, type ModDefinition } from "@/game/data/mods"
import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import { hasMod, modEntry, modLevel } from "@/game/weapons/weapon-modifiers"
import { ENEMY_EVENTS, type EnemySystem } from "@/game/systems/enemies/enemy-system"
import { MODS_KEPT, ShieldClock } from "@/game/systems/progression/progression-mods"
import { aroundWhom, standing, waveQueue } from "@/game/systems/progression/wave-queue"
import { randomSpotInSight } from "@/game/world/spot-in-sight"
import type { DifficultyDefinition } from "@/game/data/difficulties"
import type { EventBus } from "@/game/core/event-bus"
import type { Player } from "@/game/entities/player/player"
import type { World } from "@/game/world/world"
import type { Point } from "@/game/world/world-constants"
import type { Draw } from "@/game/systems/progression/loot-rolls"
import type { SavedProgression } from "@/shared/types/saved-run"

export const PROGRESSION_EVENTS = Object.freeze({
  WAVE_STARTED: "wave-started",
  WAVE_CLEARED: "wave-cleared",
  /** The beacon was used: the next wave is on, and the lightning of its `Storm` brings the first zombies. */
  WAVE_CALLED: "wave-called",
  RUN_COMPLETED: "run-completed",
  MOD_APPLIED: "mod-applied",
  SCORE_CHANGED: "score-changed",
})

export type WavePhase = "idle" | "fighting" | "choosing" | "break" | "completed"

/** What the beacon raises: the place its light rises from, and the spots its lightning strikes. */
export interface Storm {
  at: {
    x: number
    y: number
    z: number
  }
  strikes: Point[]
}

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

export type ProgressionWorld = Pick<World, "rayWorld" | "heightAt" | "spawnManager" | "throne" | "throneRise">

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
  /** The mods that may be offered; every one by default. */
  unlockedMods?: readonly string[]
}

const join = (values: readonly number[]) => values.join("|")

const split = (text: string | undefined) => (text ? text.split("|").map(Number) : [])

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
  readonly #shield = new ShieldClock()
  /** Seconds left to watch the king die. */
  #victoryLeft = 0
  /** Mean seconds between two spawns of the wave. */
  #pace = 0
  /** Spots the lightning of a call strikes, and seconds before it does. */
  #strikes: Point[] = []
  #strikeLeft = 0
  #options: ProgressionSystemOptions
  #unsubscribe: () => void

  constructor(options: ProgressionSystemOptions) {
    this.#options = options
    this.#unsubscribe = options.events.on(ENEMY_EVENTS.KILLED, ({ score }: { score: number }) => this.addScore(score))
  }

  /** The difficulty the waves to come are sized by, and their points worth; the wave under way keeps its own. */
  setDifficulty(difficulty: DifficultyDefinition) {
    this.#options.difficulty = difficulty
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
    if (this.phase !== "fighting" || isKingWave(this.wave)) return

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

  /**
   * The beacon: the next wave starts at once. As many zombies as there are
   * strikes come up where the lightning lands, `callStrikeDelay` from now;
   * the others follow one by one, as in any wave. The storm is published
   * for every machine to draw, and given back to the host of a session.
   */
  call(at: Storm["at"]): Storm | null {
    const target = this.#options.getPlayer()

    if (this.phase !== "break" || !target) return null

    this.#startWave(this.wave + 1)
    this.#strikes = []
    const squad = this.#options.getPlayers?.()

    for (let i = 0; i < Math.min(this.#queue.length, WAVES.callStrikes); i++) {
      const spot = this.#spawnSpot(aroundWhom(target, squad, this.#options.random))

      if (spot) this.#strikes.push(spot)
    }

    this.#strikeLeft = WAVES.callStrikeDelay
    const storm: Storm = {
      at: { x: at.x, y: at.y, z: at.z },
      strikes: this.#strikes.map(({ x, z }) => ({ x, z })),
    }
    this.#options.events.emit(PROGRESSION_EVENTS.WAVE_CALLED, storm)
    return storm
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

    if (isKingWave(this.wave)) this.#fightTheKing(dt)
    else if (this.#strikes.length > 0) this.#strike(dt)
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

  /** Whether `id` is one of the mods on offer: a vote for any other is no vote. */
  offers(id: string) {
    return this.offer.some((mod) => mod.id === id)
  }

  /** A guest says which mod they vote for; the host counts it. */
  voteMod(id: string) {
    if (!this.offers(id) || this.voted) {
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

    // What a mod keeps on the weapons follows its level; the rest is read where it acts.
    MODS_KEPT[definition.id]?.(player, before)

    this.#options.events.emit(PROGRESSION_EVENTS.MOD_APPLIED, { id, level })
  }

  dispose() {
    this.#queue.length = 0
    this.#unsubscribe()
  }

  /** The clocks of the shield and of regeneration; a guest runs them alone, the waves being the host's. */
  tickShield(player: Player, dt: number) {
    this.#shield.tick(player, this.wave, dt)
  }

  /** The mods to vote for: new ones by rarity, owned ones to improve. */
  #rollOffer(random: Draw) {
    const player = this.#options.getPlayer()
    const squad = this.#options.getPlayers?.() ?? (player ? [player] : [])
    // A mod nobody can improve any more, or one that is not open, is out of the pool.
    const { unlockedMods = MODS.map(({ id }) => id) } = this.#options
    const pool = MODS.filter((mod) => unlockedMods.includes(mod.id) && squad.some(({ mods }) => modLevel(mods, mod.id) < mod.levels))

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
    if (isKingWave(wave)) this.enthrone()
    this.#victoryLeft = BOSS.victoryDelay
    this.#timer = WAVES.firstSpawnDelay
    // Over `spawnSeconds` a short wave would trickle: none waits more than `spawnEvery`.
    this.#pace = Math.min(WAVES.spawnSeconds / this.#queue.length, WAVES.spawnEvery)
    events.emit(PROGRESSION_EVENTS.WAVE_STARTED, { wave, total: WAVES.total, enemies: this.#queue.length })
  }

  /** The lightning of a call lands: a zombie comes up at each spot it struck, and the wave goes on one by one. */
  #strike(dt: number) {
    this.#strikeLeft -= dt

    if (this.#strikeLeft > 0) return

    for (const spot of this.#strikes) {
      const kind = this.#queue.shift()

      if (!kind) break

      this.#options.enemies.spawn(kind, spot, this.wave)
    }

    this.#strikes = []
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

  /** The bosses of the king's wave take their seats by the throne of the map, facing south, their health grown with the squad. */
  enthrone() {
    this.#queue.length = 0
    const { enemies, playerCount, world } = this.#options
    const extra = Math.max(0, (playerCount?.() ?? 1) - 1)
    const health = 1 + extra * BOSS.healthPerExtraPlayer
    const { throne } = world

    for (const [kind, from] of BOSS_SEATS) {
      const enemy = enemies.spawn(kind, { x: throne.x + from.x, z: throne.z + from.z })
      enemy.position.y += world.throneRise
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

    return randomSpotInSight(world, random, position, position.y + PLAYER_DIMENSIONS.eyeHeight, WAVES.spawnDistance, WAVES.sightAttempts)
  }

  #clearWave() {
    const { events } = this.#options

    if (isKingWave(this.wave)) {
      this.phase = "completed"
      events.emit(PROGRESSION_EVENTS.RUN_COMPLETED, { score: this.score, kills: this.#options.enemies.kills })
      return
    }

    this.#openVote()
    // Every mod is at its top level for everybody: nothing to choose between waves.
    if (this.offer.length === 0) this.#startBreak()
  }
}
