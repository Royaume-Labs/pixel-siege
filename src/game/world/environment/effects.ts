/*
 * How the liquids, fires and fog of a map live. Pure rules over the seed, the
 * clock and the weather, so two players on one seed see the same.
 */
import { hashSeed } from '../../core/rng.ts'
import { EFFECT_TUNING } from '../../data/volumes.ts'

export interface Spot {
  x: number
  z: number
  /** 0 to 1, its own for each spot. */
  roll: number
}

export interface Fire {
  x: number
  z: number
  age: number
  generation: number
  spread: boolean
}

/**
 * Spots of one `kind` in the cells around a viewer. A cell holds one or none,
 * always the same for a seed.
 */
export function spotsAround(
  seed: string,
  kind: 'puddle' | 'lava' | 'fog',
  x: number,
  z: number,
): Spot[] {
  const { cell, reach, chance } = EFFECT_TUNING[kind]
  const ci = Math.floor(x / cell)
  const cj = Math.floor(z / cell)
  const spots: Spot[] = []
  for (let i = ci - reach; i <= ci + reach; i++) {
    for (let j = cj - reach; j <= cj + reach; j++) {
      const roll = (part: string) =>
        (hashSeed(`${seed}:${kind}:${i}:${j}:${part}`) % 1000) / 1000
      if (roll('here') >= chance) continue
      spots.push({
        x: (i + 0.15 + roll('x') * 0.7) * cell,
        z: (j + 0.15 + roll('z') * 0.7) * cell,
        roll: roll('size'),
      })
    }
  }
  return spots
}

/** Water standing on the ground: rain fills it, a dry sky empties it. */
export function fillPuddles(level: number, rain: number, dt: number) {
  const { fillSeconds, drySeconds } = EFFECT_TUNING.puddle
  const rate = rain > 0 ? rain / fillSeconds : -1 / drySeconds
  return Math.min(1, Math.max(0, level + rate * dt))
}

/** A lava vent flows, then crusts over. `heat` falls from 1 to 0 meanwhile. */
export function lavaAt(time: number, roll: number) {
  const { flowSeconds, coolSeconds } = EFFECT_TUNING.lava
  const cycle = flowSeconds + coolSeconds
  const at = (time + roll * cycle) % cycle
  if (at < flowSeconds) return { id: 'lava-flow' as const, heat: 1 }
  return {
    id: 'lava-crust' as const,
    heat: 1 - (at - flowSeconds) / coolSeconds,
  }
}

/** Fires lit by blasts: they flicker, spread downwind and burn out. */
export class FireField {
  readonly fires: Fire[] = []

  light(x: number, z: number, generation = 0): void {
    if (this.fires.length >= EFFECT_TUNING.fire.max) return
    this.fires.push({ x, z, age: 0, generation, spread: false })
  }

  /**
   * @param wet Share of rain or snow falling, 0 to 1.
   * @param canBurn Whether the ground at a point takes fire.
   */
  step(
    dt: number,
    wind: { x: number; z: number },
    wet: number,
    canBurn: (x: number, z: number) => boolean,
  ): void {
    const tuning = EFFECT_TUNING.fire
    const ageing = dt * (1 + wet * tuning.wetFactor)
    const born: Fire[] = []
    for (const fire of this.fires) {
      fire.age += ageing
      if (fire.spread || fire.age < tuning.spreadAfter || wet > 0) continue
      fire.spread = true
      if (fire.generation + 1 >= tuning.generations) continue
      // Downwind, a little to the side so that the front widens.
      const side = fire.generation % 2 ? 0.6 : -0.6
      const x = fire.x + (wind.x - wind.z * side) * tuning.spreadStep
      const z = fire.z + (wind.z + wind.x * side) * tuning.spreadStep
      if (canBurn(x, z)) born.push({ ...fire, x, z })
    }
    for (let i = this.fires.length - 1; i >= 0; i--) {
      if (this.fires[i].age >= tuning.life) this.fires.splice(i, 1)
    }
    for (const fire of born) this.light(fire.x, fire.z, fire.generation + 1)
  }

  clear(): void {
    this.fires.length = 0
  }
}
