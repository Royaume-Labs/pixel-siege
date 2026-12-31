import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { Player } from "@/game/entities/player/player"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { World } from "@/game/world/world"
import { GroundWeaponSystem } from "@/game/systems/ground-weapon-system"

function setup(...carried: string[]) {
  const registry = createWeaponRegistry()
  const player = new Player({ id: 1, events: new EventBus() })

  for (const id of carried) {
    player.weaponry.pushStartingWeapon(registry.createInstance(id))
  }

  const system = new GroundWeaponSystem(new World())
  const lay = (id: string, x = 0) => {
    const runtime = registry.createInstance(id)
    system.add(runtime, x, 0, 0)
    return runtime
  }
  const held = () => player.weaponry.weapons.map((weapon) => weapon?.id ?? null)
  return { system, player, registry, lay, held }
}

describe("GroundWeaponSystem", () => {
  it("picks up the weapon within reach and holds it beside the one in hand, each in the slot of its size", () => {
    const { system, player, lay, held } = setup("pistol")
    lay("rifle", 1)

    expect(system.pickUp(player)).toBe(true)

    // The rifle goes to the big slot: the pistol in hand stays where it is.
    expect(held()).toEqual(["rifle", "pistol"])
    expect(player.weaponry.current!.id).toBe("rifle")
    expect(system.items).toHaveLength(0)
  })

  it("leaves what is out of reach", () => {
    const { system, player, lay } = setup("pistol")
    lay("rifle", 3)

    expect(system.pickUp(player)).toBe(false)
    expect(system.items).toHaveLength(1)
  })

  it("replaces the weapon of its own size, whatever is in hand", () => {
    for (const hand of [0, 1]) {
      const { system, player, lay, held } = setup("pistol", "smg")
      player.weaponry.select(hand)
      lay("rifle")

      system.pickUp(player)

      // The rifle takes the big slot from the SMG; the pistol, in hand or not, is not touched.
      expect(held()).toEqual(["rifle", "pistol"])
      expect(player.weaponry.current!.id).toBe("rifle")
      expect(system.items.map((item) => item.runtime.id)).toEqual(["smg"])
    }
  })

  it("gives a pistol taken up its slot back: one thrown away does not take the place of the rifle", () => {
    const { system, player, lay, held } = setup("pistol", "smg")
    expect(system.drop(player)).toBe(true)
    expect(held()).toEqual(["smg", null])
    // Thrown ahead of the player, it lies within reach: taken back, it returns to its slot.
    expect(system.pickUp(player)).toBe(true)

    expect(held()).toEqual(["smg", "pistol"])
    expect(system.items).toHaveLength(0)
  })

  it("leaves a duplicate that has nothing to give", () => {
    const { system, player, lay } = setup("pistol")
    player.weaponry.current!.ammo = player.weaponry.current!.ammoMax
    lay("pistol")

    expect(system.pickUp(player)).toBe(false)
    expect(system.items).toHaveLength(1)
  })

  it("fits a picked-up weapon to the mods of who takes it", () => {
    const { system, player, registry, lay } = setup("pistol")
    player.mods.push("bigmag")
    const rifle = registry.require("rifle")
    lay("rifle", 1)

    expect(system.pickUp(player)).toBe(true)

    const held = player.weaponry.current!
    expect(held.id).toBe("rifle")
    expect(held.magSize).toBe(Math.round((rifle.stats.mag ?? 0) * 1.4))
    expect(held.ammoMax).toBe(Math.round((rifle.stats.ammoMax ?? 0) * 1.4))
    expect(held.ammo).toBe(held.ammoMax)
  })

  it("keeps the tunes of a ground weapon when fitting it to the carrier mods", () => {
    const { system, player, registry } = setup("pistol")
    player.mods.push("bigmag")
    const runtime = registry.createInstance("rifle", { rarityIdx: 2 })
    expect(runtime.tune("magazine", [])).toBe(true)
    expect(runtime.tune("magazine", [])).toBe(true)
    runtime.magSize = runtime.magazine([])
    runtime.mag = runtime.magSize
    system.add(runtime, 1, 0, 0)

    expect(system.pickUp(player)).toBe(true)

    const held = player.weaponry.current!
    expect(held.tunes).toEqual({ magazine: 2 })
    expect(held.magSize).toBe(runtime.magazine(player.mods))
    expect(held.mag).toBe(held.magSize)
    expect(held.ammo).toBe(held.ammoMax)
  })

  it("drops the weapon in hand with its ammunition", () => {
    const { system, player, held } = setup("axe", "smg")
    player.weaponry.current!.mag = 3

    expect(system.drop(player)).toBe(true)

    expect(held()).toEqual(["smg", null])
    expect(player.weaponry.current!.id).toBe("smg")
    expect(system.items[0].runtime.mag).toBe(3)
    expect(system.drop(player)).toBe(true)
    expect(player.weaponry.current).toBeNull()
    expect(system.drop(player)).toBe(false)
  })
})
