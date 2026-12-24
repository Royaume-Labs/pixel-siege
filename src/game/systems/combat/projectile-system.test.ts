import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'
import { ProjectileSystem } from './projectile-system.ts'
import type {
  ProjectileImpact,
  ProjectileRecord,
  ProjectileSystemOptions,
} from './projectile-system.ts'
import type { EnemyHit, WorldHit } from '../../weapons/types.ts'

function createWorld() {
  return {
    rayWorld: vi.fn(
      (..._args: unknown[]): (WorldHit & { ground?: boolean }) | null => null,
    ),
    rayEnemies: vi.fn((..._args: unknown[]): EnemyHit | null => null),
  }
}

function baseSpec(overrides = {}) {
  return {
    weaponId: 'rocket',
    x: 0,
    y: 2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 10,
    gravity: 0,
    life: 2,
    minY: 0.2,
    damage: 150,
    payloads: [{ type: 'damage' }],
    source: { weaponId: 'rocket' },
    ...overrides,
  }
}

type SetupOptions = Omit<ProjectileSystemOptions, 'world'> & {
  world?: ReturnType<typeof createWorld>
}

function setup({
  world = createWorld(),
  getEnemyViews = () => [],
  ...rest
}: SetupOptions = {}) {
  const events = new EventBus()
  const impacts: {
    projectile: ProjectileRecord
    record: ProjectileImpact
  }[] = []
  const impacted: unknown[] = []
  events.on(WEAPON_EVENTS.PROJECTILE_IMPACTED, (payload) =>
    impacted.push(payload),
  )
  const onImpact = vi.fn(
    (projectile: ProjectileRecord, record: ProjectileImpact) => {
      impacts.push({ projectile, record })
    },
  )
  const system = new ProjectileSystem({
    events,
    world,
    getEnemyViews,
    onImpact,
    ...rest,
  })
  return { system, events, world, onImpact, impacts, impacted }
}

