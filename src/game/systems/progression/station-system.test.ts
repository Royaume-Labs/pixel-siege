import { describe, expect, it } from 'vitest'

import { StationSystem, type StationWorld } from './station-system.ts'

const world = (free: (x: number, z: number) => boolean): StationWorld => ({
  heightAt: () => 0,
  spawnManager: { isFreeSpot: free },
})

describe('the stations', () => {
  it('stands three apart in front of the player, then takes them away', () => {
    const system = new StationSystem()
    system.deploy(
      world(() => true),
      { x: 0, z: 0 },
      0,
    )

    expect(system.stations.map(({ kind }) => kind)).toEqual([
      'supply',
      'workbench',
      'armory',
    ])
    expect(system.stations[0]).toMatchObject({ z: -8 })
    expect(system.near({ x: 0, z: -6 }, 0)?.kind).toBe('supply')
    system.clear()
    expect(system.near({ x: 0, z: -6 }, 0)).toBeNull()
  })

  it('keeps out of what is taken', () => {
    const system = new StationSystem()
    system.deploy(
      world((_, z) => z > 0),
      { x: 0, z: 0 },
      0,
    )

    expect(system.stations.length).toBe(3)
    for (const { z } of system.stations) expect(z).toBeGreaterThan(0)
  })
})
