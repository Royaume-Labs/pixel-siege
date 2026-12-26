import { describe, expect, it } from 'vitest'
import { atmosphereAt, DAY_SECONDS } from './atmosphere.ts'

describe('atmosphereAt', () => {
  it('starts by night and goes through a whole day', () => {
    expect(atmosphereAt(0).sun).toBeLessThan(-0.9)
    const hours = Array.from(
      { length: 24 },
      (_, i) => atmosphereAt((i / 24) * DAY_SECONDS).hour,
    )
    expect(new Set(hours.map(Math.round)).size).toBeGreaterThanOrEqual(24)
    expect(atmosphereAt(DAY_SECONDS).hour).toBeCloseTo(atmosphereAt(0).hour)
  })

  it('can be held at an hour', () => {
    expect(atmosphereAt(1234, 12)).toEqual({ hour: 12, sun: 1 })
  })
})
