/* The bricks of the synthesis recipes: layers, sounds and their types. */

export type SoundBus = "effects" | "ambience" | "interface" | "music"

export type Wave = "noise" | "sine" | "square" | "sawtooth" | "triangle"

export interface SoundLayer {
  wave: Wave
  /** Hz at the start, then at the end; for noise, the filter cutoff. */
  from: number
  to: number
  /** Seconds. */
  duration: number
  delay: number
  attack: number
  gain: number
  filter: "lowpass" | "highpass" | "bandpass"
  q: number
}

export interface SoundDefinition {
  bus: SoundBus
  layers: readonly SoundLayer[]
  /** Random pitch spread, so a repeated sound does not tire. */
  jitter: number
  /** Recording played instead of the layers once it is loaded. */
  sample?: string
  /** What its recording goes through before it is heard: the mark of an attachment on the sound of its weapon. */
  through?: Through
}

/** What the recording of a sound goes through: a filter, a share of its gain, a share of its length. */
export interface Through {
  filter: "lowpass" | "highpass"
  /** Hz. */
  cutoff: number
  q: number
  /** Share of the gain. */
  gain: number
  /** Share of the length: under 1, the sound dies down sooner. */
  decay: number
}

export interface LoopDefinition {
  bus: SoundBus
  wave: Wave
  frequency: number
  filter: SoundLayer["filter"]
  q: number
  gain: number
  /** Swell per second and its depth, in `[0, 1]`. */
  rate: number
  depth: number
}

export type Extra = Partial<Pick<SoundLayer, "delay" | "attack" | "gain" | "filter" | "q">>

export const layer = (wave: Wave, from: number, to: number, duration: number, extra: Extra = {}): SoundLayer => {
  return { wave, from, to, duration, delay: 0, attack: 0.003, gain: 0.5, filter: "lowpass", q: 0.8, ...extra }
}

export const noise = (from: number, to: number, duration: number, extra?: Extra) => layer("noise", from, to, duration, extra)

export const sine = (from: number, to: number, duration: number, extra?: Extra) => layer("sine", from, to, duration, extra)

export const square = (from: number, to: number, duration: number, extra?: Extra) => layer("square", from, to, duration, { gain: 0.2, ...extra })

export const saw = (from: number, to: number, duration: number, extra?: Extra) => layer("sawtooth", from, to, duration, { gain: 0.25, ...extra })

export const tri = (from: number, to: number, duration: number, extra?: Extra) => layer("triangle", from, to, duration, extra)

/** A metallic or wooden click, `delay` seconds in. */
export const click = (pitch: number, delay: number, gain = 0.35) =>
  noise(pitch, pitch * 0.8, 0.05, {
    delay,
    // A narrow band keeps little of the noise: made up for here.
    gain: gain * 2.2,
    filter: "bandpass",
    q: 2.5,
  })

/** A melody of short notes. */
export const notes = (pitches: readonly number[], step: number, wave: Wave = "square") =>
  pitches.map((pitch, index) => layer(wave, pitch, pitch, step * 1.4, { delay: index * step, gain: 0.18 }))

export const sound = (
  layers: readonly SoundLayer[],
  {
    bus = "effects",
    jitter = 0.06,
  }: {
    bus?: SoundBus
    jitter?: number
  } = {},
): SoundDefinition => {
  return { bus, layers, jitter }
}

export const ui = (layers: readonly SoundLayer[]) => sound(layers, { bus: "interface", jitter: 0 })
