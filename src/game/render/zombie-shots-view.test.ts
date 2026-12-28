import { describe, expect, it } from "vitest"

import { blowKind } from "@/game/data/zombies/blow-kind"
import { ABYSSAL_ZOMBIE } from "@/game/data/zombies/abyssal"
import { KING_ZOMBIE } from "@/game/data/zombies/king"
import { ZombieShotsView, type Thrower } from "@/game/render/zombie-shots-view"

const thrower = (): Thrower => ({
  position: { x: 0, y: 0, z: 0 },
  yaw: 0,
  attackSeq: 0,
  attackName: "",
  definition: ABYSSAL_ZOMBIE,
})

describe("the shots of the zombies", () => {
  it("reads what a blow throws off the bestiary", () => {
    expect(blowKind(ABYSSAL_ZOMBIE, "attack_pressure_orb")).toBe("bolt")
    expect(blowKind(ABYSSAL_ZOMBIE, "attack_abyss_jet")).toBe("jet")
    expect(blowKind(ABYSSAL_ZOMBIE, "attack_deep_lash")).toBeNull()
  })

  it("throws once per blow and is done with it", () => {
    const view = new ZombieShotsView()
    const enemy = thrower()
    view.update(0.1, [enemy])
    enemy.attackSeq = 1
    enemy.attackName = "attack_pressure_orb"
    view.update(0.1, [enemy])
    expect(view.count).toBe(1)

    for (let step = 0; step < 20; step++) view.update(0.1, [enemy])

    expect(view.count).toBe(0)
    view.dispose()
  })

  it("shows nothing of a blow started before the enemy was seen", () => {
    const view = new ZombieShotsView()
    view.update(0.1, [{ ...thrower(), attackSeq: 3, attackName: "attack_pressure_orb" }])
    expect(view.count).toBe(0)
    view.dispose()
  })

  it("throws a shot for each blow of an attack that lands several", () => {
    const view = new ZombieShotsView()
    const king: Thrower = { ...thrower(), definition: KING_ZOMBIE }
    expect(blowKind(KING_ZOMBIE, "attack_earthquake_stab")).toBe("wave")

    view.update(0.5, [king])
    king.attackSeq = 1
    king.attackName = "attack_earthquake_stab"
    view.update(0.5, [king])
    expect(view.count).toBe(3)

    // Each wave leaves the sword when its blow lands: 1.82 s, 2.2 s, 2.6 s into the attack.
    for (let step = 0; step < 4; step++) view.update(0.5, [king])

    expect(view.count).toBe(2)
    view.update(0.5, [king])
    expect(view.count).toBe(1)
    view.update(0.5, [king])
    expect(view.count).toBe(0)
    view.dispose()
  })
})
