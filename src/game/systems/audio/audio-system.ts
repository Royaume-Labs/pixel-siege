/*
 * Turns the facts of the game bus into sounds, and keeps the beds of the
 * world (wind, rain, water, fire) and the steps of the player going. Gameplay
 * never asks for a sound: it only says what happened.
 */
import { CORE_EVENTS, GAME_STATES } from '../../core/constants.ts'
import type { EventBus } from '../../core/event-bus.ts'
import {
  CRACKLE,
  SOUNDS,
  type LoopId,
  type Material,
  type SoundDefinition,
  type Voice,
} from '../../data/sounds.ts'
import { MUSIC, SCORE, type MusicId } from '../../data/music.ts'
import type { AudioMix, SoundOutput } from './synth.ts'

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
  movement: { onGround: boolean; sprinting: boolean }
}

export interface Speaker {
  position: Position
  kind: string
  alive: boolean
  definition: { flying?: boolean; heavy?: boolean; speed: number }
}

/** A burning or boiling thing of the map, or its water. */
export interface Source {
  x: number
  y: number
  z: number
  kind: 'fire' | 'lava'
}

/** What the audio system reads every frame. */
export interface Scene {
  listener: Listener
  enemies: readonly Speaker[]
  sources: readonly Source[]
  material: (position: Position, feetY: number) => Material
  biome: string
  weather: string
  /** 0 to 1. */
  wind: number
  fall: number
  flash: number
  /** 0 to 24. */
  hour: number
  /** Distance to the nearest water, `Infinity` without any. */
  water: number
  /** Distance to the train and whether it moves. */
  train: { distance: number; moving: boolean }
  aiming: boolean
  /** Seconds before the next wave, `null` outside a break. */
  countdown: number | null
  /** The missile launcher can fire; false without one. */
  launcherReady: boolean
}

/** Metres a sound carries: beyond, it is not played. */
export const HEARING = 70
const NEAR = 6
const WALK_STRIDE = 2.1
const SPRINT_STRIDE = 2.7
const LOW_HEALTH = 0.3
/** Seconds between two identical sounds: a volley is not a wall of noise. */
const REPEAT_GAP = 0.04

