import { describe, expect, it, vi } from "vitest"
import { damagePayload } from "@/game/weapons/capabilities/payloads"

const createContext = () => {
  return {
    applyDamage: vi.fn((_target: object, _amount: number) => 10),
    explode: vi.fn(),
    applyStatus: vi.fn(),
    knockback: vi.fn(),
  }
}

const createTarget = ({ alive = true, immune = false, hp = 100 } = {}) => {
  const target = {
    alive,
    hp,
    isImmune: () => immune,
    isAttacked: vi.fn(),
  }
  return target
}

describe("payload capabilities", () => {
  describe("damage payload", () => {
    it("applies the minimum damage of one", () => {
      const context = createContext()

      damagePayload.apply(context, {}, { target: createTarget(), amount: 0.1 })
      expect(context.applyDamage.mock.calls[0][1]).toBe(1)

      damagePayload.apply(context, { minDamage: 3 }, { target: createTarget(), amount: 0.1 })
      expect(context.applyDamage.mock.calls[1][1]).toBe(3)
    })

    it("reports a kill only when the target died from this hit", () => {
      const context = createContext()
      const target = createTarget()
      context.applyDamage.mockImplementation(() => {
        target.alive = false
        return 10
      })

      expect(damagePayload.apply(context, {}, { target, amount: 10 })).toEqual({ applied: 10, killed: true })

      const alreadyDead = createTarget({ alive: false })
      expect(damagePayload.apply(context, {}, { target: alreadyDead, amount: 10 })).toEqual({ applied: 10, killed: false })
    })

    it("takes the head for three times as much, then tells the body what the bullet tore", () => {
      const context = createContext()
      const crossed = { zone: "head", x: 0, y: 0.11, z: -0.4, factor: 3 }
      const target = { ...createTarget(), locateHit: vi.fn(() => crossed), wound: vi.fn() }
      const source = { weaponId: "pistol" }
      const shot = {
        target,
        amount: 26,
        source,
        damageType: "hitscan",
        point: { x: 0, y: 1.64, z: 4.6 },
        direction: { x: 0, y: 0, z: 1 },
      }
      context.applyDamage.mockImplementation(() => 60)

      damagePayload.apply(context, {}, shot)

      expect(target.locateHit).toHaveBeenCalledWith(shot.point, shot.direction)
      expect(context.applyDamage).toHaveBeenCalledWith(target, 78, { source, damageType: "hitscan" })
      // What was taken off is known once the damage is: a head comes off whole of a body the shot killed.
      expect(target.wound).toHaveBeenCalledWith(crossed, 60, source)
    })

    it("leaves the body alone to a blast, a spark, a blow or a target without zones", () => {
      const context = createContext()
      const target = { ...createTarget(), locateHit: vi.fn(() => ({ factor: 3 })), wound: vi.fn() }
      const shot = {
        target,
        amount: 26,
        damageType: "hitscan",
        point: { x: 0, y: 1.64, z: 4.6 },
        direction: { x: 0, y: 0, z: 1 },
      }

      for (const damageType of ["explosion", "chain", "melee"]) {
        damagePayload.apply(context, {}, { ...shot, damageType })
      }

      damagePayload.apply(context, {}, { target: createTarget(), amount: 26, damageType: "hitscan" })

      expect(target.locateHit).not.toHaveBeenCalled()
      expect(target.wound).not.toHaveBeenCalled()
      expect(context.applyDamage.mock.calls.map(([, amount]) => amount)).toEqual([26, 26, 26, 26])
    })
  })
})
