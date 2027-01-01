/*
 * Turns the facts of the game bus into sounds, and keeps the beds of the
 * world and the steps of the player going. Gameplay
 * never asks for a sound: it only says what happened.
 */
import { CORE_EVENTS, GAME_STATES } from "@/game/core/constants"
import type { EventBus } from "@/game/core/event-bus"
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { SOUNDS, type LoopId, type Material, type SoundDefinition, type Voice } from "@/game/data/sounds"
import { MUSIC, SCORE, type MusicId } from "@/game/data/music"
import type { MapAudioOutput } from "@/game/systems/audio/map-sounds"
import { Synth, type AudioMix, type SoundOutput } from "@/game/systems/audio/synth"

export interface Position {
  x: number
  y: number
  z: number
}

export interface Listener {
  position: Position
  yaw: number
  hp: number
  maxHp: number
  alive: boolean
  feetY: number
  movement: {
    onGround: boolean
    sprinting: boolean
  }
}

export interface Speaker {
  position: Position
  kind: string
  alive: boolean
  definition: {
    heavy?: boolean
    speed: number
  }
}

/** What the audio system reads every frame. */
export interface Scene {
  listener: Listener
  enemies: readonly Speaker[]
  material: (position: Position, feetY: number) => Material
  /** 0 to 24. */
  hour: number
  aiming: boolean
  /** Seconds before the next wave, `null` outside a break. */
  countdown: number | null
  /** Whether the game plays its own steps, its wind and its rare sounds: a map that brings its sound silences them, and keeps one footstep and one wind. */
  bed?: boolean
}

/** Metres a sound carries: beyond, it is not played. */
export const HEARING = 70
const NEAR = 6
const WALK_STRIDE = 2.1
const SPRINT_STRIDE = 2.7
const LOW_HEALTH = 0.3
/** Level of the wind over the town. */
const WIND = 0.32
/** Seconds between two identical sounds: a volley is not a wall of noise. */
const REPEAT_GAP = 0.04

