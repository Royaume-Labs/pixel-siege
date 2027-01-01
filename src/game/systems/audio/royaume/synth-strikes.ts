/*
 * The sounds one waits for the end of: the dead, the creaks, the treads, the glass,
 * iron and oak. They peak at one.
 */
import { RATE, TAU, wave, between, lowpass, highpass, resonance, wander, fill, drop, level, hiss, grains, strike, type Random, type Filter, type Recipe } from "@/game/systems/audio/royaume/waveform"

/** Matter that sticks and slips: pulses, from `f0` to `f1` a second, ringing through its resonances. */
const creak = (r: Random, seconds: number, f0: number, f1: number, modes: readonly number[], q: number) => {
  const out = wave(seconds)
  const rings = modes.map((hz, i) => [resonance(hz, q), 1 / (1 + i * 0.35)] as const)
  const sway = wander(r, 5)
  let phase = 1
  let jerk = 1

  return level(
    fill(out, (t) => {
      const u = t / seconds
      phase += ((f0 + (f1 - f0) * Math.sin(u * 2.6)) * (0.65 + sway() * 0.7)) / RATE
      let pulse = 0
      if (phase >= 1) {
        phase -= 1
        jerk = 0.5 + r() * 0.5
        pulse = 30 * jerk
      }
      const v = pulse + hiss(r) * 0.35 * jerk
      const body = Math.min(1, t / 0.08) * Math.min(1, (seconds - t) / (seconds * 0.45)) ** 1.5

      return rings.reduce((sum, [ring, g]) => sum + ring(v) * g, 0) * body
    }),
  )
}

/** A dead throat: a rough and wandering pulse through the shape of a mouth that opens and shuts. */
const groan = (r: Random, seconds: number, pitch: number) => {
  const mouths = [
    [430, 780, 2300],
    [640, 1080, 2450],
  ].map((f) => f.map((hz, i) => resonance(hz, 5 + i * 2)))
  const [sway, rough, open] = [
    wander(r, 3.2),
    wander(r, 34),
    wander(r, 1.4),
  ]
  const [breath, soft, thin] = [
    resonance(1300, 0.8),
    lowpass(2400),
    highpass(260),
  ]
  let phase = 0

  return level(
    fill(wave(seconds), (t) => {
      const u = t / seconds
      phase += (pitch * (1.12 - 0.34 * u + (sway() - 0.5) * 0.2) * (0.9 + rough() * 0.2)) / RATE
      if (phase >= 1) phase -= 1
      const air = hiss(r)
      const throat = thin(soft((phase < 0.4 ? Math.sin((phase / 0.4) * Math.PI) ** 2 : 0) * 2 - 0.4 + air * 0.16))
      const o = open()
      const say = (f: Filter[]) => f[0](throat) * 1.2 + f[1](throat) * 0.8 + f[2](throat) * 0.25
      const [a, b] = [
        say(mouths[0]),
        say(mouths[1]),
      ]

      return (a * (1 - o) + b * o + breath(air) * 0.1) * Math.min(1, u / 0.18) * Math.min(1, (1 - u) / 0.4) * (0.75 + rough() * 0.25)
    }),
  )
}

/** Three caws, each one torn from the throat and falling. */
const crow = (r: Random, pitch: number) => {
  const out = wave(1.7)
  for (let k = 0; k < 3; k++) {
    const [low, high] = [
      resonance(1150, 3),
      resonance(1900, 4),
    ]
    const rough = wander(r, 90)
    let phase = 0
    drop(out, 0.02 + k * between(r, 0.48, 0.54), 0.34, (t) => {
      const u = t / 0.34
      phase = (phase + (pitch * (1.1 - u * 0.25) * (0.86 + rough() * 0.28)) / RATE) % 1
      const v = phase * 2 - 1 + hiss(r) * 0.6

      return (low(v) + high(v) * 0.7) * Math.min(1, u / 0.12) * Math.min(1, (1 - u) / 0.45) * (1 - k * 0.14)
    })
  }

  return level(out)
}

