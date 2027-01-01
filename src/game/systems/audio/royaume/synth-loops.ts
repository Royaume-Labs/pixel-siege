/*
 * The sounds that never end: the wind, fires, water, tubes, cloth, the small
 * lives of the dark. All of one loudness: the mix is made elsewhere.
 */
import { RATE, TAU, wave, between, lowpass, highpass, resonance, wander, fill, drop, endless, level, hiss, grains, strike, bubbles, type Random, type Wave } from "@/game/systems/audio/royaume/waveform"

export const LOOPS = {
  /** What every wind is cut from. */
  air: (r) =>
    endless(
      level(
        fill(wave(13), () => hiss(r)),
        0.25,
      ),
    ),
  fire: (r) => {
    const [roar, breath, sway, lick] = [
      lowpass(210),
      resonance(620, 0.6),
      wander(r, 2.4),
      wander(r, 7),
    ]
    const out = endless(
      fill(wave(9.6), () => {
        const n = hiss(r)

        return roar(n) * (0.5 + sway() * 0.9) + breath(n) * (0.02 + lick() * 0.07)
      }),
    )
    grains(out, r, 95, 0, 9, [1100, 5200], [0.0015, 0.006], () => 1.2)
    grains(out, r, 9, 0, 9, [420, 1100], [0.01, 0.024], () => 1.4)

    return level(out, 0.1)
  },
  fall: (r) => {
    const [deep, mid, spray, a, b, c] = [
      lowpass(260),
      resonance(780, 0.45),
      highpass(2600),
      wander(r, 1.7),
      wander(r, 3.1),
      wander(r, 4.3),
    ]

    return level(
      endless(
        fill(wave(10.6), () => {
          const n = hiss(r)

          return deep(n) * (1.4 + a() * 0.7) + mid(n) * (0.4 + b() * 0.24) + spray(n) * (0.05 + c() * 0.04)
        }),
      ),
      0.1,
    )
  },
  river: (r) => {
    const [deep, mid, a, b] = [
      lowpass(420),
      resonance(900, 0.7),
      wander(r, 0.8),
      wander(r, 2.2),
    ]
    const out = endless(
      fill(wave(11.6), () => {
        const n = hiss(r)

        return deep(n) * (0.4 + a() * 0.8) + mid(n) * (0.04 + b() * 0.16)
      }),
    )

    return level(bubbles(out, r, 16, [380, 1150], 0.12), 0.1)
  },
  fountain: (r) => {
    const [mid, high, a, b] = [
      resonance(1500, 0.6),
      highpass(3200),
      wander(r, 3),
      wander(r, 9),
    ]
    const out = endless(
      fill(wave(8.6), () => {
        const n = hiss(r)

        return mid(n) * (0.2 + a() * 0.16) + high(n) * (0.05 + b() * 0.08)
      }),
    )

    return level(bubbles(out, r, 46, [800, 2700], 0.2), 0.1)
  },
  // A tube that dies: the hum of the mains, that drops out and strikes again. Whole periods: the loop closes by itself.
  neon: (r) => {
    const out = wave(9)
    const gate = new Float32Array(out.length).fill(1)
    for (let at = 0.5; at < 8.4; at += between(r, 0.2, 1.9)) {
      const n = r() < 0.4 ? 3 : 1
      for (let k = 0; k < n; k++) {
        const start = at + k * 0.09
        gate.fill(0.1, start * RATE, (start + between(r, 0.03, 0.07)) * RATE)
        strike(
          out,
          start + 0.075,
          [
            [3350, 0.007, 0.9],
            [5200, 0.004, 0.5],
          ],
          between(r, 0.3, 1),
        )
      }
    }
    const soft = lowpass(400)
    const [dull, body] = [
      lowpass(4200),
      resonance(1900, 1.2),
    ]
    const tube = (t: number, i: number) => {
      const saw = ((t * 100) % 1) * 2 - 1
      const v = dull(saw * 0.5 + Math.sign(Math.sin(TAU * 100 * t)) * 0.2) + body(saw) * 0.7

      return v * soft(gate[i])
    }
    // The filters start as they end: else the loop would tick.
    for (let i = out.length - 0.1 * RATE; i < out.length; i++) tube(i / RATE, i)
    fill(out, tube)

    return level(out, 0.1)
  },
  static: (r) => {
    const [high, low, sway] = [
      highpass(1200),
      lowpass(6500),
      wander(r, 11),
    ]

    return level(endless(fill(wave(6.6), (t) => low(high(hiss(r))) * (0.75 + sway() * 0.35) * (1 + 0.2 * Math.sin(TAU * 50 * t)))), 0.1)
  },
  /** A cloth in the wind: blows of air, each with its flutter. */
  cloth: (r) => {
    const [soft, sway] = [
      resonance(520, 0.6),
      wander(r, 1.3),
    ]
    const out = endless(fill(wave(10.6), () => soft(hiss(r)) * sway() ** 2 * 0.16))
    for (let at = 0.2; at < 9.8; at += between(r, 0.16, 1.5)) {
      const [body, g] = [
        resonance(between(r, 240, 620), 0.8),
        between(r, 0.25, 1),
      ]
      const d = between(r, 0.035, 0.08)
      drop(out, at, 0.5, (t) => body(hiss(r)) * Math.min(1, t / 0.012) * Math.exp(-t / d) * g)
      drop(out, at, 0.3, (t) => Math.sin(TAU * 72 * t) * Math.min(1, t / 0.01) * Math.exp(-t / 0.04) * g * 0.3)
    }

    return level(out, 0.1)
  },
  crickets: (r) => {
    const out = wave(12)
    for (const [f, beat, g] of [
      [4150, 0.92, 1],
      [4520, 1.31, 0.6],
      [3870, 1.73, 0.45],
    ]) {
      for (let at = r() * beat; at < 12; at += beat * between(r, 0.9, 1.2)) {
        if (r() < 0.16) at += 1.4
        for (let k = 0; k < 4; k++) drop(out, at + k * 0.034, 0.022, (t) => Math.sin(TAU * f * t) * Math.sin((t / 0.022) * Math.PI) ** 2 * g)
      }
    }

    return level(out, 0.1)
  },
  flies: (r) => {
    const out = wave(9.6)
    for (const pitch of [172, 214]) {
      const [near, bend, soft, mid] = [
        wander(r, 1.1),
        wander(r, 2.6),
        lowpass(2200),
        resonance(pitch * 3, 1.5),
      ]
      let phase = 0
      fill(out, () => {
        phase = (phase + (pitch * (0.9 + bend() * 0.22)) / RATE) % 1
        const v = phase * 2 - 1

        return (soft(v) * 0.4 + mid(v)) * near() ** 3
      })
    }

    return level(endless(out), 0.1)
  },
} satisfies Record<string, (r: Random) => Wave>
