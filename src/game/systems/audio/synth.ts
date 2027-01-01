/*
 * WebAudio synthesis of the recipes of `data/sounds.ts`. The only file that
 * talks to the audio device; the game runs without it in Node.
 */
import { LOOPS, SOUNDS, type LoopDefinition, type LoopId, type SoundBus, type SoundDefinition } from "@/game/data/sounds"
import type { MapAudioOutput } from "@/game/systems/audio/map-sounds"

/** Volumes of the player, 0 to 100. */
export interface AudioMix {
  master: number
  effects: number
  ambience: number
  music: number
  interface: number
  muted: boolean
}

export const DEFAULT_MIX: Readonly<AudioMix> = Object.freeze({ master: 80, effects: 80, ambience: 60, music: 60, interface: 80, muted: false })

/** What the audio system needs from a sound output. */
export interface SoundOutput {
  play(sound: SoundDefinition, gain: number, pan: number, rate: number): void
  /**
   * Queue a bar of music after the one playing. Refused while enough of it is
   * already waiting: the caller offers the same bar again later.
   */
  queueMusic(bar: SoundDefinition, seconds: number): boolean
  /**
   * Loop the recording of a track, `null` for none. `false` while there is no
   * recording to hear: the caller then writes the music bar by bar.
   */
  score?(url: string | null): boolean
  /** Fade the music out and hold it where it is, or bring it back. */
  holdMusic?(held: boolean): void
  /** Set the level of a continuous bed, 0 to 1. */
  setLoop(id: LoopId, level: number): void
  setMix(mix: AudioMix): void
  /** Silence the world (effects and ambience), not the menus and music. */
  setWorldPaused(paused: boolean): void
  /** The context of the game and one of its buses, for the sound of a map: it then follows the volumes of the player. `null` without a device. */
  mapOutput?(bus: SoundBus): MapAudioOutput | null
  dispose(): void
}

/** Layers that may sound at once; further ones are dropped. */
const MAX_VOICES = 96
const NOISE_SECONDS = 2
/** Seconds a level takes to settle. */
const GLIDE = 0.15
/** Seconds of music scheduled ahead: a slow frame leaves no hole. */
const MUSIC_AHEAD = 0.25
/** Seconds of silence an MP3 loop carries on each side of what repeats. */
const PRELOADED = [
  ...new Set([...Object.values(SOUNDS).flatMap(({ sample }) => sample ?? []), ...Object.values(LOOPS).flatMap((bed: LoopDefinition) => bed.sample ?? [])]),
]
const LOOP_EDGE = 0.5
/** Seconds a score takes to give way to the next. */
const CROSSFADE = 0.8
/** Seconds the music takes to die down when held, and to come back. */
const HOLD_FADE = 1.2
const RELEASE_FADE = 0.6

export class Synth implements SoundOutput {
  private context: BaseAudioContext | null = null
  private noise: AudioBuffer | null = null
  private master: GainNode | null = null
  private readonly buses = new Map<SoundBus, GainNode>()
  private readonly loops = new Map<LoopId, GainNode>()
  private mix: AudioMix = DEFAULT_MIX
  private paused = false
  private voices = 0
  /** Time of the audio clock at which the next bar of music starts. */
  private nextBar = 0
  /** Recordings by address; `null` while on the way or lost. */
  private readonly recordings = new Map<string, AudioBuffer | null>()
  private playing: {
    url: string
    source: AudioBufferSourceNode
    level: GainNode
    /** Second of the recording heard at `at` on the audio clock. */
    from: number
    at: number
  } | null = null
  /** Between the music bus and the master: silent while the music is held. */
  private hold: GainNode | null = null
  private held: { until: number } | null = null
  private readonly create: () => BaseAudioContext | null

  constructor(create: () => BaseAudioContext | null = () => (typeof AudioContext === "function" ? new AudioContext() : null)) {
    this.create = create
  }

  play(sound: SoundDefinition, gain: number, pan: number, rate: number) {
    const context = this.ready()

    if (!context) return
    if (this.paused && sound.bus !== "interface") return

    let out: AudioNode = this.buses.get(sound.bus)!

    if (pan !== 0) {
      const panner = context.createStereoPanner()
      panner.pan.value = pan
      panner.connect(out)
      out = panner
    }

    const recording = sound.sample ? this.recording(sound.sample) : null

    if (!recording) {
      this.schedule(context, sound, context.currentTime, gain, rate, out)
      return
    }
    if (this.voices >= MAX_VOICES) return

    const source = context.createBufferSource()
    source.buffer = recording
    source.playbackRate.value = rate
    const level = context.createGain()
    level.gain.value = gain
    const through = sound.through

    if (through) {
      // The mark of an attachment on the recording: a filter, less gain, a shorter decay.
      const filter = context.createBiquadFilter()
      filter.type = through.filter
      filter.frequency.value = through.cutoff
      filter.Q.value = through.q
      level.gain.value = gain * through.gain
      source.connect(filter).connect(level)

      if (through.decay < 1) {
        const now = context.currentTime
        level.gain.setValueAtTime(gain * through.gain, now)
        level.gain.exponentialRampToValueAtTime(Math.max(0.001, gain * through.gain * 0.02), now + (recording.duration / rate) * through.decay)
      }
    } else {
      source.connect(level)
    }

    level.connect(out)
    this.voices++
    source.onended = () => {
      this.voices--
      level.disconnect()
    }
    source.start()
  }

