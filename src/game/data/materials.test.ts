import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  atmosphereAt,
  WEATHER_SECONDS,
} from '../world/environment/atmosphere.ts'
import { MATERIALS } from './materials.ts'

describe('materials', () => {
  it('each have an existing texture set and a state', () => {
    for (const [id, { textures, states }] of Object.entries(MATERIALS)) {
      for (const name of textures) {
        const file = `public/assets/textures/${name}.png`
        expect([file, existsSync(file)]).toEqual([file, true])
      }
      expect(Object.keys(states).length, id).toBeGreaterThan(0)
    }
  })

  it('gives falling weather its levels', () => {
    const at = (weather: 'clear' | 'rain' | 'storm', slot: number) =>
      atmosphereAt('LEVELS', 'city', slot * WEATHER_SECONDS + 60, { weather })
    const rain = new Set(
      Array.from({ length: 30 }, (_, slot) => at('rain', slot).level),
    )
    expect(rain).toEqual(new Set(['light', 'heavy']))
    expect(at('storm', 0).level).toBe('storm')
    expect(at('clear', 0).level).toBeNull()
    expect(at('storm', 3).fall).toBeGreaterThan(1)
  })
})
