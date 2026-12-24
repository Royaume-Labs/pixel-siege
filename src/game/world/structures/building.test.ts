import { describe, expect, it } from 'vitest'

import { ENTRANCE_STATES, STRUCTURE_CATEGORIES } from '../world-constants.ts'
import { Building } from './building.ts'

function createConfig(overrides: object = {}) {
  return {
    id: 'building-1',
    definitionId: 'house',
    position: { x: 10, z: -4 },
    dimensions: { width: 12, height: 3.8, depth: 9 },
    colliders: [{ kind: 'wall', alive: true, solid: true }],
    wallThickness: 0.55,
    modules: [
      { kind: 'wall', side: 'N', position: { x: 0, y: 0, z: -4.5 } },
      { kind: 'roof', position: { x: 0, y: 3.8, z: 0 } },
    ],
    openings: [
      { side: 'S', start: 2, end: 4.3, type: 'door', height: 2.45 },
      { side: 'N', start: 1.5, end: 3.2, type: 'window', sill: 1, head: 2.2 },
      { side: 'E', start: 3, end: 5, type: 'door', height: 2.45 },
      { side: 'W', start: 0.5, end: 2.5, type: 'gap' },
    ],
    structural: { loadBearing: true, wallThickness: 0.55 },
    interior: { hasFloor: true },
    exterior: { roof: 'flat' },
    ...overrides,
  }
}

function createBuilding(overrides: object = {}) {
  return new Building(createConfig(overrides))
}

/** `position` is free module data, outside the `BuildingModule` fields. */
function positionOf(module: object) {
  return (module as { position?: object }).position
}

