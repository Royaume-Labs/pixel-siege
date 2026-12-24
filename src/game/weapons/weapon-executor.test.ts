import { describe, expect, it, vi } from 'vitest'
import { CAPABILITY_KINDS, CapabilityRegistry } from './capability-registry.ts'
import { DAMAGE_TYPES, createDamageSource } from './damage.ts'
import { defineWeapon } from './weapon-definition.ts'
import { DELIVERY_DAMAGE_TYPES, WeaponExecutor } from './weapon-executor.ts'
import { WeaponRegistry } from './weapon-registry.ts'
import { createDefaultCapabilityRegistry } from './weapon-arsenal.ts'
import type { CapabilityDescriptor, CombatContext, Shot } from './types.ts'
import { LEGACY_COMBAT_TUNING } from '../data/weapon-profiles.ts'

function createExecutor(
  extra: ((capabilities: CapabilityRegistry) => void) | null = null,
) {
  const capabilities = createDefaultCapabilityRegistry()
  extra?.(capabilities)
  const registry = new WeaponRegistry({ capabilities })
  const executor = new WeaponExecutor({ registry })
  return { capabilities, registry, executor }
}

function createRuntime(registry: WeaponRegistry, overrides = {}, options = {}) {
  const definition = defineWeapon({
    id: 'test-gun',
    stats: {
      damage: 20,
      cooldown: 0.3,
      spread: 0.04,
      pellets: 1,
      pierce: 0,
    },
    trigger: { type: 'tap' },
    delivery: { type: 'hitscan' },
    ...overrides,
  })
  registry.register(definition)
  return registry.createInstance('test-gun', options)
}

// Partial stub: only the members the tested capabilities read.
function baseContext(overrides = {}) {
  const source = createDamageSource({
    attacker: { id: 1 },
    weaponId: 'test-gun',
    rarity: 'common',
    damageType: 'hitscan',
  })
  const context: Partial<CombatContext> = {
    mods: [] as string[],
    dynamicModifiers: [] as CapabilityDescriptor[],
    yaw: 0,
    pitch: 0,
    rayOrigin: { x: 0, y: 1.6, z: 0 },
    muzzle: { x: 0.2, y: 1.3, z: 0.5 },
    source,
    ...overrides,
  }
  return context as CombatContext
}

