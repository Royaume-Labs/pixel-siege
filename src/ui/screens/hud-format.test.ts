import { describe, expect, it } from 'vitest'
import { toPercent } from '@/ui/screens/hud-format'

describe('toPercent', () => {
  it('returns the filled share of max', () => {
    expect(toPercent(50, 200)).toBe(25)
  })

  it('clamps values outside 0 to max', () => {
    expect(toPercent(-5, 100)).toBe(0)
    expect(toPercent(150, 100)).toBe(100)
  })

  it('returns 0 when max is not positive', () => {
    expect(toPercent(10, 0)).toBe(0)
  })
})
