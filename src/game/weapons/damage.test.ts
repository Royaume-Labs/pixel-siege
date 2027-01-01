import { describe, expect, it, vi } from "vitest"
import { applyDamage, createDamageSource } from "@/game/weapons/damage"

describe("damage", () => {
  it("routes damage through isAttacked with the structured source", () => {
    const source = createDamageSource({ weaponId: "pistol" })
    const target = { isAttacked: vi.fn(() => 12) }

    expect(applyDamage(target, 12, source)).toBe(12)
    expect(target.isAttacked).toHaveBeenCalledWith(12, source)
    expect(applyDamage(target, 5)).toBe(12)
    expect(target.isAttacked).toHaveBeenLastCalledWith(5, null)
  })
})
