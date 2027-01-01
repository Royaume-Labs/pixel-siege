import { describe, expect, it } from "vitest"

import { DROP } from "@/game/data/drop"
import { DropSystem, type DropOptions } from "@/game/systems/drop/drop-system"

const zone = { x: 10, y: 0, z: -20 }

const drop = (options: Partial<DropOptions> = {}) => {
  return new DropSystem({ mode: "online", seed: "kingdom", localId: 0, skippable: false, zone, ...options })
}

/** Advance to a time of the cabin, in small steps. */
const at = (system: DropSystem, seconds: number) => {
  while (system.cabinTime < seconds) system.update(0.05)
}

describe("DropSystem", () => {
  it("offers to stand on orange and to jump on green, front first", () => {
    const system = drop()
    system.add(1)
    at(system, 5)
    expect(system.light).toBe("red")
    expect(system.prompt(0)).toBeNull()
    at(system, DROP.online.orange + 0.1)
    expect(system.stand(1)).toBe(true)
    at(system, DROP.online.orange + 1)
    expect(system.stand(0)).toBe(true)
    expect(system.lineIndex(1)).toBe(0)
    at(system, DROP.online.green + 0.1)
    expect(system.prompt(0)).toBeNull()
    expect(system.jump(1)).toBe(true)
    at(system, system.cabinTime + system.runSeconds(1) + 0.5)
    expect(system.jump(0)).toBe(true)
  })

  it("gives each of twelve players a seat of their own", () => {
    const system = drop()

    for (let id = 1; id < 12; id++) system.add(id)

    const seats = [...system.jumpers.values()].map(({ seat }) => seat)
    expect(new Set(seats).size).toBe(12)
  })

  it("throws everyone out after the window, one at a time", () => {
    const system = drop()

    for (let id = 1; id < 12; id++) system.add(id)

    at(system, DROP.online.autoJump + 12 * DROP.autoGap + 1)
    const jumps = [...system.jumpers.values()].map(({ jumpedAt }) => jumpedAt!).sort((a, b) => a - b)
    expect(jumps).toHaveLength(12)
    jumps.slice(1).forEach((jump, index) => {
      expect(jump - jumps[index]!).toBeGreaterThanOrEqual(DROP.autoGap - 0.06)
    })
  })

  it("lands by the flare however hard the player steers", () => {
    const system = drop({ mode: "solo" })
    at(system, DROP.solo.green + 0.1)
    expect(system.jump(0)).toBe(true)

    for (let i = 0; i < 900; i++) {
      system.steerBy(1, 0, 0.05)
      system.update(0.05)
    }

    expect(system.grounded).toBe(true)
    const landing = system.airPosition(0)!
    expect(landing.y).toBe(0)
    expect(Math.hypot(landing.x - zone.x, landing.z - zone.z)).toBeLessThan(DROP.steerRadius + 5)
  })

  it("lets a guest follow the host", () => {
    const host = drop()
    const guest = drop({ localId: 1, authoritative: false })
    host.add(1)
    at(host, DROP.online.autoJump + 3)
    guest.apply(host.mirror())
    expect(guest.stage(1).stage).toBe(host.stage(1).stage)
    expect(guest.jumpers.get(0)).toEqual(host.jumpers.get(0))
  })

  it("skips once everybody aboard has voted", () => {
    const system = drop({ skippable: true })

    system.add(1)
    system.add(2)
    system.vote(0)
    expect(system.skipped).toBe(false)
    system.vote(1)
    expect(system.skipped).toBe(false)
    system.vote(2)
    expect(system.skipped).toBe(true)
  })

  it("carries the votes to the guests over the mirror", () => {
    const host = drop()
    const guest = drop({ localId: 1, authoritative: false })

    host.add(1)
    host.vote(0)
    guest.apply(host.mirror())

    expect(guest.votes.size).toBe(1)
    expect(guest.skipped).toBe(false)
  })
})