interface Tread {
  heel: readonly (readonly [number, number, number])[]
  click: number
  grit: number
  hz: [number, number]
  long: number
}
const TREADS: Record<"grass" | "stone" | "asphalt" | "wood" | "tile", Tread> = {
  grass: {
    heel: [[84, 0.024, 0.2]],
    click: 0.1,
    grit: 40,
    hz: [1100, 4200],
    long: 0.16,
  },
  stone: {
    heel: [
      [132, 0.018, 0.4],
      [310, 0.012, 0.3],
      [870, 0.006, 0.2],
    ],
    click: 0.6,
    grit: 9,
    hz: [2200, 5200],
    long: 0.1,
  },
  asphalt: {
    heel: [
      [104, 0.02, 0.36],
      [230, 0.012, 0.25],
    ],
    click: 0.3,
    grit: 18,
    hz: [1300, 3600],
    long: 0.12,
  },
  wood: {
    heel: [
      [112, 0.035, 0.4],
      [187, 0.05, 0.5],
      [342, 0.035, 0.45],
      [610, 0.022, 0.3],
    ],
    click: 0.26,
    grit: 3,
    hz: [900, 2400],
    long: 0.08,
  },
  tile: {
    heel: [
      [146, 0.016, 0.3],
      [1460, 0.012, 0.12],
      [2350, 0.01, 0.1],
    ],
    click: 0.75,
    grit: 5,
    hz: [3000, 6800],
    long: 0.09,
  },
}

/** The heel, then the sole, then what rolls under it. */
const tread = (r: Random, { heel, click, grit, hz, long }: Tread) => {
  const out = wave(0.34)
  const toe = between(r, 0.06, 0.085)
  for (const [at, g] of [
    [0.002, 1],
    [toe, 0.42],
  ]) {
    const pitch = between(r, 0.92, 1.08)
    strike(
      out,
      at,
      heel.map(([f, d, s]) => [f * pitch, d, s] as const),
      g,
    )
    const tone = resonance((hz[0] + hz[1]) / 2, 0.7)
    drop(out, at, 0.05, (t) => tone(hiss(r)) * Math.exp(-t / 0.005) * click * 2.2 * g * Math.min(1, t / 0.0008))
  }
  grains(out, r, grit, 0.004, 0.02 + long, hz, [0.002, 0.007], (u) => 1.5 * (1 - u * 0.7))

  return level(out)
}

/** Iron on iron, again and again: the links of a chain, or the slats of a shutter. */
const rattle = (r: Random, seconds: number, beat: number, modes: readonly number[], ring: number, hum: number) => {
  const out = wave(seconds)
  for (let at = 0.05; at < seconds - 0.35; at += beat * between(r, 0.75, 1.25))
    strike(
      out,
      at,
      modes.map((hz, i) => [hz * between(r, 0.88, 1.12), ring / (1 + i * 0.4), 1 / (1 + i * 0.5)] as const),
      between(r, 0.4, 1),
    )
  const [low, sway] = [
    lowpass(hum),
    wander(r, 6),
  ]
  fill(out, (t) => low(hiss(r)) * 3 * (0.5 + sway() * 0.5) * Math.min(1, t / 0.15) * Math.min(1, (seconds - t) / 0.4))
  strike(out, seconds - 0.33, [
    [64, 0.06, 2.4],
    [171, 0.05, 1.2],
    [420, 0.03, 0.6],
  ])

  return level(out)
}

/** Three takes of each tread, so that no two steps in a row are the same: `grass0` to `tile2`. Each is seeded by its name. */
const treads = () => {
  const { grass, stone, asphalt, wood, tile } = TREADS
  const take =
    (of: Tread): Recipe =>
    (r) =>
      tread(r, of)

  return {
    grass0: take(grass),
    grass1: take(grass),
    grass2: take(grass),
    stone0: take(stone),
    stone1: take(stone),
    stone2: take(stone),
    asphalt0: take(asphalt),
    asphalt1: take(asphalt),
    asphalt2: take(asphalt),
    wood0: take(wood),
    wood1: take(wood),
    wood2: take(wood),
    tile0: take(tile),
    tile1: take(tile),
    tile2: take(tile),
  }
}

