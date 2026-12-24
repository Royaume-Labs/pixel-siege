import { describe, expect, it } from 'vitest'
import { EventBus } from '../core/event-bus.ts'
import { Collider } from '../world/collision/collider.ts'
import { THEMES } from '../data/themes.ts'
import type { Pane } from '../world/glass-panes.ts'
import { World } from '../world/world.ts'
import { DestructibleRegistry } from './destructible-registry.ts'
import {
  DESTRUCTION_BUDGET,
  DESTRUCTION_EVENTS,
  DestructionSystem,
} from './destruction-system.ts'

/** A world holding one prop of `definitionId`, 10 m ahead towards `-z`. */
function worldWith(definitionId: string) {
  const collider = Collider.fromBox({
    x: 0,
    y: 0,
    z: -10,
    width: 0.5,
    height: 4,
    depth: 0.5,
    kind: 'prop',
    structureId: 'target',
  })
  const generator = {
    generate: () => ({
      seedStr: 'TEST',
      seed: 1,
      theme: THEMES[0],
      spawn: { x: 0, z: 0 },
      colliders: [collider],
      structures: [
        {
          id: 'target',
          definitionId,
          category: 'prop' as const,
          colliders: [collider],
          metadata: {},
          dispose: () => {},
        },
      ],
    }),
  }
  return new World({ generator }).regenerate('TEST')
}

/** Camera pose looking along `-z` from height `y`. */
const aim = (y: number, x = 0) => ({
  mode: 'lookAt',
  position: { x, y, z: 0 },
  lookAt: { x, y, z: -12 },
  rotation: { x: 0, y: 0 },
})
const AHEAD = aim(2)
/** Above the post, where the bulb hangs. */
const AT_BULB = aim(4.5)
const BULB: Pane = {
  structureId: 'target',
  box: [-0.3, 4.2, -9, 0.3, 4.8, -8],
}

function setup(definitionId: string, panes: Pane[] = []) {
  const world = worldWith(definitionId)
  const events = new EventBus()
  const facts: [string, Record<string, unknown>][] = []
  for (const name of Object.values(DESTRUCTION_EVENTS)) {
    events.on(name, (fact: unknown) =>
      facts.push([name, fact as Record<string, unknown>]),
    )
  }
  const system = new DestructionSystem({
    world,
    events,
    panes,
  })
  /** One shot, far enough from the previous one to be fired. */
  const shoot = (pose = AHEAD) => system.fire(pose)
  const names = () => facts.map(([name]) => name)
  return { world, system, facts, names, shoot }
}

describe('DestructionSystem', () => {
  it('damages a lamp before felling it and removes its collider', () => {
    const { world, facts, names, shoot } = setup('lamp')

    shoot()
    shoot()
    expect(world.getStructure('target')).not.toBeNull()
    shoot()

    expect(world.getStructure('target')).toBeNull()
    expect(world.colliderCount).toBe(0)
    expect(names()).toEqual(['prop-damaged', 'prop-damaged', 'prop-destroyed'])
    expect(facts[2][1]).toEqual({
      position: { x: 0, y: 2, z: -10 },
      structureId: 'target',
      definitionId: 'lamp',
      cause: 'shot',
      direction: { x: 0, y: 0, z: -1 },
    })
  })

  it('breaks the bulb glass at the first shot and keeps the post', () => {
    const { world, facts, names, shoot } = setup('lamp', [BULB])

    shoot(AT_BULB)
    shoot(AT_BULB)

    expect(names()).toEqual(['glass-broken'])
    expect(facts[0][1]).toMatchObject({
      structureId: 'target',
      box: BULB.box,
    })
    expect(world.getStructure('target')).not.toBeNull()
  })

  it('breaks the whole bulb of a lamp at once', () => {
    const lens = { structureId: 'target', box: [-0.2, 4.3, -9, 0.2, 4.7, -8] }
    const { names, shoot } = setup('lamp', [BULB, lens])

    shoot(AT_BULB)

    expect(names()).toEqual(['glass-broken', 'glass-broken'])
  })

  it('breaks the glass left on a felled prop', () => {
    const { names, shoot } = setup('bin', [BULB])

    shoot()

    expect(names()).toEqual(['prop-destroyed', 'glass-broken'])
  })

  it('breaks a window of the layout', () => {
    const window = {
      structureId: null,
      box: [-6, 1, -5.04, -4, 3, -5],
    }
    const { names, shoot } = setup('lamp', [window])

    shoot(aim(2, -5))

    expect(names()).toEqual(['glass-broken'])
  })

  it('does not reach the glass behind a wall', () => {
    const behind = { structureId: null, box: [-1, 1, -20, 1, 3, -19.9] }
    const { names, shoot } = setup('rock', [behind])

    shoot()

    expect(names()).toEqual([])
  })

  it('aims along the camera angles in first person', () => {
    const { names, shoot } = setup('bin')

    shoot({
      mode: 'rotation',
      position: { x: 0, y: 2, z: 0 },
      lookAt: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0 },
    })

    expect(names()).toEqual(['prop-destroyed'])
  })

  it('does not reach past the range of the weapon', () => {
    const { system, names } = setup('lamp')
    system.fire(AHEAD, 1)
    expect(names()).toEqual([])
  })

  it('leaves sturdy props standing', () => {
    const { world, shoot } = setup('rock')

    for (let shot = 0; shot < 20; shot++) shoot()

    expect(world.getStructure('target')).not.toBeNull()
  })

  it('tears apart what an explosion reaches', () => {
    const { world, system, facts, names } = setup('lamp', [BULB])

    system.blast(1, 1, -9, 3)

    expect(world.getStructure('target')).toBeNull()
    expect(names()).toEqual(['prop-destroyed', 'glass-broken', 'blast'])
    expect(facts[0][1].cause).toBe('blast')
  })

  it('spares what stands past the explosion radius', () => {
    const { system, names } = setup('lamp', [BULB])

    system.blast(20, 1, -10, 3)

    expect(names()).toEqual(['blast'])
  })
})

