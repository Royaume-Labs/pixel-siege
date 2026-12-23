import { describe, expect, it } from 'vitest'
import { randomSeed } from './random-seed.js'

describe('randomSeed', () => {
  it('joins a seed word and a three-digit number', () => {
    expect(randomSeed(() => 0)).toBe('ROYAUME-100')
    expect(randomSeed(() => 0.999999)).toBe('ZGEK-999')
  })
})
