import { describe, expect, it } from 'vitest'
import { atmosphereAt, DAY_SECONDS } from './atmosphere.ts'

describe('atmosphereAt', () => {
  it('is the same for the same seed and time', () => {
    expect(atmosphereAt('A', 'city', 1234)).toEqual(
      atmosphereAt('A', 'city', 1234),
    )
  })

  it('goes through day and night, warmer by day', () => {
    const noon = atmosphereAt('A', 'plain', DAY_SECONDS / 8, {
      weather: 'clear',
    })
    const night = atmosphereAt('A', 'plain', (DAY_SECONDS * 5) / 8, {
      weather: 'clear',
    })
    expect(noon.sun).toBeGreaterThan(0.9)
    expect(night.sun).toBeLessThan(-0.9)
    expect(noon.temperature).toBeGreaterThan(night.temperature)
  })

  it('only strikes lightning in a storm', () => {
    const flashes = (weather: 'storm' | 'rain') =>
      Array.from({ length: 200 }, (_, i) =>
        atmosphereAt('A', 'city', i * 0.6, { weather }),
      ).filter((sky) => sky.flash > 0).length
    expect(flashes('storm')).toBeGreaterThan(0)
    expect(flashes('rain')).toBe(0)
  })
})
