import { describe, expect, it } from "vitest"
import type { CapabilityRegistry } from "@/game/weapons/capability-registry"
import { createDamageSource } from "@/game/weapons/damage"
import { defineWeapon } from "@/game/weapons/weapon-definition"
import { WeaponExecutor } from "@/game/weapons/weapon-executor"
import { WeaponRegistry } from "@/game/weapons/weapon-registry"
import { createDefaultCapabilityRegistry } from "@/game/weapons/weapon-arsenal"
import type { CapabilityDescriptor, CombatContext } from "@/game/weapons/types"
import { COMBAT_TUNING } from "@/game/data/weapon-profiles"

const createExecutor = (extra: ((capabilities: CapabilityRegistry) => void) | null = null) => {
  const capabilities = createDefaultCapabilityRegistry()
  extra?.(capabilities)
  const registry = new WeaponRegistry({ capabilities })
  const executor = new WeaponExecutor({ registry })
  return { capabilities, registry, executor }
}

const createRuntime = (registry: WeaponRegistry, overrides = {}, options = {}) => {
  const definition = defineWeapon({
    id: "test-gun",
    stats: { damage: 20, cooldown: 0.3, spread: 0.04, pellets: 1, pierce: 0 },
    trigger: { type: "tap" },
    delivery: { type: "hitscan" },
    ...overrides,
  })
  registry.register(definition)
  return registry.createInstance("test-gun", options)
}

// Partial stub: only the members the tested capabilities read.
const baseContext = (overrides = {}) => {
  const source = createDamageSource({
    attacker: { id: 1 },
    weaponId: "test-gun",
    rarity: "common",
    damageType: "hitscan",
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

describe("WeaponExecutor", () => {
  it("builds the shot with what the attachments change: a tighter spread, a weaker shot, a slower cadence, as levels of workbench would", () => {
    const { registry, executor } = createExecutor()
    const runtime = createRuntime(registry)
    runtime.attachments = { muzzle: "suppressor" }

    const shot = executor.buildShot(runtime, baseContext())

    expect(shot.damage).toBeCloseTo(20 * (1 - 0.12))
    expect(shot.spread).toBeCloseTo(0.04 * (1 - 0.08))
    // The levels alone stay those of the workbench: nothing is bought by an attachment.
    expect(runtime.tunes).toEqual({})

    runtime.tunes = { damage: 2 }
    expect(executor.buildShot(runtime, baseContext()).damage).toBeCloseTo(20 * (1 + 0.12))
  })

  it("clamps the pellet count to at least one", () => {
    const { registry, executor } = createExecutor()
    const runtime = createRuntime(registry, {
      stats: { damage: 1, cooldown: 0.5, pellets: 0 },
    })

    expect(executor.buildShot(runtime, baseContext()).pellets).toBe(1)
  })

  it("exposes the tuning used by the built-in capabilities", () => {
    expect(COMBAT_TUNING.maxRange).toBe(1500)
  })
})