describe('WeaponExecutor', () => {
  it('requires a registry', () => {
    expect(() => new WeaponExecutor()).toThrow(TypeError)
  })

  it('builds the shot descriptor from the runtime, rarity and mods', () => {
    const { registry, executor } = createExecutor()
    const runtime = createRuntime(registry, {}, { rarityIdx: 2 })

    const shot = executor.buildShot(runtime, baseContext({ mods: ['hawk'] }))

    expect(shot.weaponId).toBe('test-gun')
    expect(shot.damage).toBeCloseTo(20 * 1.26 * 1.15)
    expect(shot.spread).toBeCloseTo(0.04 * 0.7)
    expect(shot.pellets).toBe(1)
    expect(shot.pierce).toBe(0)
    expect(shot.payload).toEqual([{ type: 'damage' }])
    expect(shot.damageType).toBe(DAMAGE_TYPES.HITSCAN)
    expect(shot.beam).toBeNull()
    expect(shot.falloff).toBeNull()
    expect(shot.explosiveRound).toBeNull()
  })

  it('runs definition modifiers then dynamic modifiers in order', () => {
    const { registry, executor } = createExecutor((capabilities) => {
      capabilities.register(CAPABILITY_KINDS.MODIFIER, 'first', {
        apply(shot: { pierce: number }) {
          shot.pierce += 1
        },
      })
      capabilities.register(CAPABILITY_KINDS.MODIFIER, 'second', {
        apply(shot: { pierce: number }) {
          shot.pierce *= 10
        },
      })
    })
    const runtime = createRuntime(registry, {
      modifiers: [{ type: 'first' }],
    })

    const shot = executor.buildShot(
      runtime,
      baseContext({ dynamicModifiers: [{ type: 'second' }] }),
    )

    expect(shot.pierce).toBe(10)
  })

  it('applies the built-in pellet falloff and pierce modifiers', () => {
    const { registry, executor } = createExecutor()
    const runtime = createRuntime(registry, {
      stats: { damage: 14, cooldown: 0.68, spread: 0.11, pellets: 9 },
      modifiers: [
        { type: 'pellet-falloff', maxDistance: 26, minFactor: 0.35 },
        { type: 'pierce', count: 2 },
      ],
    })

    const shot = executor.buildShot(runtime, baseContext())

    expect(shot.falloff).toEqual({ maxDistance: 26, minFactor: 0.35 })
    expect(shot.pierce).toBe(2)
  })

  it('maps every built-in delivery to its damage type and honours an override', () => {
    expect(DELIVERY_DAMAGE_TYPES).toEqual({
      hitscan: 'hitscan',
      melee: 'melee',
      projectile: 'projectile',
      'flame-cone': 'fire',
      'chain-lightning': 'chain',
    })

    const { registry, executor } = createExecutor()
    const runtime = createRuntime(registry, {
      delivery: { type: 'melee', damageType: 'custom-type' },
    })

    expect(executor.buildShot(runtime, baseContext()).damageType).toBe(
      'custom-type',
    )
  })

  it('clamps the pellet count to at least one', () => {
    const { registry, executor } = createExecutor()
    const runtime = createRuntime(registry, {
      stats: { damage: 1, cooldown: 0.5, pellets: 0 },
    })

    expect(executor.buildShot(runtime, baseContext()).pellets).toBe(1)
  })

  it('executes the delivery capability and returns its result with the shot', () => {
    const { registry, executor } = createExecutor((capabilities) => {
      capabilities.register(CAPABILITY_KINDS.DELIVERY, 'probe', {
        execute: vi.fn((_context: unknown, config: unknown, shot: Shot) => ({
          hit: true,
          killed: false,
          seen: { config, shot },
        })),
      })
    })
    const runtime = createRuntime(registry, {
      delivery: { type: 'probe', range: 12 },
    })

    const result = executor.execute(runtime, baseContext())

    expect(result.hit).toBe(true)
    expect(result.killed).toBe(false)
    const { seen } = result as typeof result & {
      seen: { config: unknown; shot: Shot }
    }
    expect(seen.config).toEqual({ type: 'probe', range: 12 })
    expect(seen.shot.damage).toBe(20)
    expect(result.shot.weaponId).toBe('test-gun')
  })

  it('treats a delivery without a result as a miss', () => {
    const { registry, executor } = createExecutor((capabilities) => {
      capabilities.register(CAPABILITY_KINDS.DELIVERY, 'silent', {
        execute: () => undefined,
      })
    })
    const runtime = createRuntime(registry, {
      delivery: { type: 'silent' },
    })

    const result = executor.execute(runtime, baseContext())

    expect(result.hit).toBe(false)
    expect(result.killed).toBe(false)
  })

  it('aggregates the results of every payload capability', () => {
    const { registry, executor } = createExecutor((capabilities) => {
      capabilities.register(CAPABILITY_KINDS.PAYLOAD, 'p-damage', {
        apply: () => ({ applied: 12, killed: true }),
      })
      capabilities.register(CAPABILITY_KINDS.PAYLOAD, 'p-explode', {
        apply: () => ({ exploded: true }),
      })
      capabilities.register(CAPABILITY_KINDS.PAYLOAD, 'p-status', {
        apply: () => ({ statusApplied: true }),
      })
      capabilities.register(CAPABILITY_KINDS.PAYLOAD, 'p-knock', {
        apply: () => ({ knocked: true }),
      })
      capabilities.register(CAPABILITY_KINDS.PAYLOAD, 'p-none', {
        apply: () => null,
      })
    })
    const runtime = createRuntime(registry)
    const context = baseContext()

    const result = executor.applyPayloads(
      [
        { type: 'p-damage' },
        { type: 'p-explode' },
        { type: 'p-status' },
        { type: 'p-knock' },
        { type: 'p-none' },
      ],
      context,
      { target: null },
    )

    expect(result).toEqual({
      applied: 12,
      killed: true,
      any: true,
      exploded: true,
      statusApplied: true,
      knocked: true,
    })
  })

  it('reports no effect when no payload applied', () => {
    const { registry, executor } = createExecutor((capabilities) => {
      capabilities.register(CAPABILITY_KINDS.PAYLOAD, 'p-none', {
        apply: () => ({ applied: 0, killed: false }),
      })
    })
    const runtime = createRuntime(registry)

    const result = executor.applyPayloads(
      [{ type: 'p-none' }],
      baseContext(),
      {},
    )

    expect(result).toEqual({
      applied: 0,
      killed: false,
      any: false,
      exploded: false,
      statusApplied: false,
      knocked: false,
    })
  })

  it('throws when a payload is not registered', () => {
    const { executor } = createExecutor()

    expect(() =>
      executor.applyPayloads([{ type: 'missing' }], baseContext(), {}),
    ).toThrow(/not registered/)
  })

  it('exposes the legacy tuning used by the built-in capabilities', () => {
    expect(LEGACY_COMBAT_TUNING.maxRange).toBe(160)
  })
})
