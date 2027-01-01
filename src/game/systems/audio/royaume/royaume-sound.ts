/*
 * The sound of the kingdom by night, all of it synthesised: the wind, what sounds
 * around the ear, and what happens. The game computes every sound behind its
 * loading screen, builds one of these on its own audio context and one of its
 * buses, starts it once the browser lets sound out, calls `update` and `walk`
 * at each frame, and `play` for an event.
 */
import { Gait, SOURCES, airAt, carried, echoOf, findWater, loudness, pickSources, surfaceAt, throughWalls, type Point, type Source, type Surface } from "@/game/systems/audio/royaume/places"
import { NAVE, OUTSIDE, roomAt } from "@/game/world/royaume/rooms"
import { RATE, hall, waveOf, type Loop, type Strike } from "@/game/systems/audio/royaume/synth"
import { PLACED } from "@/game/world/royaume/models"
import { GROWTH } from "@/game/world/royaume/nature"
import { noise, seeded, smoothstep } from "@/game/world/royaume/noise"

export type SoundEvent = "glass" | "door" | "gate" | "slam" | "shot" | "step" | "land" | "groan" | "crow" | "bell" | "wood" | "metal"

/** `near` and `reach` as in `CARRY`; `echo` is what goes to the hall, `dull` the brightest it stays, in hertz. */
interface Manner {
  from: readonly Strike[]
  gain: number
  near: number
  reach: number
  echo: number
  dull?: number
}
const MANNERS: Record<Exclude<SoundEvent, "step">, Manner> = {
  glass: {
    from: ["glassA", "glassB"],
    gain: 0.2,
    near: 9,
    reach: 120,
    echo: 0.5,
  },
  door: {
    from: ["door"],
    gain: 0.13,
    near: 4,
    reach: 45,
    echo: 0.5,
  },
  gate: {
    from: ["shutter", "chain", "oak"],
    gain: 0.17,
    near: 7,
    reach: 120,
    echo: 0.5,
  },
  slam: {
    from: ["slam"],
    gain: 0.32,
    near: 9,
    reach: 220,
    echo: 0.9,
  },
  shot: {
    from: ["shot"],
    gain: 0.5,
    near: 6,
    reach: 400,
    echo: 0.8,
  },
  land: {
    from: ["land"],
    gain: 0.22,
    near: 3,
    reach: 24,
    echo: 0.3,
  },
  groan: {
    from: ["groanA", "groanB", "groanC"],
    gain: 0.13,
    near: 45,
    reach: 260,
    echo: 1.5,
    dull: 1500,
  },
  crow: {
    from: ["crowA", "crowB"],
    gain: 0.17,
    near: 26,
    reach: 170,
    echo: 1,
    dull: 3200,
  },
  bell: {
    from: ["bell"],
    gain: 0.11,
    near: 150,
    reach: 1400,
    echo: 1.3,
    dull: 1500,
  },
  wood: {
    from: ["creakWoodA", "creakWoodB"],
    gain: 0.16,
    near: 9,
    reach: 60,
    echo: 0.6,
  },
  metal: {
    from: ["creakMetalA", "creakMetalB"],
    gain: 0.08,
    near: 9,
    reach: 80,
    echo: 0.9,
  },
}
const STEP: Manner = {
  from: [],
  gain: 0.13,
  near: 2.5,
  reach: 28,
  echo: 0.35,
}
/** Three of each tread, so that no two steps in a row are the same. */
const TREADS: Record<Surface, readonly Strike[]> = {
  grass: ["grass0", "grass1", "grass2"],
  stone: ["stone0", "stone1", "stone2"],
  asphalt: ["asphalt0", "asphalt1", "asphalt2"],
  wood: ["wood0", "wood1", "wood2"],
  tile: ["tile0", "tile1", "tile2"],
}

/** What creaks when the wind blows. */
const TIMBER = PLACED.filter((p) => /^(shop|house|stall|cart|manor|market|gazebo|barricade|city-homes|well|watchtower)/.test(p.model))
const IRON = PLACED.filter((p) =>
  /^(wreck|bus|hangar|container|water-tower|radio-mast|shelter|fuel|sign|pole|factory|floodlight|city-garage|helicopter|truck)/.test(p.model),
)
const PERCHES = GROWTH.filter((g) => g.kind !== "rock")
/** Where the bell rings from; the middle of the map if it had no chapel. */
const BELFRY = PLACED.find((p) => p.model === "chapel") ?? { x: 0, y: 0, z: 0 }

