import { describe, expect, it } from 'vitest'
import { CHARACTER_BODIES, DEFAULT_CHARACTER_BODY } from './character-bodies.ts'
import { expectDeeplyFrozen } from './frozen.test-helper.ts'

describe('CHARACTER_BODIES', () => {
  it('offers a male and a female body, male by default', () => {
    expect(Object.keys(CHARACTER_BODIES)).toEqual(['male', 'female'])
    for (const [id, body] of Object.entries(CHARACTER_BODIES)) {
      expect(body.id).toBe(id)
      expect(body.label).not.toBe('')
    }
    expect(DEFAULT_CHARACTER_BODY).toBe('male')
    expectDeeplyFrozen(CHARACTER_BODIES)
  })
})
