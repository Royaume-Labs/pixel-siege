/*
 * Every sound of the kingdom by its name, as a waveform computed once from noise,
 * pulses and resonances: the catalogue of the sounds that end (`synth-strikes.ts`)
 * and of those that do not (`synth-loops.ts`). Pure arithmetic: the engine turns
 * them into buffers.
 */
import { fill, hiss, level, lowpass, wave, type Random, type Recipe, type Wave } from "@/game/systems/audio/royaume/waveform"
import { LOOPS } from "@/game/systems/audio/royaume/synth-loops"
import { STRIKES } from "@/game/systems/audio/royaume/synth-strikes"
import { seeded } from "@/game/world/royaume/noise"

export { RATE } from "@/game/systems/audio/royaume/waveform"

export type Strike = keyof typeof STRIKES
export type Loop = keyof typeof LOOPS

/** The tail of a hall, one ear at a time: noise that dies, and loses its brightness first. */
export const hall = (r: Random, seconds: number) => {
  const [bright, dull] = [
    lowpass(4200),
    lowpass(1100),
  ]

  return level(
    fill(wave(seconds), (t) => {
      const n = hiss(r)

      return (bright(n) * Math.exp((-t * 9) / seconds) + dull(n) * 1.6 * Math.exp((-t * 6.5) / seconds)) * Math.min(1, t / 0.012)
    }),
  )
}

/** Every sound by its name: those that last and those one waits for the end of. */
const RECIPES: Readonly<Record<string, Recipe>> = { ...LOOPS, ...STRIKES }
const waves = new Map<string, Wave>()

/** The waveform of a name, the same for every listener. Computed the first time it is asked for. */
export const waveOf = (name: string) => {
  const known = waves.get(name)
  if (known) return known
  const seed = [...name].reduce((n, c) => n * 31 + c.charCodeAt(0), 7)
  const made = RECIPES[name](seeded(seed))
  waves.set(name, made)

  return made
}

/** Computes them all, in about a second: to call behind a loading screen. */
export const prepareSounds = () => {
  for (const name of Object.keys(RECIPES)) waveOf(name)
}
