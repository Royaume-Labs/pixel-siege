import { describe, expect, it } from "vitest"
import { ARSENAL } from "@/game/data/arsenal"
import { WEAPONS } from "@/game/data/weapons"
import { COMBAT_TUNING, WEAPON_PROFILES } from "@/game/data/weapon-profiles"
import { buildWeaponDefinition, buildWeaponDefinitions, createDefaultCapabilityRegistry, createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { CAPABILITY_KINDS, CapabilityRegistry } from "@/game/weapons/capability-registry"

const BASE_IDS = ["pistol", "smg", "shotgun", "rifle", "sniper", "railgun", "rocket", "tesla", "axe"]
const ALL_IDS = [...BASE_IDS, "grenade", ...ARSENAL.map(({ id }) => id)]

describe("weapon arsenal", () => {
  it("exposes the weapons in order, then the thrown ones", () => {
    const definitions = buildWeaponDefinitions()

    expect(definitions.map((definition) => definition.id)).toEqual(ALL_IDS)
    expect(WEAPONS.map((row) => row.id)).toEqual(ALL_IDS)
  })

  it("preloads every built-in capability kind", () => {
    const capabilities = createDefaultCapabilityRegistry()

    expect(capabilities.list(CAPABILITY_KINDS.TRIGGER)).toEqual(["tap", "automatic", "knife", "burst"])
    expect(capabilities.list(CAPABILITY_KINDS.DELIVERY)).toEqual(["hitscan", "melee", "projectile", "chain-lightning"])
    expect(capabilities.list(CAPABILITY_KINDS.MODIFIER)).toEqual(["pellet-falloff", "pierce", "explosive-round"])
    expect(capabilities.list(CAPABILITY_KINDS.PAYLOAD)).toEqual(["damage", "explode", "knockback"])
  })

  it("mirrors every number of the table in the definitions", () => {
    for (const row of WEAPONS) {
      const definition = buildWeaponDefinition(row)
      const stats = definition.stats

      expect(definition.id).toBe(row.id)
      expect(stats.damage).toBe(row.dmg)
      expect(stats.cooldown).toBe(row.cd)
      expect(stats.auto).toBe(row.auto)
      expect(stats.mag).toBe(row.mag)
      expect(stats.ammoMax).toBe(row.ammoMax)
      expect(stats.reload).toBe(row.reload)
      expect(stats.spread).toBe(row.spread)
      expect(stats.pellets).toBe(row.pellets)
      expect(stats.recoil).toBe(row.recoil)
      expect(stats.tier).toBe(row.tier)
      expect(stats.moveMul).toBe(row.moveMul ?? 1)
      expect(stats.zoom).toBe(row.zoom ?? 1)
      expect(stats.pierce).toBe(row.pierce ?? 0)
      expect(stats.sfx).toBe(row.sfx)
      expect(stats.color).toBe(row.color)
      expect(stats.rocket).toBe(row.rocket)
      expect(stats.tesla).toBe(row.tesla)
      expect(stats.melee).toBe(row.melee)
    }
  })

  it("composes the triggers, deliveries, modifiers and payloads", () => {
    for (const row of WEAPONS) {
      const definition = buildWeaponDefinition(row)
      const profile = WEAPON_PROFILES[row.id]

      expect(definition.trigger.type).toBe(row.id === "axe" ? "knife" : row.auto ? "automatic" : "tap")
      expect(definition.trigger.type).toBe(profile.trigger.type)
      expect(definition.delivery.type).toBe(profile.delivery.type)
      expect(definition.presentation.sfx).toBe(row.sfx)
    }
  })

  it("maps every weapon to its expected capability family", () => {
    const byId = Object.fromEntries(buildWeaponDefinitions().map((definition) => [definition.id, definition]))

    for (const id of ["pistol", "smg", "shotgun", "rifle", "sniper", "railgun"]) {
      expect(byId[id].delivery.type).toBe("hitscan")
    }

    expect(byId.rocket.delivery.type).toBe("projectile")
    expect(byId.tesla.delivery.type).toBe("chain-lightning")
    expect(byId.axe.delivery.type).toBe("melee")
    expect(byId.axe.trigger.type).toBe("knife")

    for (const id of ["smg", "rifle", "tesla"]) {
      expect(byId[id].trigger.type).toBe("automatic")
    }

    for (const id of ["pistol", "shotgun", "sniper", "railgun", "rocket"]) {
      expect(byId[id].trigger.type).toBe("tap")
    }
  })

  it("carries the per-weapon tuning", () => {
    const byId = Object.fromEntries(buildWeaponDefinitions().map((definition) => [definition.id, definition]))

    expect(byId.shotgun.modifiers).toEqual([
      { type: "pellet-falloff", maxDistance: COMBAT_TUNING.shotgunFalloffDistance, minFactor: COMBAT_TUNING.shotgunFalloffFloor },
    ])

    expect(byId.rocket.delivery).toMatchObject({
      type: "projectile",
      speed: 34,
      gravity: COMBAT_TUNING.projectileGravity,
      life: COMBAT_TUNING.projectileLife,
      minY: COMBAT_TUNING.projectileMinY,
      damageMultiplier: 150 / 70,
    })
    expect(byId.rocket.payload).toEqual([
      { type: "damage" },
      { type: "explode", radius: 5.5, damagePlayer: 0 },
    ])

    expect(byId.tesla.delivery).toMatchObject({
      type: "chain-lightning",
      chainRange: COMBAT_TUNING.teslaChainRange,
      chainFalloff: COMBAT_TUNING.teslaChainFalloff,
    })

    expect(byId.axe.payload).toEqual([
      { type: "damage" },
      { type: "knockback", strength: 5, duration: COMBAT_TUNING.meleeKnockDuration },
    ])

    for (const id of ["pistol", "smg", "rifle", "sniper", "railgun"]) {
      expect(byId[id].modifiers).toEqual([])
      expect(byId[id].payload).toEqual([{ type: "damage" }])
    }
  })

  it("fails explicitly when a weapon has no profile", () => {
    expect(() => buildWeaponDefinition({ ...WEAPONS[0], id: "unknown" })).toThrow(RangeError)
  })

  it("creates a registry with every weapon and usable runtimes", () => {
    const registry = createWeaponRegistry()

    expect(registry.list()).toEqual(ALL_IDS)

    for (const id of BASE_IDS) {
      const runtime = registry.createInstance(id)
      expect(runtime.id).toBe(id)
      expect(runtime.rarity.id).toBe("common")
    }

    expect(registry.createInstance("axe").mag).toBe(Infinity)
    registry.dispose()
  })

  it("reuses a caller-provided capability registry and keeps its custom capabilities", () => {
    const capabilities = new CapabilityRegistry()
    const seeded = createDefaultCapabilityRegistry()

    for (const kind of Object.values(CAPABILITY_KINDS)) {
      for (const id of seeded.list(kind)) {
        capabilities.register(kind, id, seeded.require(kind, id))
      }
    }

    capabilities.register(CAPABILITY_KINDS.DELIVERY, "stream", {
      execute: () => ({ hit: true }),
    })

    const registry = createWeaponRegistry({ capabilities })

    expect(registry.capabilities).toBe(capabilities)
    expect(capabilities.has(CAPABILITY_KINDS.DELIVERY, "stream")).toBe(true)
    expect(registry.list()).toHaveLength(ALL_IDS.length)
  })
})