/** Sources heard at once, short sounds heard at once, seconds between two looks at the place. */
const VOICES = 9
const STRUCK = 28
const TICK = 0.1
/** Sources all have a loudness of 0.1: what brings them to their place in the mix. */
const AROUND = 0.42
/** The compressor lifts what it holds by a fixed amount; this gives it back, and leaves room for the game. */
const TRIM = 0.72

/** One band of the wind, and the whole of what lasts. */
interface Band {
  gain: AudioParam
  hz: AudioParam
  pan: AudioParam
}
interface Mix {
  master: GainNode
  bus: GainNode
  echo: GainNode
  wet: AudioParam
  left: Band
  right: Band
  leaves: Band
  whistle: Band
  second: Band
  rumble: Band
}
interface Voice {
  source: Source
  node: AudioBufferSourceNode
  filter: BiquadFilterNode
  gain: GainNode
  pan: StereoPannerNode
}

export class RoyaumeSound {
  readonly #ctx: BaseAudioContext
  readonly #output: AudioNode
  readonly #random = seeded(1789)
  readonly #buffers = new Map<Strike | Loop, AudioBuffer>()
  readonly #ear = { x: 0, y: 0, z: 0 }
  readonly #gait = new Gait()
  readonly #river: Source = { kind: "river", x: 0, y: 0, z: 0, gain: 1, room: OUTSIDE }
  readonly #bank: readonly Source[] = [this.#river, ...SOURCES]
  readonly #voices = new Map<Source, Voice>()
  readonly #struck = new Set<AudioBufferSourceNode>()
  /** Every node that lives as long as the sound does. */
  readonly #rig: AudioNode[] = []
  /** The bands of the wind, which have to be stopped as well as unplugged. */
  readonly #winds: AudioBufferSourceNode[] = []
  #mix: Mix | null = null
  #turn = 0
  #room = OUTSIDE
  #time = 0
  #ticks = 0
  #volume = 1
  /** When each rare sound comes next, in seconds of `#time`. */
  readonly #next = { groan: 9, crow: 21, bell: 38, wood: 5, metal: 13 }

  /** Strokes the bell still owes. */
  #tolls = 0

  /** `output`: a bus of the game, so that the map follows the volumes of the player; its destination otherwise. */
  constructor(ctx: BaseAudioContext, output: AudioNode = ctx.destination) {
    this.#ctx = ctx
    this.#output = output
  }

  get volume() {
    return this.#volume
  }

  /** From 0 to 1. */
  set volume(v: number) {
    this.#volume = Math.min(1, Math.max(0, v))
    this.#mix?.master.gain.setTargetAtTime(this.#volume * TRIM, this.#ctx.currentTime, 0.08)
  }