describe('ProjectileSystem', () => {
  it('validates its options', () => {
    // @ts-expect-error invalid input on purpose
    expect(() => new ProjectileSystem({ onImpact: 'nope' })).toThrow(TypeError)
    expect(() => new ProjectileSystem()).not.toThrow()
  })

  it('spawns a runtime projectile record with defaults', () => {
    const { system } = setup()

    const record = system.spawn({ x: 1, y: 2, z: 3, damage: 50 })

    expect(record).toMatchObject({
      definitionId: null,
      weaponId: null,
      x: 1,
      y: 2,
      z: 3,
      vx: 0,
      vy: 0,
      vz: 0,
      gravity: 0,
      life: 4,
      maxLife: 4,
      minY: 0.2,
      worldMargin: null,
      hitWorld: true,
      hitEnemies: true,
      damage: 50,
      payloads: [],
      source: null,
      radius: 0,
    })
    expect(system.projectiles).toHaveLength(1)
  })

  it('rejects invalid spawn inputs', () => {
    const { system } = setup()

    // @ts-expect-error invalid input on purpose
    expect(() => system.spawn(null)).toThrow(TypeError)
    // @ts-expect-error invalid input on purpose
    expect(() => system.spawn({ y: 1, z: 1 })).toThrow(/Projectile x/)
    expect(() => system.spawn({ x: 0, y: 1, z: 1, vz: Number.NaN })).toThrow(
      /Projectile vz/,
    )
    expect(system.projectiles).toHaveLength(0)
  })

  it('moves the projectile and applies gravity to the vertical speed', () => {
    const { system, onImpact } = setup()
    system.spawn(baseSpec({ gravity: 2, vz: 10, vy: 0 }))

    system.update(0.05)

    const projectile = system.projectiles[0]
    expect(projectile.x).toBe(0)
    expect(projectile.z).toBeCloseTo(0.5)
    // Gravity is applied after the position update.
    expect(projectile.y).toBe(2)
    expect(projectile.vy).toBeCloseTo(-0.1)
    expect(projectile.life).toBeCloseTo(1.95)
    expect(onImpact).not.toHaveBeenCalled()
  })

  it('impacts and removes the projectile when its lifetime expires', () => {
    const { system, impacts, impacted } = setup()
    system.spawn(baseSpec({ life: 0.05, vz: 10 }))

    system.update(0.05)

    expect(system.projectiles).toHaveLength(0)
    expect(impacts).toHaveLength(1)
    expect(impacts[0].record.target).toBeNull()
    expect(impacts[0].record.direction).toEqual({ x: 0, y: 0, z: 1 })
    expect(impacts[0].record.point.z).toBeCloseTo(0.5)
    expect(impacted).toEqual([
      { weaponId: 'rocket', point: impacts[0].record.point, target: null },
    ])
  })

  it('impacts when the projectile falls below minY', () => {
    const { system, impacts } = setup()
    system.spawn(baseSpec({ y: 0.25, vy: -10 }))

    system.update(0.05)

    expect(impacts).toHaveLength(1)
    expect(system.projectiles).toHaveLength(0)
  })

  it('impacts when the projectile leaves the world bounds', () => {
    const { system, impacts } = setup({ worldHalfExtent: 50 })
    system.spawn(baseSpec({ x: 49.5, vx: 100, vz: 0 }))

    system.update(0.05)

    expect(impacts).toHaveLength(1)
    expect(system.projectiles).toHaveLength(0)
  })

  it('applies the world margin to the bounds check', () => {
    const { system, impacts } = setup({ worldHalfExtent: 50 })
    system.spawn(baseSpec({ x: 47, vx: 100, vz: 0, worldMargin: 2 }))

    system.update(0.05)

    expect(impacts).toHaveLength(1)
  })

  it('impacts on the world collider returned by rayWorld', () => {
    const world = createWorld()
    world.rayWorld.mockReturnValue({
      t: 0.4,
      col: { minx: 0, maxx: 1, minz: 0, maxz: 1 },
      ground: false,
    })
    const { system, impacts } = setup({
      world,
      getEnemyViews: () => [{ x: 0, y: 0, z: 0, radius: 0.4, height: 1.8 }],
    })
    system.spawn(baseSpec({ x: 0, y: 1.5, z: 0, vz: 10, source: 's' }))

    system.update(0.05)

    expect(world.rayWorld).toHaveBeenCalledWith(
      0,
      1.5,
      0,
      0,
      0,
      1,
      0.5 + 0.2,
      null,
    )
    expect(world.rayEnemies).not.toHaveBeenCalled()
    expect(impacts).toHaveLength(1)
    expect(impacts[0].record.target).toBeNull()
    expect(impacts[0].record.point.z).toBeCloseTo(0.5)
  })

  it('impacts on an enemy returned by rayEnemies', () => {
    const actor = { alive: true }
    const view = {
      actor,
      x: 0,
      y: 0,
      z: 3,
      radius: 0.4,
      height: 1.8,
      dead: false,
    }
    const world = createWorld()
    world.rayEnemies.mockReturnValue({ t: 0.3, e: view })
    const { system, impacts } = setup({ world, getEnemyViews: () => [view] })
    system.spawn(baseSpec({ x: 0, y: 1, z: 0, vz: 10 }))

    system.update(0.05)

    expect(world.rayWorld).toHaveBeenCalledTimes(1)
    expect(world.rayEnemies).toHaveBeenCalledWith(
      [view],
      0,
      1,
      0,
      0,
      0,
      1,
      0.5 + 0.3,
      null,
    )
    expect(impacts[0].record.target).toBe(actor)
  })

  it('supports views without a backing actor', () => {
    const view = { x: 0, y: 0, z: 3, radius: 0.4, height: 1.8 }
    const world = createWorld()
    world.rayEnemies.mockReturnValue({ t: 0.3, e: view })
    const { system, impacts } = setup({ world })
    system.spawn(baseSpec({ x: 0, y: 1, z: 0, vz: 10 }))

    system.update(0.05)

    expect(impacts[0].record.target).toBe(view)
  })

  it('can ignore the world or the enemies', () => {
    const world = createWorld()
    world.rayWorld.mockReturnValue({ t: 0.4, col: null, ground: false })
    const { system, impacts } = setup({ world })

    system.spawn(baseSpec({ hitWorld: false, hitEnemies: false }))
    system.update(0.05)

    expect(world.rayWorld).not.toHaveBeenCalled()
    expect(world.rayEnemies).not.toHaveBeenCalled()
    expect(impacts).toHaveLength(0)
    expect(system.projectiles).toHaveLength(1)
  })

  it('removes several projectiles resolved in the same frame', () => {
    const { system, impacts } = setup()
    system.spawn(baseSpec({ x: -1, life: 0.01, vz: 10 }))
    system.spawn(baseSpec({ x: 1, life: 0.01, vz: 10 }))
    system.spawn(baseSpec({ x: 2, life: 5, vz: 0 }))

    system.update(0.05)

    expect(system.projectiles).toHaveLength(1)
    expect(system.projectiles[0].x).toBe(2)
    expect(impacts).toHaveLength(2)
  })

  it('works without an impact handler or a world', () => {
    const system = new ProjectileSystem()
    system.spawn(baseSpec({ life: 0.01 }))

    expect(() => system.update(0.05)).not.toThrow()
    expect(system.projectiles).toHaveLength(0)
  })

  it('stops at zero speed without producing NaN', () => {
    const { system } = setup()
    system.spawn(baseSpec({ vz: 0, life: 0.01 }))

    system.update(0.05)

    expect(system.projectiles).toHaveLength(0)
  })

  it('resets without impact effects and refuses spawning once disposed', () => {
    const { system, onImpact } = setup()
    system.spawn(baseSpec())
    system.spawn(baseSpec())

    system.reset()
    expect(system.projectiles).toHaveLength(0)
    expect(onImpact).not.toHaveBeenCalled()

    system.spawn(baseSpec())
    system.dispose()
    expect(system.projectiles).toHaveLength(0)
    expect(() => system.spawn(baseSpec())).toThrow(/disposed/)
    expect(() => system.update(0.1)).not.toThrow()
    system.dispose()
  })
})
