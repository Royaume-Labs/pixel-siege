import { describe, expect, it } from 'vitest'
import { LOOT_CONTAINERS } from '@/game/data/loot-containers'
import { LootContainer } from '@/game/systems/progression/loot-container'

describe('LootContainer', () => {
  it('goes through every state in order, once', () => {
    const container = new LootContainer(LOOT_CONTAINERS.chest)
    expect(container.empty()).toBe(false)
    expect(container.open(true)).toBe(true)
    expect(container.state).toBe('opening')
    expect(container.open(true)).toBe(false)
    container.update(LOOT_CONTAINERS.chest.openSeconds / 2)
    expect(container.state).toBe('opening')
    container.update(LOOT_CONTAINERS.chest.openSeconds)
    expect(container.state).toBe('open')
    expect(container.empty()).toBe(false)
    container.update(LOOT_CONTAINERS.chest.revealSeconds)
    expect(container.empty()).toBe(true)
    expect(container.state).toBe('emptied')
    expect(container.open(true)).toBe(false)
  })

  it('opens at once without an animation', () => {
    const container = new LootContainer(LOOT_CONTAINERS.chest)
    container.open(false)
    expect(container.state).toBe('open')
  })
})
