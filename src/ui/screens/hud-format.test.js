import { describe, expect, it } from 'vitest'
import { formatAmmo, getHealthTone, toPercent } from './hud-format.js'

describe('formatAmmo', () => {
  it('formats magazine and reserve as current / reserve', () => {
    expect(formatAmmo(30, 120)).toBe('30 / 120')
  })

  it('keeps a zero reserve visible', () => {
    expect(formatAmmo(0, 0)).toBe('0 / 0')
  })
})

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

describe('getHealthTone', () => {
  it('follows the legacy 30 % and 60 % thresholds', () => {
    expect(getHealthTone(29, 100)).toBe('low')
    expect(getHealthTone(30, 100)).toBe('mid')
    expect(getHealthTone(60, 100)).toBe('high')
  })
})