describe('Building', () => {
  it('is a building structure exposing the shared structure contract', () => {
    const building = createBuilding()

    expect(building).toBeInstanceOf(Building)
    expect(building.category).toBe(STRUCTURE_CATEGORIES.BUILDING)
    expect(building.definitionId).toBe('house')
    expect(building.type).toBe('house')
    expect(building.position).toEqual({ x: 10, y: 0, z: -4 })
    expect(building.dimensions).toEqual({ width: 12, height: 3.8, depth: 9 })
    expect(building.footprint).toEqual({ width: 12, depth: 9 })
    expect(building.isAlive).toBe(true)
  })

  it('applies the building configuration defaults', () => {
    const building = createBuilding({
      wallThickness: undefined,
      modules: undefined,
      openings: undefined,
      structural: undefined,
      interior: undefined,
      exterior: undefined,
    })

    expect(building.wallThickness).toBe(0.5)
    expect(building.modules).toEqual([])
    expect(building.openings).toEqual([])
    expect(building.structural).toEqual({})
    expect(building.interior).toBeNull()
    expect(building.exterior).toBeNull()
    expect(building.entrances).toEqual([])
  })

  it('exposes frozen, deeply cloned modules and data records', () => {
    const config = createConfig()
    const building = new Building(config)

    expect(building.wallThickness).toBe(0.55)
    expect(building.modules).toEqual(config.modules)
    expect(building.modules).not.toBe(config.modules)
    expect(building.modules[0]).not.toBe(config.modules[0])
    expect(positionOf(building.modules[0])).not.toBe(config.modules[0].position)
    expect(building.structural).toEqual({
      loadBearing: true,
      wallThickness: 0.55,
    })
    expect(building.interior).toEqual({ hasFloor: true })
    expect(building.exterior).toEqual({ roof: 'flat' })

    for (const value of [
      building.modules,
      building.modules[0],
      positionOf(building.modules[0]),
      building.openings,
      building.openings[0],
      building.structural,
      building.interior,
      building.exterior,
    ]) {
      expect(Object.isFrozen(value)).toBe(true)
    }
    expect(Object.isFrozen(config.modules)).toBe(false)
    // @ts-expect-error deliberate write to a read-only view
    expect(() => building.modules.push({ kind: 'wall' })).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error deliberate write to a read-only view
      building.structural.loadBearing = false
    }).toThrow(TypeError)
  })

  it('normalizes the openings it exposes', () => {
    const building = createBuilding()

    expect(building.openings).toEqual([
      {
        side: 'S',
        start: 2,
        end: 4.3,
        type: 'door',
        height: 2.45,
        sill: null,
        head: null,
      },
      {
        side: 'N',
        start: 1.5,
        end: 3.2,
        type: 'window',
        height: null,
        sill: 1,
        head: 2.2,
      },
      {
        side: 'E',
        start: 3,
        end: 5,
        type: 'door',
        height: 2.45,
        sill: null,
        head: null,
      },
      {
        side: 'W',
        start: 0.5,
        end: 2.5,
        type: 'gap',
        height: null,
        sill: null,
        head: null,
      },
    ])
  })

  describe('validation', () => {
    const invalidConfigs: [string, object, RegExp][] = [
      [
        'a non-positive wall thickness',
        { wallThickness: 0 },
        /wallThickness must be greater than 0/,
      ],
      [
        'non-array modules',
        { modules: { kind: 'wall' } },
        /modules must be an array/,
      ],
      [
        'a module without kind',
        { modules: [{ position: { x: 0, y: 0, z: 0 } }] },
        /module #0 kind must be a non-empty string/,
      ],
      [
        'a non-array opening list',
        { openings: 'door' },
        /openings must be an array/,
      ],
      [
        'an unknown opening side',
        { openings: [{ side: 'X', start: 1, end: 2, type: 'door' }] },
        /side must be one of N, S, E, W/,
      ],
      [
        'a negative opening start',
        { openings: [{ side: 'N', start: -1, end: 2, type: 'door' }] },
        /start must be a finite number greater than or equal to 0/,
      ],
      [
        'an opening whose end precedes its start',
        { openings: [{ side: 'N', start: 3, end: 2, type: 'door' }] },
        /end must be a finite number greater than start/,
      ],
      [
        'an unknown opening type',
        { openings: [{ side: 'N', start: 1, end: 2, type: 'arch' }] },
        /type must be one of door, window, gap/,
      ],
      [
        'a non-positive opening height',
        {
          openings: [{ side: 'N', start: 1, end: 2, type: 'door', height: 0 }],
        },
        /height must be greater than 0/,
      ],
      [
        'a window head below its sill',
        {
          openings: [
            { side: 'N', start: 1, end: 2, type: 'window', sill: 2, head: 1 },
          ],
        },
        /head must be greater than sill/,
      ],
      [
        'non-object structural metadata',
        { structural: [] },
        /structural must be a plain object/,
      ],
      [
        'non-object interior data',
        { interior: 'lobby' },
        /interior must be a plain object/,
      ],
    ]

    it.each(invalidConfigs)('rejects %s', (_label, overrides, message) => {
      expect(() => createBuilding(overrides)).toThrow(message)
    })
  })

  describe('entrances', () => {
    it('derives one open access point per door opening', () => {
      const building = createBuilding()

      expect(building.entrances).toEqual([
        {
          id: 'door-S-0',
          side: 'S',
          start: 2,
          end: 4.3,
          height: 2.45,
          state: ENTRANCE_STATES.OPEN,
        },
        {
          id: 'door-E-0',
          side: 'E',
          start: 3,
          end: 5,
          height: 2.45,
          state: ENTRANCE_STATES.OPEN,
        },
      ])
      expect(Object.isFrozen(building.entrances)).toBe(true)
      expect(Object.isFrozen(building.entrances[0])).toBe(true)
      expect(building.getEntrance('door-S-0')).toEqual(building.entrances[0])
      expect(building.getEntrance('window-N-0')).toBeNull()
    })

    it('numbers several doors on the same side in opening order', () => {
      const building = createBuilding({
        openings: [
          { side: 'S', start: 1, end: 3, type: 'door', height: 2.4 },
          { side: 'S', start: 6, end: 8, type: 'door', height: 2.4 },
        ],
      })

      expect(building.entrances.map((entrance) => entrance.id)).toEqual([
        'door-S-0',
        'door-S-1',
      ])
    })

    it('changes the state of one access point', () => {
      const building = createBuilding()

      const updated = building.setEntranceState(
        'door-S-0',
        ENTRANCE_STATES.CLOSED,
      )

      expect(updated).toEqual({
        id: 'door-S-0',
        side: 'S',
        start: 2,
        end: 4.3,
        height: 2.45,
        state: ENTRANCE_STATES.CLOSED,
      })
      expect(building.getEntrance('door-S-0')!.state).toBe(
        ENTRANCE_STATES.CLOSED,
      )
      expect(building.getEntrance('door-E-0')!.state).toBe(ENTRANCE_STATES.OPEN)
      expect(building.state.entrances).toEqual([
        { id: 'door-S-0', state: ENTRANCE_STATES.CLOSED },
        { id: 'door-E-0', state: ENTRANCE_STATES.OPEN },
      ])
      expect(Object.isFrozen(building.state)).toBe(true)
      expect(Object.isFrozen(building.state.entrances)).toBe(true)
    })

    it('rejects unknown entrances, unknown states and disposed buildings', () => {
      const building = createBuilding()

      expect(() => building.setEntranceState('door-X-0', 'open')).toThrow(
        RangeError,
      )
      // @ts-expect-error deliberately invalid input
      expect(() => building.setEntranceState('door-S-0', 'ajar')).toThrow(
        TypeError,
      )

      building.dispose()

      expect(() =>
        building.setEntranceState('door-S-0', ENTRANCE_STATES.CLOSED),
      ).toThrow(/disposed structure/)
    })

    it('keeps access point state independent between two buildings', () => {
      const config = createConfig()
      const first = new Building(config)
      const second = new Building(config)

      first.setEntranceState('door-S-0', ENTRANCE_STATES.CLOSED)

      expect(first.getEntrance('door-S-0')!.state).toBe(ENTRANCE_STATES.CLOSED)
      expect(second.getEntrance('door-S-0')!.state).toBe(ENTRANCE_STATES.OPEN)
      expect(first.modules).not.toBe(second.modules)
      expect(first.openings).not.toBe(second.openings)
      expect(first.structural).not.toBe(second.structural)
      expect(first.entrances[0]).not.toBe(second.entrances[0])
    })
  })

  describe('inherited structure behaviour', () => {
    it('records damage and destroys its colliders through the base hooks', () => {
      const building = createBuilding()

      expect(building.applyDamage(5)).toBe(false)
      expect(building.damageTaken).toBe(5)

      expect(building.destroy()).toBe(true)
      expect(building.colliders[0].alive).toBe(false)
      expect(building.colliders[0].solid).toBe(false)
      expect(building.isDestroyed).toBe(true)
    })

    it('disposes idempotently', () => {
      const building = createBuilding()

      building.dispose()
      expect(() => building.dispose()).not.toThrow()
      expect(building.isDisposed).toBe(true)
      expect(building.colliders).toEqual([])
      expect(building.entrances).toEqual([])
      expect(building.getEntrance('door-S-0')).toBeNull()
    })
  })
})
