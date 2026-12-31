import { describe, expect, it } from "vitest"
import { COMBAT_TUNING } from "@/game/data/weapon-profiles"
import { buildWeaponDefinitions } from "@/game/weapons/weapon-arsenal"

describe("weapon arsenal", () => {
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
})