/** Volume and stereo place of a sound heard from `listener`. */
export function hear(listener: Listener, at: Position, range = HEARING) {
  const dx = at.x - listener.position.x
  const dz = at.z - listener.position.z
  const distance = Math.hypot(dx, at.y - listener.position.y, dz)
  if (distance >= range) return { gain: 0, pan: 0 }
  const gain = (1 - distance / range) ** 2 / (1 + distance / (NEAR * 4))
  const flat = Math.hypot(dx, dz)
  const side =
    flat < 0.5
      ? 0
      : (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / flat
  return { gain, pan: side * 0.8 }
}

export function voiceOf({ definition }: Speaker): Voice {
  if (definition.flying) return 'flying'
  if (definition.heavy) return 'heavy'
  return definition.speed > 4 ? 'quick' : 'walker'
}

export class AudioSystem {
  private readonly output: SoundOutput
  private readonly random: () => number
  private readonly unsubscribe: (() => void)[] = []
  private readonly last = new Map<string, number>()
  private scene: Scene | null = null
  private time = 0
  private walked = 0
  private previous: { x: number; z: number } | null = null
  private readonly timers = {
    breath: 0,
    heart: 0,
    voice: 3,
    bird: 4,
    crackle: 0,
    wheel: 0,
    thunder: 0,
    enemyStep: 0,
    war: 2,
  }
  private trainMoved = false
  private track: MusicId | null = null
  private bar = 0
  /** Last values seen: a change is what makes a sound. */
  private was: {
    alive: boolean
    aiming: boolean
    countdown: number | null
    launcherReady: boolean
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

  /** Play `id`, from `at` when it happens somewhere in the world. */
  play(id: string, at?: Position | null, level = 1, rate = 1) {
    const sound = SOUNDS[id]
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
    for (const key of Object.keys(
      this.timers,
    ) as (keyof typeof this.timers)[]) {
      this.timers[key] -= dt
    }
    this.notice(scene)
    this.moveSteps(dt, scene)
    this.tread(scene)
    this.breathe(scene)
    this.growl(scene)
    this.weather(scene)
    this.burn(scene)
    this.ride(scene)
    this.war()
  }

  /** Forget the run: its beds fall silent. */
  reset() {
    this.scene = null
    this.previous = null
    this.walked = 0
    this.trainMoved = false
    this.was = null
    this.last.clear()
    for (const id of [
      'wind',
      'rain',
      'storm',
      'dust',
      'snow',
      'city',
      'surf',
      'water',
      'rotor',
      'airplane',
      'freefall',
      'fire',
      'lava',
    ] as const) {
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

  private notice({ listener, aiming, countdown, launcherReady }: Scene) {
    const { was } = this
    const { alive } = listener
    if (was) {
      if (was.alive !== alive) this.play(alive ? 'respawn' : 'death')
      if (was.aiming !== aiming) this.play('aim', null, 0.5)
      if (countdown !== null && countdown <= 5 && was.countdown !== countdown) {
        this.play('countdown')
      }
      if (launcherReady && !was.launcherReady) this.play('launcher-ready')
      was.alive = alive
      was.aiming = aiming
      was.countdown = countdown
      was.launcherReady = launcherReady
    } else {
      this.was = { alive, aiming, countdown, launcherReady }
    }
  }

  /** The steps of one of the walking enemies close by. */
  private tread({ enemies, listener, material }: Scene) {
    if (this.timers.enemyStep > 0 || enemies.length === 0) return
    this.timers.enemyStep = Math.max(0.12, 0.5 / Math.sqrt(enemies.length))
    const enemy = enemies[Math.floor(this.random() * enemies.length)]
    if (!enemy.alive || enemy.definition.flying) return
    if (hear(listener, enemy.position, 30).gain <= 0) return
    this.play(
      `step-${material(enemy.position, enemy.position.y)}`,
      enemy.position,
      enemy.definition.heavy ? 1.4 : 0.9,
      enemy.definition.heavy ? 0.6 : 0.9,
    )
  }

  private moveSteps(dt: number, scene: Scene) {
    const { position, movement, feetY, alive } = scene.listener
    const before = this.previous
    const moved = before
      ? Math.hypot(position.x - before.x, position.z - before.z)
      : 0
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
    this.play(
      `step-${scene.material(position, feetY)}`,
      null,
      movement.sprinting ? 0.9 : 0.55,
    )
  }

  private breathe({ listener }: Scene) {
    if (!listener.alive) return
    const low = listener.hp < listener.maxHp * LOW_HEALTH
    if (low && this.timers.heart <= 0) {
      this.timers.heart = 0.9
      this.play('heartbeat', null, 0.8)
    }
    if ((low || listener.movement.sprinting) && this.timers.breath <= 0) {
      this.timers.breath = listener.movement.sprinting ? 0.7 : 1.4
      this.play('breath', null, 0.8)
    }
  }

  /** Now and then one of the enemies around makes itself heard. */
  private growl({ enemies, listener }: Scene) {
    if (this.timers.voice > 0 || enemies.length === 0) return
    this.timers.voice = Math.max(0.35, 3 / Math.sqrt(enemies.length))
    const enemy = enemies[Math.floor(this.random() * enemies.length)]
    if (!enemy.alive) return
    const { gain } = hear(listener, enemy.position, 40)
    if (gain > 0) this.utter('voice', enemy)
  }

  /** The own voice of a zombie, or the one of its build for the others. */
  private utter(moment: 'voice' | 'attack' | 'death', enemy: Speaker) {
    const own = `${moment}-${enemy.kind}`
    const shared =
      moment === 'attack' ? 'enemy-attack' : `${moment}-${voiceOf(enemy)}`
    this.play(own in SOUNDS ? own : shared, enemy.position)
  }

  private war() {
    if (this.timers.war > 0) return
    this.timers.war = 2 + this.random() * 5
    this.play(this.random() < 0.55 ? 'artillery' : 'distant-fire')
  }

  private weather(scene: Scene) {
    const { weather, wind, fall, biome, hour, water, flash } = scene
    const wet = weather === 'rain' || weather === 'storm'
    this.loop('wind', 0.15 + wind * 0.85)
    this.loop('rain', wet ? fall : 0)
    this.loop('storm', weather === 'storm' ? wind : 0)
    this.loop('dust', weather === 'dust' ? fall : 0)
    this.loop('snow', weather === 'snow' ? fall : 0)
    this.loop('city', biome === 'city' ? 0.7 : 0)
    this.loop('water', Math.max(0, 1 - water / 18))

    if (flash > 0.6 && this.timers.thunder <= 0) {
      this.timers.thunder = 4
      this.play('thunder')
    }
    if (this.timers.bird > 0) return
    this.timers.bird = 3 + this.random() * 7
    if (wet) return
    const night = hour < 6 || hour > 20
    const pick = this.random()
    if (pick < 0.12) this.play('bell')
    else if (pick < 0.4) this.play('distant-moan')
    else if (night) this.play(pick < 0.55 ? 'owl' : 'cricket')
    else this.play(pick < 0.7 ? 'crow' : 'bird')
  }

  private burn({ sources, listener }: Scene) {
    let fire = 0
    let lava = 0
    for (let i = 0; i < sources.length; i++) {
      const source = sources[i]
      const { gain } = hear(listener, source, 16)
      if (source.kind === 'fire') fire = Math.max(fire, gain)
      else lava = Math.max(lava, gain)
    }
    this.loop('fire', fire)
    this.loop('lava', lava)
    if (fire > 0.05 && this.timers.crackle <= 0) {
      this.timers.crackle = 0.05 + this.random() * 0.3
      this.emit(CRACKLE, fire, 0)
    }
  }

  private ride({ train }: Scene) {
    const { distance, moving } = train
    if (moving && !this.trainMoved && distance < HEARING) {
      this.play('train-horn', null, 1 - distance / HEARING)
    }
    this.trainMoved = moving
    if (moving && distance < 40 && this.timers.wheel <= 0) {
      this.timers.wheel = 0.5
      this.play('train-wheel', null, 1 - distance / 40)
    }
  }

  private listen(events: EventBus) {
    const on = <P>(name: Parameters<EventBus['on']>[0], run: (p: P) => void) =>
      this.unsubscribe.push(events.on<P>(name, run))
    type Weapon = { weaponId: string | null }
    type At = { x: number; y: number; z: number }
    type Body = { position: Position }

    on('weapon-fired', ({ weaponId }: Weapon) => {
      this.last.delete(`shot-${weaponId}`)
      this.play(`shot-${weaponId}`, null, 0.8)
    })
    on('weapon-reload-started', ({ weaponId }: Weapon) =>
      this.play(`reload-${weaponId}`),
    )
    on('weapon-reload-finished', () => this.play('reload-done', null, 0.7))
    on('weapon-empty', () => this.play('weapon-empty'))
    on('weapon-switched', ({ silent }: { silent?: boolean }) => {
      if (!silent) this.play('weapon-switch', null, 0.7)
    })
    on('weapon-dropped', () => this.play('weapon-drop'))
    on('weapon-projectile-impacted', ({ point }: { point: At }) =>
      this.play('impact-metal', point),
    )
    on('surface-hit', (p: At & { material: Material }) =>
      this.play(`impact-${p.material}`, p, 0.9),
    )

    on('player-jumped', () => this.play('jump'))
    on('player-super-jumped', () => this.play('super-jump'))
    on('player-dashed', () => this.play('dash'))
    on(
      'player-landed',
      ({ hard, slamming }: { hard: boolean; slamming: boolean }) => {
        if (slamming) return
        this.play(hard ? 'land-hard' : 'land', null, hard ? 1 : 0.6)
      },
    )
    on('player-slam-impact', () => this.play('slam'))
    on('player-door-breached', () => this.play('door-breach'))
    on('player-interacted', () => this.play('interact', null, 0.6))
    on('player-view-changed', () => this.play('view'))
    on('player-view-error', () => this.play('denied'))
    on('enemy-hurt-player', () => this.play('hurt'))
    on('enemy-hurt-player', ({ enemy }: { enemy?: Speaker }) => {
      if (enemy) this.utter('attack', enemy)
    })

    on('actor-hit', ({ actor }: { actor: Body & { type: string } }) => {
      if (actor.type === 'enemy') this.play('flesh', actor.position)
    })
    on('enemy-dismembered', ({ position }: Body) =>
      this.play('dismember', position),
    )
    on('enemy-spawned', ({ enemy }: { enemy: Speaker }) =>
      this.play(
        'stage' in enemy ? 'boss-spawn' : 'enemy-spawn',
        enemy.position,
      ),
    )
    on('enemy-killed', ({ enemy }: { enemy: Speaker }) =>
      this.utter('death', enemy),
    )
    // Seen by a guest, who does not decide of the deaths.
    on('enemy-fell', ({ enemy }: { enemy: Speaker }) =>
      this.utter('death', enemy),
    )
    on('enemy-orb-fired', ({ orb }: { orb: At }) => this.play('orb-fire', orb))
    on('enemy-orb-impacted', ({ orb }: { orb: At }) =>
      this.play('orb-impact', orb),
    )
    on('boss-stage-changed', () => this.play('boss-stage'))
    on('status-applied', () => this.play('status-on', null, 0.6))
    on('status-removed', () => this.play('status-off', null, 0.6))

    on('explosion', (p: At) => this.play('explosion', p, 1.2))
    on('missile-launched', () => this.play('missile-launch'))
    on('missile-exploded', () => this.play('explosion', null, 1.2, 0.6))
    on('area-levelled', () => this.play('area-levelled'))
    on('glass-broken', ({ box }: { box: readonly number[] }) =>
      this.play('glass-break', { x: box[0], y: box[1], z: box[2] }),
    )
    on('prop-damaged', ({ position }: { position?: Position }) =>
      this.play('prop-hit', position),
    )
    on('prop-destroyed', ({ position }: { position?: Position }) =>
      this.play('prop-break', position),
    )

    on('chest-opened', () => this.play('chest-open'))
    on('pickup-spawned', ({ pickup }: { pickup: At }) =>
      this.play('pickup-spawn', pickup, 0.7),
    )
    on(
      'pickup-removed',
      ({ pickup, collected }: { pickup: At; collected: boolean }) =>
        collected ? this.play('pickup-take') : this.play('pickup-fade', pickup),
    )

    on('wave-started', () => this.play('wave-start'))
    on('wave-cleared', () => this.play('wave-clear'))
    on('mod-applied', () => this.play('mod-pick'))

    on(
      CORE_EVENTS.GAME_STATE_CHANGED,
      ({ state, previousState }: { state: string; previousState: string }) => {
        const playing =
          state === GAME_STATES.PLAYING || state === GAME_STATES.TARGETING
        this.output.setWorldPaused(!playing)
        if (state === GAME_STATES.PAUSED) this.play('pause')
        if (state === GAME_STATES.TARGETING) this.play('targeting-open')
        if (previousState === GAME_STATES.PAUSED && playing) {
          this.play('resume')
        }
        if (previousState === GAME_STATES.MENU && playing) {
          this.play('run-start')
        }
      },
    )
    on('run-ended', ({ victory }: { victory: boolean }) =>
      this.play(victory ? 'victory' : 'defeat'),
    )
  }
}