describe('DestructionSystem blast', () => {
  it('levels structures and site items within the level radius only', () => {
    const world = worldWith('rock')
    const site = Collider.fromBox({
      x: 2,
      y: 0,
      z: -10,
      width: 1,
      height: 2,
      depth: 1,
      kind: 'site',
    })
    world.addCollider(site)
    const events = new EventBus()
    const system = new DestructionSystem({
      world,
      events,
    })

    system.blast(0, 0, -10, 30)
    expect(world.colliders).toHaveLength(2)

    system.blast(0, 0, -10, 30, 18)
    expect(world.colliders).toHaveLength(0)
  })
})

describe('destructibility definitions', () => {
  it('breaks nothing without a definition', () => {
    const { world, shoot, system } = setup('statue')
    for (let i = 0; i < 20; i++) shoot()
    system.blast(0, 1, -10, 5)
    expect(world.getStructure('target')).not.toBeNull()
  })

  it('applies resistance and reports damage states', () => {
    const world = worldWith('statue')
    const events = new EventBus()
    const states: number[] = []
    events.on(DESTRUCTION_EVENTS.PROP_DAMAGED, (fact: { state: number }) =>
      states.push(fact.state),
    )
    const definitions = new DestructibleRegistry({
      statue: { durability: 2, resistance: 0.5, states: [0.5] },
    })
    const system = new DestructionSystem({ world, events, definitions })
    for (let i = 0; i < 4; i++) system.fire(AHEAD)
    expect(states).toEqual([0, 1, 1])
    expect(world.getStructure('target')).toBeNull()
  })

  it.each([
    { durability: 0 },
    { durability: 1, resistance: 1 },
    { durability: 1, states: [0.5, 0.2] },
  ])('rejects %o', (definition) => {
    expect(() => new DestructibleRegistry({ x: definition })).toThrow(
      RangeError,
    )
  })

  it('spreads a huge blast over several frames', () => {
    const count = DESTRUCTION_BUDGET + 5
    const structures = new Map(
      Array.from({ length: count }, (_, i) => [
        `${i}`,
        { id: `${i}`, definitionId: 'bin', colliders: [] as Collider[] },
      ]),
    )
    for (const { colliders } of structures.values()) {
      colliders.push(
        Collider.fromBox({ x: 0, z: 0, width: 1, height: 1, depth: 1 }),
      )
    }
    const system = new DestructionSystem({
      events: new EventBus(),
      world: {
        get props() {
          return [...structures.values()]
        },
        buildings: [],
        getStructure: (id) => structures.get(id) ?? null,
        removeStructure: ({ id }) => structures.delete(id),
        collidersOfKind: () => [],
        removeCollider: () => false,
        heightAt: () => 0,
        crater: () => false,
        surfaceAt: () => null,
        rayWorld: () => null,
      },
    })
    system.blast(0, 0, 0, 3)
    expect(structures.size).toBe(5)
    system.update()
    expect(structures.size).toBe(0)
  })
})