/** Volume and stereo place of a sound heard from `listener`. */
export const hear = (listener: Listener, at: Position, range = HEARING) => {
  const dx = at.x - listener.position.x
  const dz = at.z - listener.position.z
  const distance = Math.hypot(dx, at.y - listener.position.y, dz)

  if (distance >= range) return { gain: 0, pan: 0 }

  const gain = (1 - distance / range) ** 2 / (1 + distance / (NEAR * 4))
  const flat = Math.hypot(dx, dz)
  const side = flat < 0.5 ? 0 : (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / flat
  return {
    gain,
    pan: side * 0.8,
  }
}

export const voiceOf = ({ definition }: Speaker): Voice => {
  if (definition.heavy) return "heavy"

  return definition.speed > 4 ? "quick" : "walker"
}

/**
 * The audio of a game: the output given, a synth for one drawn on a canvas,
 * none headless. Its stream of chance is its own, so the gameplay RNG is
 * never consumed by sound.
 */
export const audioOf = (events: EventBus, sound: SoundOutput | null | undefined, drawn: boolean): AudioSystem | null => {
  const output = sound === undefined ? (drawn ? new Synth() : null) : sound
  const noise = new SeededRandom(hashSeed("audio"))

  return (
    output &&
    new AudioSystem({
      events,
      output,
      random: () => noise.next(),
    })
  )
}

export class AudioSystem {
  private readonly output: SoundOutput
  private readonly random: () => number
  private readonly unsubscribe: (() => void)[] = []
  private readonly last = new Map<string, number>()
  private scene: Scene | null = null
  private time = 0
  private walked = 0
  private previous: {
    x: number
    z: number
  } | null = null
  private readonly timers = { breath: 0, heart: 0, voice: 3, bird: 4, enemyStep: 0, war: 2 }
  private track: MusicId | null = null
  private bar = 0
  /** Last values seen: a change is what makes a sound. */
  private was: {
    alive: boolean
    aiming: boolean
    countdown: number | null
  } | null = null

  constructor({
    events,
    output,
    random,
  }: {
    events: EventBus
    output: SoundOutput
    /** Never the gameplay RNG. */
    random: () => number
  }) {
    this.output = output
    this.random = random
    this.listen(events)
  }

  setMix(mix: AudioMix) {
    this.output.setMix(mix)
  }

  /** The context of the game and its bus of the ambience, for the sound of a map; `null` without a device. */
  mapOutput(): MapAudioOutput | null {
    return this.output.mapOutput?.("ambience") ?? null
  }

  /** Play `id`, from `at` when it happens somewhere in the world. */
  play(id: string, at?: Position | null, level = 1, rate = 1) {
    this.sounded(SOUNDS[id], id, at, level, rate)
  }

  /**
   * Play a weapon's sound in the place of `id`, which keeps it from
   * repeating: what the attachments mounted make of it, else the weapon's own.
   */
  weapon(sound: SoundDefinition | undefined, id: string, at?: Position | null, level = 1) {
    this.sounded(sound ?? SOUNDS[id], id, at, level)
  }

  private sounded(sound: SoundDefinition | undefined, id: string, at: Position | null | undefined, level: number, rate = 1) {
    if (!sound) return
    if (this.time - (this.last.get(id) ?? -1) < REPEAT_GAP) return

    let gain = level
    let pan = 0

    if (at && this.scene) {
      const heard = hear(this.scene.listener, at)
      gain *= heard.gain
      pan = heard.pan
    }

    if (gain < 0.01) return

    this.last.set(id, this.time)
    this.emit(sound, gain, pan, rate)
  }

  update(dt: number, scene: Scene) {
    this.scene = scene
    this.time += dt

    for (const key of Object.keys(this.timers) as (keyof typeof this.timers)[]) {
      this.timers[key] -= dt
    }

    this.notice(scene)
    // A map that brings its sound has its own steps and its own wind: the game keeps the tongues and the breath.
    if (scene.bed !== false) this.moveSteps(dt, scene)
    this.tread(scene)
    this.breathe(scene)
    this.growl(scene)

    if (scene.bed !== false) {
      this.ambience(scene)
      this.war()
    }
  }

  /** Forget the run: its beds fall silent. */
  reset() {
    this.scene = null
    this.previous = null
    this.walked = 0
    this.was = null
    this.last.clear()

    for (const id of ["wind", "rotor", "airplane", "freefall"] as const) {
      this.output.setLoop(id, 0)
    }
  }

  /** Keep `track` playing, bar after bar; `null` lets the music end. */
  music(track: MusicId | null, held = false) {
    this.output.holdMusic?.(held)

    if (track !== this.track) {
      this.track = track
      this.bar = 0
    }

    const recorded = this.output.score?.((track && SCORE[track]) || null)

    if (!track || recorded || held) return

    const { bars, seconds } = MUSIC[track]

    if (this.output.queueMusic(bars[this.bar % bars.length], seconds)) {
      this.bar++
    }
  }

  /** Level of a bed the caller drives itself, 0 to 1. */
  bed(id: LoopId, level: number) {
    this.loop(id, level)
  }

  dispose() {
    for (const off of this.unsubscribe) off()

    this.unsubscribe.length = 0
    this.output.dispose()
  }

  private emit(sound: SoundDefinition, gain: number, pan: number, rate = 1) {
    const spread = 1 + (this.random() * 2 - 1) * sound.jitter
    this.output.play(sound, gain, pan, rate * spread)
  }

  private loop(id: LoopId, level: number) {
    this.output.setLoop(id, level)
  }

  private notice({ listener, aiming, countdown }: Scene) {
    const { was } = this
    const { alive } = listener

    if (was) {
      if (was.alive !== alive) this.play(alive ? "respawn" : "death")
      if (was.aiming !== aiming) this.play("aim", null, 0.5)

      if (countdown !== null && countdown <= 5 && was.countdown !== countdown) {
        this.play("countdown")
      }

      was.alive = alive
      was.aiming = aiming
      was.countdown = countdown
    } else {
      this.was = { alive, aiming, countdown }
    }
  }

  /** The steps of one of the walking enemies close by. */
  private tread({ enemies, listener, material }: Scene) {
    if (this.timers.enemyStep > 0 || enemies.length === 0) return

    this.timers.enemyStep = Math.max(0.12, 0.5 / Math.sqrt(enemies.length))
    const enemy = enemies[Math.floor(this.random() * enemies.length)]

    if (!enemy.alive) return
    if (hear(listener, enemy.position, 30).gain <= 0) return

    this.play(`step-${material(enemy.position, enemy.position.y)}`, enemy.position, enemy.definition.heavy ? 1.4 : 0.9, enemy.definition.heavy ? 0.6 : 0.9)
  }

  private moveSteps(dt: number, scene: Scene) {
    const { position, movement, feetY, alive } = scene.listener
    const before = this.previous
    const moved = before ? Math.hypot(position.x - before.x, position.z - before.z) : 0

    if (before) {
      before.x = position.x
      before.z = position.z
    } else {
      this.previous = { x: position.x, z: position.z }
    }
    // A jump of the position is a respawn, not a stride.
    if (!alive || !movement.onGround || moved > 30 * dt) return

    this.walked += moved
    const stride = movement.sprinting ? SPRINT_STRIDE : WALK_STRIDE

    if (this.walked < stride) return

    this.walked = 0
    this.play(`step-${scene.material(position, feetY)}`, null, movement.sprinting ? 0.9 : 0.55)
  }

  private breathe({ listener }: Scene) {
    if (!listener.alive) return

    const low = listener.hp < listener.maxHp * LOW_HEALTH

    if (low && this.timers.heart <= 0) {
      this.timers.heart = 0.9
      this.play("heartbeat", null, 0.8)
    }

    if ((low || listener.movement.sprinting) && this.timers.breath <= 0) {
      this.timers.breath = listener.movement.sprinting ? 0.7 : 1.4
      this.play("breath", null, 0.8)
    }
  }

  /** Now and then one of the enemies around makes itself heard. */
  private growl({ enemies, listener }: Scene) {
    if (this.timers.voice > 0 || enemies.length === 0) return

    this.timers.voice = Math.max(0.35, 3 / Math.sqrt(enemies.length))
    const enemy = enemies[Math.floor(this.random() * enemies.length)]

    if (!enemy.alive) return

    const { gain } = hear(listener, enemy.position, 40)
    if (gain > 0) this.utter("voice", enemy)
  }

  /** The own voice of a zombie, or the one of its build for the others. */
  private utter(moment: "voice" | "attack" | "death", enemy: Speaker) {
    const own = `${moment}-${enemy.kind}`
    const shared = moment === "attack" ? "enemy-attack" : `${moment}-${voiceOf(enemy)}`
    this.play(own in SOUNDS ? own : shared, enemy.position)
  }

  private war() {
    if (this.timers.war > 0) return

    this.timers.war = 2 + this.random() * 5
    this.play(this.random() < 0.55 ? "artillery" : "distant-fire")
  }

  private ambience({ hour }: Scene) {
    this.loop("wind", WIND)

    if (this.timers.bird > 0) return

    this.timers.bird = 3 + this.random() * 7
    const night = hour < 6 || hour > 20
    const pick = this.random()
    if (pick < 0.12) this.play("bell")
    else if (pick < 0.4) this.play("distant-moan")
    else if (night) this.play(pick < 0.55 ? "owl" : "cricket")
    else this.play(pick < 0.7 ? "crow" : "bird")
  }

  private listen(events: EventBus) {
    const on = <P>(name: Parameters<EventBus["on"]>[0], run: (p: P) => void) => this.unsubscribe.push(events.on<P>(name, run))
    type Weapon = {
      weaponId: string | null
      player?: {
        weaponry: {
          current: {
            shotSound: SoundDefinition | undefined
            reloadSound: SoundDefinition | undefined
          } | null
        }
      }
    }
    type At = {
      x: number
      y: number
      z: number
    }
    type Body = { position: Position }

    // The weapon sounds as what it carries makes it: its own without an attachment that sounds.
    on("weapon-fired", ({ weaponId, player }: Weapon) => {
      this.last.delete(`shot-${weaponId}`)
      this.weapon(player?.weaponry.current?.shotSound, `shot-${weaponId}`, null, 0.8)
    })
    on("weapon-reload-started", ({ weaponId, player }: Weapon) => this.weapon(player?.weaponry.current?.reloadSound, `reload-${weaponId}`))
    on("weapon-reload-finished", () => this.play("reload-done", null, 0.7))
    on("weapon-empty", () => this.play("weapon-empty"))
    on("weapon-switched", ({ silent }: {
      silent?: boolean
    }) => {
      if (!silent) this.play("weapon-switch", null, 0.7)
    })
    on("weapon-dropped", () => this.play("weapon-drop"))
    on("weapon-projectile-impacted", ({ point }: { point: At }) => this.play("impact-metal", point))
    on("surface-hit", (p: At & { material: Material }) => this.play(`impact-${p.material}`, p, 0.9))

    on("player-jumped", () => this.play("jump"))
    on("player-super-jumped", () => this.play("super-jump"))
    on("player-dashed", () => this.play("dash"))
    on("player-landed", ({ hard, slamming }: {
      hard: boolean
      slamming: boolean
    }) => {
      if (slamming) return

      this.play(hard ? "land-hard" : "land", null, hard ? 1 : 0.6)
    })
    on("player-slam-impact", () => this.play("slam"))
    on("player-interacted", () => this.play("interact", null, 0.6))
    on("player-view-changed", () => this.play("view"))
    on("enemy-hurt-player", () => this.play("hurt"))
    on("enemy-hurt-player", ({ enemy }: {
      enemy?: Speaker
    }) => {
      if (enemy) this.utter("attack", enemy)
    })

    on("actor-hit", ({ actor }: {
      actor: Body & { type: string }
    }) => {
      if (actor.type === "enemy") this.play("flesh", actor.position)
    })
    on("enemy-dismembered", ({ position }: Body) => this.play("dismember", position))
    on("enemy-spawned", ({ enemy }: { enemy: Speaker }) => this.play("stage" in enemy ? "boss-spawn" : "enemy-spawn", enemy.position))
    on("enemy-killed", ({ enemy }: { enemy: Speaker }) => this.utter("death", enemy))
    // Seen by a guest, who does not decide of the deaths.
    on("enemy-fell", ({ enemy }: { enemy: Speaker }) => this.utter("death", enemy))
    on("boss-stage-changed", () => this.play("boss-stage"))

    on("explosion", (p: At) => this.play("explosion", p, 1.2))
    on("chest-opened", () => this.play("chest-open"))
    on("pickup-spawned", ({ pickup }: { pickup: At }) => this.play("pickup-spawn", pickup, 0.7))
    on("pickup-removed", ({ pickup, collected }: { pickup: At; collected: boolean }) =>
      collected ? this.play("pickup-take") : this.play("pickup-fade", pickup),
    )

    on("wave-started", () => this.play("wave-start"))
    on("wave-cleared", () => this.play("wave-clear"))
    on("mod-applied", () => this.play("mod-pick"))

    on(CORE_EVENTS.GAME_STATE_CHANGED, ({ state, previousState }: {
      state: string
      previousState: string
    }) => {
      const playing = state === GAME_STATES.PLAYING
      this.output.setWorldPaused(!playing)
      if (state === GAME_STATES.PAUSED) this.play("pause")

      if (previousState === GAME_STATES.PAUSED && playing) {
        this.play("resume")
      }

      if (previousState === GAME_STATES.MENU && playing) {
        this.play("run-start")
      }
    })
    on(CORE_EVENTS.RUN_ENDED, ({ victory }: { victory: boolean }) => this.play(victory ? "victory" : "defeat"))
  }
}
