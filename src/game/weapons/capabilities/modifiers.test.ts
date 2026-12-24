import { describe, expect, it } from 'vitest'
import {
  BUILTIN_MODIFIERS,
  explosiveRoundModifier,
  pelletFalloffModifier,
  pierceModifier,
} from './modifiers.ts'

function shot(overrides = {}) {
  return { pierce: 0, falloff: null, explosiveRound: null, ...overrides }
}

describe('modifier capabilities', () => {
  it('registers the built-in modifiers by id', () => {
    expect(BUILTIN_MODIFIERS).toEqual({
      'pellet-falloff': pelletFalloffModifier,
      pierce: pierceModifier,
      'explosive-round': explosiveRoundModifier,
    })
  })

  it('configures the pellet falloff on the shot descriptor', () => {
    const target = shot()

    pelletFalloffModifier.apply(target, { maxDistance: 26, minFactor: 0.35 })
    expect(target.falloff).toEqual({ maxDistance: 26, minFactor: 0.35 })

    const defaults = shot()
    pelletFalloffModifier.apply(defaults)
    expect(defaults.falloff).toEqual({ maxDistance: 26, minFactor: 0.35 })
  })

  it('adds pierced targets to the shot', () => {
    const target = shot({ pierce: 1 })

    pierceModifier.apply(target, { count: 2 })
    expect(target.pierce).toBe(3)

    pierceModifier.apply(target)
    expect(target.pierce).toBe(4)
  })

  it('enables explosive rounds for non-melee shots only', () => {
    const ranged = shot()
    explosiveRoundModifier.apply(ranged, {
      radius: 2.4,
      damageFactor: 0.45,
      worldDamage: 3,
    })
    expect(ranged.explosiveRound).toEqual({
      radius: 2.4,
      damageFactor: 0.45,
      worldDamage: 3,
    })

    const melee = shot()
    explosiveRoundModifier.apply(melee, {
      radius: 2.4,
      damageFactor: 0.45,
      worldDamage: 3,
      melee: true,
    })
    expect(melee.explosiveRound).toBeNull()
  })

  it('uses the legacy defaults for explosive rounds', () => {
    const target = shot()
    explosiveRoundModifier.apply(target)
    expect(target.explosiveRound).toEqual({
      radius: 2.4,
      damageFactor: 0.45,
      worldDamage: 3,
    })
  })
})