  score(url: string | null) {
    // Nothing is opened just to stay silent.
    if (!url && !this.playing) return false

    const context = this.ready()

    if (!context) return false

    const recording = url ? this.recording(url) : null

    if (this.playing?.url === url) return true
    // A change of track waits for the music to come back.
    if (this.held) return this.playing !== null

    const now = context.currentTime

    if (this.playing) {
      const { source, level } = this.playing
      level.gain.setTargetAtTime(0, now, CROSSFADE / 3)
      source.stop(now + CROSSFADE)
      this.playing = null
    }

    if (!url || !recording) return false

    const level = context.createGain()
    level.gain.setValueAtTime(0, now)
    level.gain.linearRampToValueAtTime(1, now + CROSSFADE)
    level.connect(this.buses.get("music")!)
    const source = loopOf(context, recording)
    source.connect(level)
    source.start(0, LOOP_EDGE)
    this.playing = { url, source, level, from: LOOP_EDGE, at: now }
    return true
  }

  holdMusic(held: boolean) {
    if (held === (this.held !== null)) return

    const context = this.context
    const hold = this.hold

    if (!context || !hold) return

    const now = context.currentTime
    const level = hold.gain.value
    hold.gain.cancelScheduledValues(now)
    hold.gain.setValueAtTime(level, now)

    if (held) {
      hold.gain.linearRampToValueAtTime(0, now + HOLD_FADE)
      this.held = { until: now + HOLD_FADE }
      this.playing?.source.stop(now + HOLD_FADE)
      return
    }

    hold.gain.linearRampToValueAtTime(1, now + RELEASE_FADE)
    const { until } = this.held!
    this.held = null

    if (!this.playing) return
    // A stopped source cannot start again: a new one takes up where it left.
    const { source, level: out, from, at } = this.playing
    const recording = source.buffer!
    const span = recording.duration - 2 * LOOP_EDGE
    const heard = Math.max(0, Math.min(now, until) - at)
    const offset = LOOP_EDGE + ((from - LOOP_EDGE + heard) % span)
    source.stop(now)
    const next = loopOf(context, recording)
    next.connect(out)
    next.start(0, offset)
    this.playing = { ...this.playing, source: next, from: offset, at: now }
  }

  /** A recording once it has arrived; asking for it starts the download. */
  private recording(url: string): AudioBuffer | null {
    const known = this.recordings.get(url)

    if (known !== undefined) return known

    this.recordings.set(url, null)
    const context = this.context

    if (!context || typeof fetch !== "function" || !context.decodeAudioData) {
      return null
    }

    void fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`${response.status} ${url}`)