  /** What sounds now: for the tests and the curious. */
  get playing() {
    return {
      sources: [...this.#voices.keys()].map((s) => s.kind),
      struck: this.#struck.size,
      room: this.#room,
    }
  }

  start() {
    this.#mix ??= this.#build()
  }

  /** `turn` as `rotation.y`: 0 looks north, a quarter of a circle looks west. */
  update(dt: number, at: Point, turn: number) {
    if (!this.#mix) return
    this.#ear.x = at.x
    this.#ear.y = at.y
    this.#ear.z = at.z
    this.#turn = turn
    this.#time += dt
    if (this.#time < this.#ticks * TICK) return
    this.#ticks = Math.floor(this.#time / TICK) + 1
    this.#blow(this.#mix)
    if (this.#ticks % 3 === 0) this.#listen(this.#mix.bus)
    this.#chance()
    for (const v of this.#voices.values()) this.#place(v, 0.12)
  }

  /** Where the feet of the player are: their steps and landings follow. */
  walk(dt: number, x: number, y: number, z: number, standing: boolean) {
    const done = this.#gait.step(dt, x, y, z, standing)
    if (!done) return
    if (done.what === "land") this.play("land", { x, y, z }, Math.min(1.6, 0.5 + done.fall * 0.3))
    this.play("step", { x, y, z })
  }

  play(what: SoundEvent, at: Point & { style?: number }, strength = 1) {
    if (what === "step") {
      const tread = TREADS[surfaceAt(at.x, at.y, at.z)][Math.floor(this.#random() * 3)]

      return this.#strike(tread, STEP, at, strength * (0.8 + this.#random() * 0.3), 0.94 + this.#random() * 0.12)
    }
    const manner = MANNERS[what]
    const { from } = manner
    const pick = what === "gate" ? from[at.style ?? 0] : from[Math.floor(this.#random() * from.length)]
    // A shutter is light and a gate of oak is not.
    const pace = what === "slam" ? [1.35, 1, 0.72][at.style ?? 1] : what === "gate" || what === "bell" ? 1 : 0.94 + this.#random() * 0.12
    this.#strike(pick, manner, at, strength, pace)
  }

  dispose() {
    for (const v of this.#voices.values()) this.#release(v, 0)
    for (const n of this.#struck) n.stop()
    for (const n of this.#winds) n.stop()
    for (const n of this.#rig) n.disconnect()
    this.#rig.length = 0
    this.#winds.length = 0
    this.#buffers.clear()
    this.#mix = null
  }

  #buffer(name: Strike | Loop) {
    const known = this.#buffers.get(name)
    if (known) return known
    const data = waveOf(name)
    const buffer = this.#ctx.createBuffer(1, data.length, RATE)
    buffer.copyToChannel(data, 0)
    this.#buffers.set(name, buffer)

    return buffer
  }

  #keep<T extends AudioNode>(node: T, ...to: AudioNode[]) {
    for (const t of to) node.connect(t)
    this.#rig.push(node)

    return node
  }

  #build(): Mix {
    const ctx = this.#ctx
    const now = ctx.currentTime
    const gain = (value: number, ...to: AudioNode[]) => {
      const g = this.#keep(ctx.createGain(), ...to)
      g.gain.value = value

      return g
    }
    const master = gain(0, this.#output)
    master.gain.setTargetAtTime(this.#volume * TRIM, now, 0.7)
    const press = this.#keep(ctx.createDynamicsCompressor(), master)
    press.threshold.value = -16
    press.knee.value = 12
    press.ratio.value = 8
    press.attack.value = 0.002
    press.release.value = 0.18
    const bus = gain(1, press)

    // The hall: one long room, that each place lets in more or less.
    const wet = gain(0.12, bus)
    const room = this.#keep(ctx.createConvolver(), wet)
    const tail = ctx.createBuffer(2, RATE * 2.2, RATE)
    for (const ear of [0, 1]) tail.copyToChannel(hall(seeded(40 + ear), 2.2), ear)
    room.buffer = this.#suit(tail)
    const echo = gain(1, room)

    // The wind: bands cut from one long noise, each read from another place.
    const air = this.#buffer("air")
    const band = (type: BiquadFilterType, hz: number, q: number, side: number, offset: number): Band => {
      const pan = this.#keep(ctx.createStereoPanner(), bus)
      pan.pan.value = side
      const g = gain(0, pan)
      const filter = this.#keep(ctx.createBiquadFilter(), g)
      filter.type = type
      filter.frequency.value = hz
      filter.Q.value = q
      const node = this.#keep(ctx.createBufferSource(), filter)
      node.buffer = air
      node.loop = true
      node.start(now, offset)
      this.#winds.push(node)

      return { gain: g.gain, hz: filter.frequency, pan: pan.pan }
    }

    return {
      master,
      bus,
      echo,
      wet: wet.gain,
      left: band("lowpass", 240, 0.4, -0.75, 0.3),
      right: band("lowpass", 240, 0.4, 0.75, 5.1),
      leaves: band("bandpass", 1100, 0.5, 0, 8.7),
      whistle: band("bandpass", 620, 16, -0.45, 2.2),
      second: band("bandpass", 930, 20, 0.5, 10.4),
      rumble: band("lowpass", 62, 0.9, 0, 7.3),
    }
  }

  /** A convolver only takes a buffer at the rate of its context. */
  #suit(tail: AudioBuffer) {
    const rate = this.#ctx.sampleRate
    const n = Math.floor((tail.length * rate) / RATE)
    const out = this.#ctx.createBuffer(2, n, rate)
    for (const ear of [0, 1]) {
      const from = tail.getChannelData(ear)
      const to = out.getChannelData(ear)
      for (let i = 0; i < n; i++) {
        const k = (i * RATE) / rate
        const a = Math.floor(k)
        to[i] = from[a] + ((from[a + 1] ?? 0) - from[a]) * (k - a)
      }
    }

    return out
  }

  /** How hard it blows, 0 to 1: long swells with shorter ones on them, and calms between. */
  #gust(late = 0) {
    const t = this.#time - late

    return smoothstep(0.24, 0.74, noise(t * 0.085, 3.7) * 0.72 + noise(t * 0.29, 9.1) * 0.28)
  }

  #blow(mix: Mix) {
    const { x, y, z } = this.#ear
    this.#room = roomAt(x, y, z)
    const { high, walls } = airAt(x, y, z)
    const now = this.#ctx.currentTime
    const inside = this.#room !== OUTSIDE
    const vast = this.#room === NAVE
    const g = this.#gust()
    const to = (p: AudioParam, v: number, slow = 0.35) => p.setTargetAtTime(v, now, slow)
    const flutter = noise(this.#time * 1.7, 21) - 0.5
    // The gust goes across the head: one ear has it before the other.
    for (const [b, late] of [
      [mix.left, 0],
      [mix.right, 0.7],
    ] as const) {
      const s = this.#gust(late)
      to(b.gain, (0.08 + s * 0.52) * (0.72 + high * 0.6) * (1 - walls * 0.35) * (inside ? 0.42 : 1))
      to(b.hz, inside ? 130 + s * 90 : 230 + s * (430 + high * 420) + flutter * 110)
    }
    to(mix.leaves.gain, inside ? 0.002 : (0.03 + g * g * 0.13) * (0.6 + high * 0.9) * (1 - walls * 0.4))
    to(mix.leaves.hz, 800 + g * 900 + high * 500)
    to(mix.leaves.pan, flutter * 0.8)
    // It whistles where it is pressed: between two ramparts, up high, under a door.
    const squeeze = inside ? (vast ? 0.3 : 0.16) : Math.min(1, walls * 1.15 + high * 0.22)
    to(mix.whistle.gain, squeeze * smoothstep(0.3, 0.95, g) * 0.24)
    to(mix.whistle.hz, 430 + g * 420 + flutter * 130 + high * 90, 0.5)
    to(mix.second.gain, squeeze * smoothstep(0.55, 1, g) * 0.14)
    to(mix.second.hz, 700 + g * 640 - flutter * 170, 0.6)
    to(mix.rumble.gain, (0.2 + noise(this.#time * 0.045, 55) * 0.5) * (inside ? 0.7 : 1), 1.2)
    to(mix.wet, echoOf(this.#room) * 0.8, 0.5)
  }

  /** Gives a voice to the sources that matter now, and takes it from the others. */
  #listen(bus: AudioNode) {
    const r = this.#river
    r.gain = findWater(this.#ear, r, 60) ? 1 : 0
    const wanted = pickSources(this.#bank, this.#ear, this.#room, VOICES, this.#voices)
    for (const [s, v] of this.#voices) {
      if (wanted.includes(s)) continue
      this.#voices.delete(s)
      this.#release(v, 0.5)
    }
    for (const s of wanted) {
      if (this.#voices.has(s)) continue
      const v = this.#voice(s, bus)
      this.#voices.set(s, v)
      this.#place(v, 0.4)
    }
  }

  #voice(source: Source, bus: AudioNode): Voice {
    const ctx = this.#ctx
    const [node, filter, gain, pan] = [
      ctx.createBufferSource(),
      ctx.createBiquadFilter(),
      ctx.createGain(),
      ctx.createStereoPanner(),
    ]
    node.buffer = this.#buffer(source.kind)
    node.loop = true
    // Two fires side by side do not crackle together.
    node.playbackRate.value = source.kind === "neon" ? 1 : 0.94 + this.#random() * 0.12
    gain.gain.value = 0
    node.connect(filter).connect(gain).connect(pan).connect(bus)
    node.start(ctx.currentTime, this.#random() * node.buffer.duration)

    return { source, node, filter, gain, pan }
  }

  #release({ node, filter, gain, pan }: Voice, fade: number) {
    const now = this.#ctx.currentTime
    gain.gain.setTargetAtTime(0, now, fade / 5)
    node.onended = () => [node, filter, gain, pan].forEach((n) => n.disconnect())
    node.stop(now + fade)
  }

  /** Strength, side and brightness of a point as the ear has them. */
  #heardFrom(at: Point, room: number) {
    const [dx, dy, dz] = [at.x - this.#ear.x, at.y - this.#ear.y, at.z - this.#ear.z]
    const d = Math.hypot(dx, dy, dz)
    const right = dx * Math.cos(this.#turn) - dz * Math.sin(this.#turn)
    // What is behind is a little duller.
    const front = (-dx * Math.sin(this.#turn) - dz * Math.cos(this.#turn)) / Math.max(1, d)
    const wall = throughWalls(this.#room, room)

    return {
      d,
      pan: (right / Math.max(2.5, d)) * 0.65,
      wall,
      hz: (wall < 1 ? 520 + wall * 700 : 15000 * Math.exp(-d / 75) + 500) * (front < 0 ? 1 + front * 0.35 : 1),
    }
  }

  #place({ source, filter, gain, pan }: Voice, slow: number) {
    const now = this.#ctx.currentTime
    const h = this.#heardFrom(source, source.room)
    // The same gust moves the cloth and fans the fire.
    const wind = source.kind === "cloth" ? 0.15 + this.#gust() * 1.1 : source.kind === "fire" ? 0.85 + this.#gust() * 0.3 : 1
    gain.gain.setTargetAtTime(loudness(source, this.#ear) * h.wall * wind * AROUND, now, slow)
    filter.frequency.setTargetAtTime(h.hz, now, slow)
    pan.pan.setTargetAtTime(h.pan, now, slow)
  }

  #strike(name: Strike, m: Manner, at: Point, strength: number, pace: number) {
    const mix = this.#mix
    if (!mix || this.#struck.size >= STRUCK) return
    const h = this.#heardFrom(at, roomAt(at.x, at.y + 0.5, at.z))
    const loud = m.gain * strength * h.wall * carried(h.d, m.near, m.reach)
    if (loud < 0.0015) return
    const ctx = this.#ctx
    const [node, filter, gain, pan, send] = [
      ctx.createBufferSource(),
      ctx.createBiquadFilter(),
      ctx.createGain(),
      ctx.createStereoPanner(),
      ctx.createGain(),
    ]
    node.buffer = this.#buffer(name)
    node.playbackRate.value = pace
    filter.frequency.value = Math.min(m.dull ?? 16000, h.hz)
    gain.gain.value = loud
    pan.pan.value = h.pan
    // The hall answers as loud from afar as from near by.
    send.gain.value = m.echo * Math.min(3, Math.sqrt(Math.max(1, h.d / m.near)))
    node.connect(filter).connect(gain).connect(pan).connect(mix.bus)
    gain.connect(send).connect(mix.echo)
    this.#struck.add(node)
    node.onended = () => {
      this.#struck.delete(node)
      for (const n of [node, filter, gain, pan, send]) n.disconnect()
    }
    node.start()
  }

  /** The rare sounds: a groan far off, a crow, the bell, and what creaks in the gusts. */
  #chance() {
    const { x, y, z } = this.#ear
    const r = this.#random
    const due = (what: "groan" | "crow" | "wood" | "metal", least: number, more: number) => {
      if (this.#time < this.#next[what]) return false
      this.#next[what] = this.#time + least + r() * more

      return true
    }
    const some = (list: readonly Point[], reach: number) => {
      const near = list.filter((p) => Math.hypot(p.x - x, p.z - z) < reach)

      return near.length ? near[Math.floor(r() * near.length)] : null
    }
    if (due("groan", 14, 34)) {
      const [a, d] = [r() * 6.283, 55 + r() * 85]
      this.play("groan", { x: x + Math.sin(a) * d, y, z: z + Math.cos(a) * d }, 0.7 + r() * 0.5)
    }
    if (due("crow", 25, 55)) {
      const tree = some(PERCHES, 130)
      if (tree) this.play("crow", { x: tree.x, y: tree.y + 7, z: tree.z })
    }
    if (this.#time >= this.#next.bell) {
      this.#tolls ||= 2 + Math.floor(r() * 3)
      this.play("bell", { x: BELFRY.x, y: BELFRY.y + 15, z: BELFRY.z })
      this.#next.bell = this.#time + (--this.#tolls ? 3.4 + r() * 0.2 : 95 + r() * 120)
    }
    // Nothing creaks in still air.
    if (this.#gust() < 0.45) return
    for (const [what, list, least] of [
      ["wood", TIMBER, 6],
      ["metal", IRON, 9],
    ] as const) {
      if (!due(what, least, 16)) continue
      const thing = some(list, 45)
      if (thing) this.play(what, { x: thing.x, y: thing.y + 2.5, z: thing.z }, 0.6 + r() * 0.6)
    }
  }
}