/** The sounds one waits for the end of. They peak at one. */
export const STRIKES = {
  groanA: (r) => groan(r, 2.5, 88),
  groanB: (r) => groan(r, 1.7, 112),
  groanC: (r) => groan(r, 3.2, 71),
  crowA: (r) => crow(r, 560),
  crowB: (r) => crow(r, 640),
  // A church bell: hum, prime, minor third, fifth, octave, and what shimmers above. Pairs that beat.
  bell: (r) => {
    const out = wave(8)
    const f = 196
    strike(
      out,
      0.005,
      (
        [
          [0.5, 2.4, 0.55],
          [1, 1.7, 0.7],
          [1.004, 1.7, 0.4],
          [1.19, 1.3, 0.6],
          [1.5, 0.8, 0.28],
          [2, 1, 0.7],
          [2.006, 1, 0.35],
          [2.51, 0.5, 0.25],
          [3.01, 0.42, 0.22],
          [4.1, 0.25, 0.14],
        ] as const
      ).map(([k, d, g]) => [f * k, d, g] as const),
    )
    const tone = resonance(900, 1)
    drop(out, 0.005, 0.1, (t) => tone(hiss(r)) * Math.exp(-t / 0.012) * 0.7)

    return level(out)
  },
  creakWoodA: (r) => creak(r, 1.2, 14, 44, [410, 760, 1340, 2150], 14),
  creakWoodB: (r) => creak(r, 0.8, 30, 17, [350, 690, 1180, 1900], 16),
  creakMetalA: (r) => creak(r, 1.9, 60, 128, [312, 742, 1190, 1874, 2920], 42),
  creakMetalB: (r) => creak(r, 1.4, 96, 52, [268, 655, 1033, 1650, 2480], 48),
  glassA: (r) => glass(r, 40),
  glassB: (r) => glass(r, 54),
  // The latch, the hinge, then the leaf that meets its stop.
  door: (r) => {
    const out = wave(0.95)
    strike(out, 0.004, [
      [820, 0.012, 0.5],
      [2100, 0.008, 0.35],
      [190, 0.02, 0.5],
    ])
    const hinge = creak(r, 0.5, 26, 52, [520, 930, 1610], 13)
    drop(out, 0.05, 0.499, (t) => hinge[Math.floor(t * RATE)] * 0.34)
    strike(out, 0.47, [
      [83, 0.05, 1],
      [146, 0.045, 0.6],
      [330, 0.025, 0.3],
    ])

    return level(out)
  },
  shutter: (r) => rattle(r, 2.4, 0.055, [640, 1130, 1840, 2700], 0.02, 260),
  chain: (r) => rattle(r, 3.4, 0.12, [1240, 2130, 3320, 4600], 0.045, 150),
  oak: (r) => {
    const out = rattle(r, 4.7, 0.62, [94, 212, 380], 0.05, 110)
    for (const at of [0.1, 1.6, 3]) {
      const hinge = creak(r, 1.5, 9, 24, [180, 330, 610, 1050], 12)
      drop(out, at, 1.49, (t) => hinge[Math.floor(t * RATE)] * 0.6)
    }

    return level(out)
  },
  slam: (r) => {
    const out = wave(1.3)
    strike(out, 0.003, [
      [52, 0.16, 1.2],
      [81, 0.12, 0.9],
      [167, 0.08, 0.6],
      [413, 0.07, 0.24],
      [702, 0.09, 0.16],
      [1180, 0.07, 0.1],
    ])
    const low = lowpass(900)
    drop(out, 0.003, 0.5, (t) => low(hiss(r)) * Math.exp(-t / 0.05) * 5)
    grains(out, r, 16, 0.06, 0.5, [900, 2600], [0.004, 0.012], (u) => 0.4 * (1 - u))

    return level(out)
  },
  // The crack, the blow in the chest, and the air that closes behind.
  shot: (r) => {
    const [body, tail] = [
      lowpass(1900),
      lowpass(520),
    ]

    return level(
      fill(wave(1.1), (t) => {
        const n = hiss(r)
        const blow = Math.sin(TAU * (46 * t + 5.4 * (1 - Math.exp(-t / 0.028)))) * Math.exp(-t / 0.075)

        return (
          Math.tanh((n * Math.exp(-t / 0.007) * 0.9 + body(n) * Math.exp(-t / 0.045) * 2.6 + blow * 1.1 + tail(n) * Math.exp(-t / 0.2) * 1.3) * 1.5) *
          Math.min(1, t / 0.0004)
        )
      }),
    )
  },
  land: (r) => {
    const out = wave(0.5)
    strike(out, 0.002, [
      [66, 0.05, 0.7],
      [118, 0.04, 0.6],
      [240, 0.02, 0.3],
    ])
    grains(out, r, 14, 0.004, 0.16, [700, 2600], [0.004, 0.012], (u) => 1.2 * (1 - u))

    return level(out)
  },
  ...treads(),
} satisfies Record<string, Recipe>

/** The pane gives way, then its pieces ring on the floor. */
const glass = (r: Random, pieces: number) => {
  const out = wave(1.5)
  const bright = highpass(2200)
  drop(out, 0.001, 0.4, (t) => bright(hiss(r)) * (Math.exp(-t / 0.018) + 0.22 * Math.exp(-t / 0.08)) * 0.9)
  strike(out, 0.001, [[240, 0.02, 0.4]])
  for (let k = 0; k < pieces; k++) {
    const late = k < pieces * 0.35
    const [at, f] = [late ? between(r, 0, 0.05) : between(r, 0.1, 0.95) ** 1.2, between(r, 2100, 7200)]
    strike(
      out,
      at,
      [
        [f, between(r, 0.012, 0.05), 1],
        [f * 1.53, 0.012, 0.5],
      ],
      (0.05 + r() ** 2 * 0.24) * (1 - at * 0.6),
    )
  }

  return level(out)
}
