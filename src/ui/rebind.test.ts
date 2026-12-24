import { describe, expect, it } from 'vitest'
import { DEFAULT_BINDINGS } from '../shared/constants/controls.ts'
import { rebind } from './rebind.ts'

describe('rebind', () => {
  it('moves a key from its former action', () => {
    const bindings = rebind(DEFAULT_BINDINGS, 'jump', 0, 'KeyR')

    expect(bindings.jump).toEqual(['KeyR'])
    expect(bindings.reload).toEqual([])
  })

  it('adds a second key and clears one', () => {
    const added = rebind(DEFAULT_BINDINGS, 'jump', 1, 'Mouse3')

    expect(added.jump).toEqual(['Space', 'Mouse3'])
    expect(rebind(added, 'jump', 0, null).jump).toEqual(['Mouse3'])
  })
})
