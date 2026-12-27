import { describe, expect, it } from 'vitest'
import { isFacing } from '@/shared/utils/is-facing'

describe('isFacing', () => {
  it('designates what is ahead or at the feet, not what is behind', () => {
    expect(isFacing(0, 0, -3)).toBe(true)
    expect(isFacing(0, 0, 3)).toBe(false)
    expect(isFacing(0, 0, 0.5)).toBe(true)
    expect(isFacing(undefined, 0, 3)).toBe(true)
  })
})
