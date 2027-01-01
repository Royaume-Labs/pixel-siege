/*
 * The arithmetic of a waveform, shared by every sound: filters and resonances, a
 * wave filled sample by sample, grains and struck partials, the levels and the laps
 * that make a sound loop without a seam. Pure arithmetic, no audio device.
 */
export const RATE = 32000

export type Random = () => number
export type Wave = Float32Array<ArrayBuffer>
export type Filter = (v: number) => number
/** How a sound is made: from its own stream of chance, a waveform. */
export type Recipe = (r: Random) => Wave

export const TAU = Math.PI * 2
export const wave = (seconds: number): Wave => new Float32Array(Math.round(seconds * RATE))
export const between = (r: Random, a: number, b: number) => a + r() * (b - a)

export const lowpass = (hz: number): Filter => {
  const k = 1 - Math.exp((-TAU * hz) / RATE)
  let [a, b] = [0, 0]

  return (v) => {
    a += (v - a) * k
    b += (a - b) * k

    return b
  }
}

export const highpass = (hz: number): Filter => {
  const low = lowpass(hz)

  return (v) => v - low(v)
}

/** A resonance: one at its own pitch, less and less away from it. */
export const resonance = (hz: number, q: number): Filter => {
  const w = (TAU * hz) / RATE
  const alpha = Math.sin(w) / (2 * q)
  const [b, a1, a2] = [alpha / (1 + alpha), (-2 * Math.cos(w)) / (1 + alpha), (1 - alpha) / (1 + alpha)]
  let [x1, x2, y1, y2] = [0, 0, 0, 0]

  return (v) => {
    const y = b * (v - x2) - a1 * y1 - a2 * y2
    x2 = x1
    x1 = v
    y2 = y1
    y1 = y

    return y
  }
}

/** A slow and smooth wander between 0 and 1, `hz` turns a second. */
export const wander = (r: Random, hz: number): (() => number) => {
  let [from, to, t] = [
    r(),
    r(),
    0,
  ]

  return () => {
    t += hz / RATE
    if (t >= 1) [from, to, t] = [to, r(), t - 1]

    return from + (to - from) * t * t * (3 - 2 * t)
  }
}

export const fill = (out: Wave, sample: (t: number, i: number) => number) => {
  for (let i = 0; i < out.length; i++) out[i] += sample(i / RATE, i)

  return out
}

/** Adds a short sound that starts at `at` and lasts `seconds`; what passes the end comes back at the start. */
export const drop = (out: Wave, at: number, seconds: number, sample: (t: number) => number) => {
  const start = Math.floor(at * RATE)
  for (let i = 0; i < seconds * RATE; i++) out[(start + i) % out.length] += sample(i / RATE)
}

/** Lays the end of a sound over its start, with equal power, and cuts it there. */
export const endless = (long: Wave, lap = 0.6): Wave => {
  const n = Math.round(lap * RATE)
  const out = long.slice(0, long.length - n)
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * (Math.PI / 2)
    out[i] = long[i] * Math.sin(a) + long[out.length + i] * Math.cos(a)
  }

  return out
}

/** Brings a sound to a peak of one, or to a loudness for those that last. No click at its ends. */
export const level = (out: Wave, rms?: number) => {
  let [peak, sum] = [1e-9, 0]
  for (const v of out) {
    peak = Math.max(peak, Math.abs(v))
    sum += v * v
  }
  const gain = rms ? rms / Math.sqrt(sum / out.length) : 1 / peak
  for (let i = 0; i < out.length; i++) out[i] *= gain
  if (!rms) for (let i = 0; i < 0.006 * RATE; i++) out[out.length - 1 - i] *= i / (0.006 * RATE)

  return out
}

export const hiss = (r: Random) => r() * 2 - 1

/** Grains of noise: gravel, straw, splinters of fire. */
export const grains = (
  out: Wave,
  r: Random,
  count: number,
  from: number,
  to: number,
  hz: [number, number],
  decay: [number, number],
  loud: (t: number) => number,
) => {
  for (let k = 0; k < count; k++) {
    const [at, tone, d] = [
      between(r, from, to),
      resonance(between(r, ...hz), 1.6),
      between(r, ...decay),
    ]
    const g = loud((at - from) / (to - from)) * (0.15 + r() ** 3)
    drop(out, at, d * 7, (t) => tone(hiss(r)) * Math.exp(-t / d) * g * Math.min(1, t / 0.0006))
  }
}

/** Struck matter: a few partials that die, each at its own pace. `[hz, seconds, strength]` */
export const strike = (out: Wave, at: number, partials: readonly (readonly [number, number, number])[], gain = 1) => {
  const start = Math.floor(at * RATE)
  for (const [hz, d, g] of partials) {
    // A point that turns and shrinks: far cheaper than a sine and an exponential for each sample.
    const shrink = Math.exp(-1 / (d * RATE))
    const [c, s] = [Math.cos((TAU * hz) / RATE) * shrink, Math.sin((TAU * hz) / RATE) * shrink]
    let [x, y] = [g * gain, 0]
    for (let i = start; i < Math.min(out.length, start + d * 7 * RATE); i++) {
      out[i] += y * Math.min(1, (i - start) / (0.001 * RATE))
      const turned = x * c - y * s
      y = x * s + y * c
      x = turned
    }
  }
}

/** Bubbles: each one a short chirp that rises. */
export const bubbles = (out: Wave, r: Random, rate: number, hz: [number, number], gain: number) => {
  const seconds = out.length / RATE
  for (let k = 0; k < rate * seconds; k++) {
    const [f, d, g] = [
      between(r, ...hz),
      between(r, 0.008, 0.03),
      gain * r() ** 2,
    ]
    drop(out, r() * seconds, d * 6, (t) => Math.sin(TAU * f * (t + t * t * 5)) * Math.exp(-t / d) * g * Math.min(1, t / 0.002))
  }

  return out
}
