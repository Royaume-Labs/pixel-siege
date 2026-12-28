import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { Player, REVIVE_GRACE } from "@/game/entities/player/player"

describe("Player second winds", () => {
  /** Down with the one second wind a run can hold, the one that was bought. */
  const fallen = () => {
    const player = new Player({ events: new EventBus() })
    player.weaponry.giveWeapon(createWeaponRegistry(), "pistol")
    player.die()
    player.winds = 1
    return player
  }

  it("starts a run with no second wind", () => {
    const player = new Player({ events: new EventBus() })

    expect(player.winds).toBe(0)
    player.die()
    expect(player.out).toBe(true)
  })

  it("gets back up with its weapons and a short immunity", () => {
    const player = fallen()
    expect(player.revive()).toBe(true)
    expect(player.alive).toBe(true)
    expect(player.hp).toBe(player.maxHp)
    expect(player.invuln).toBe(REVIVE_GRACE)
    expect(player.weaponry.length).toBe(1)
    expect(player.winds).toBe(0)
  })

  it("is out once its second wind is spent", () => {
    const player = fallen()

    player.revive()
    player.die()

    expect(player.out).toBe(true)
    expect(player.revive()).toBe(false)
  })
})