        return response.arrayBuffer()
      })
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => this.recordings.set(url, buffer))
      // Lost: the synthesized version stays.
      .catch((error: unknown) => console.warn(error))
    return null
  }

  queueMusic(bar: SoundDefinition, seconds: number) {
    const context = this.ready()

    if (!context) return false

    const now = context.currentTime

    if (this.nextBar > now + MUSIC_AHEAD) return false

    const start = Math.max(this.nextBar, now + 0.05)
    this.schedule(context, bar, start, 1, 1, this.buses.get("music")!)
    this.nextBar = start + seconds
    return true
  }

  private schedule(context: BaseAudioContext, sound: SoundDefinition, now: number, gain: number, rate: number, out: AudioNode) {
    // A bar is written ahead of time: it does not take from the effects.
    const counted = sound.bus !== "music"

    for (const layer of sound.layers) {
      if (counted && this.voices >= MAX_VOICES) return

      const start = now + layer.delay
      const end = start + layer.duration
      const envelope = context.createGain()
      envelope.gain.setValueAtTime(0.0001, start)
      envelope.gain.linearRampToValueAtTime(layer.gain * gain, start + layer.attack)
      envelope.gain.exponentialRampToValueAtTime(0.0001, end)
      envelope.connect(out)
      const filter = context.createBiquadFilter()
      filter.type = layer.filter
      filter.Q.value = layer.q
      filter.connect(envelope)
      let source: AudioScheduledSourceNode

      if (layer.wave === "noise") {
        const buffer = context.createBufferSource()
        buffer.buffer = this.noise
        buffer.loop = true
        buffer.playbackRate.value = rate
        sweep(filter.frequency, layer.from * rate, layer.to * rate, start, end)
        source = buffer
      } else {
        const oscillator = context.createOscillator()
        oscillator.type = layer.wave
        sweep(oscillator.frequency, layer.from * rate, layer.to * rate, start, end)
        filter.frequency.value = layer.filter === "highpass" ? layer.to / 2 : 12000
        source = oscillator
      }

      source.connect(filter)
      if (counted) this.voices++
      source.onended = () => {
        if (counted) this.voices--
        source.disconnect()
        filter.disconnect()
        envelope.disconnect()
      }
      source.start(start)
      source.stop(end)
    }
  }

  setLoop(id: LoopId, level: number) {
    // A silent bed is not built.
    if (level <= 0 && !this.loops.has(id)) return

    const context = this.ready()

    if (!context) return

    const node = this.loops.get(id) ?? this.startLoop(context, id)
    node.gain.setTargetAtTime(level * LOOPS[id].gain, context.currentTime, GLIDE)
  }

  setMix(mix: AudioMix) {
    this.mix = mix
    this.applyMix()
  }

  setWorldPaused(paused: boolean) {
    this.paused = paused
    this.applyMix()
  }

  mapOutput(bus: SoundBus): MapAudioOutput | null {
    const context = this.ready()
    const output = context ? this.buses.get(bus) : undefined

    return context && output ? { context, output } : null
  }

  dispose() {
    if (this.context instanceof AudioContext) void this.context.close()
    this.context = null
    this.nextBar = 0
    this.loops.clear()
    this.buses.clear()
    this.recordings.clear()
    this.playing = null
    this.hold = null
    this.held = null
  }

  /** The device opens at the first sound; browsers resume it after a click. */
  private ready(): BaseAudioContext | null {
    if (this.context) {
      if (this.context.state === "suspended") {
        void (this.context as AudioContext).resume?.()
      }

      return this.context
    }

    const context = this.create()

    if (!context) return null

    this.context = context
    const limiter = context.createDynamicsCompressor()
    limiter.connect(context.destination)
    this.master = context.createGain()
    this.master.connect(limiter)

    for (const bus of ["effects", "ambience", "interface", "music"] as const) {
      const node = context.createGain()
      this.buses.set(bus, node)
      if (bus !== "music") node.connect(this.master)
    }

    this.hold = context.createGain()
    this.buses.get("music")!.connect(this.hold)
    this.hold.connect(this.master)

    for (const url of PRELOADED) this.recording(url)

    this.noise = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate)
    const samples = this.noise.getChannelData(0)
    // A fixed pseudo-random sequence: the gameplay RNG stays untouched.
    let state = 1

    for (let i = 0; i < samples.length; i++) {
      state = (state * 48271) % 2147483647
      samples[i] = (state / 2147483647) * 2 - 1
    }

    this.applyMix()
    return context
  }

  private applyMix() {
    if (!this.master) return

    const { muted, master } = this.mix
    this.master.gain.value = muted ? 0 : master / 100

    for (const [bus, node] of this.buses) {
      const silent = this.paused && (bus === "effects" || bus === "ambience")
      node.gain.value = silent ? 0 : this.mix[bus] / 100
    }
  }

  private startLoop(context: BaseAudioContext, id: LoopId): GainNode {
    const { wave, frequency, filter, q, rate, depth, bus, sample }: LoopDefinition = LOOPS[id]
    const level = context.createGain()
    level.gain.value = 0
    level.connect(this.buses.get(bus)!)
    const recording = sample ? this.recording(sample) : null

    if (recording) {
      const source = loopOf(context, recording)
      source.connect(level)
      source.start(0, LOOP_EDGE)
      this.loops.set(id, level)
      return level
    }

    const swell = context.createGain()
    swell.gain.value = 1 - depth / 2
    swell.connect(level)

    if (rate > 0) {
      const lfo = context.createOscillator()
      lfo.frequency.value = rate
      const amount = context.createGain()
      amount.gain.value = depth / 2
      lfo.connect(amount).connect(swell.gain)
      lfo.start()
    }

    const node = context.createBiquadFilter()
    node.type = filter
    node.frequency.value = frequency
    node.Q.value = q
    node.connect(swell)

    if (wave === "noise") {
      const source = context.createBufferSource()
      source.buffer = this.noise
      source.loop = true
      source.connect(node)
      source.start()
    } else {
      const source = context.createOscillator()
      source.type = wave
      source.frequency.value = frequency
      source.connect(node)
      source.start()
    }

    this.loops.set(id, level)
    return level
  }
}

const loopOf = (context: BaseAudioContext, recording: AudioBuffer) => {
  const source = context.createBufferSource()
  source.buffer = recording
  source.loop = true
  source.loopStart = LOOP_EDGE
  source.loopEnd = recording.duration - LOOP_EDGE
  return source
}

const sweep = (param: AudioParam, from: number, to: number, start: number, end: number) => {
  param.setValueAtTime(from, start)
  param.exponentialRampToValueAtTime(to, end)
}
