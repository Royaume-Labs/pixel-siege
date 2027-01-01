import { describe, expect, it } from "vitest"
import { TUNES } from "@/game/data/stations"
import { COMBAT_TUNING } from "@/game/data/weapon-profiles"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { MAIN_SLOT, SIDE_SLOT, Weaponry } from "@/game/components/player/weaponry"

const setup = () => {
  const registry = createWeaponRegistry()
  const weaponry = new Weaponry()
  return { registry, weaponry }
}

describe("Weaponry", () => {
  it("puts big weapons and small ones in their own slot", () => {
    const { registry, weaponry } = setup()

    const first = weaponry.giveWeapon(registry, "pistol")
    expect(first.added).toBe(true)
    expect(weaponry.curW).toBe(SIDE_SLOT)

    // SMG has a higher tier than the pistol: auto-equipped silently.
    const second = weaponry.giveWeapon(registry, "smg")
    expect(second.equipped).toBe(true)
    expect(second.dropped).toBeNull()
    expect(weaponry.curW).toBe(MAIN_SLOT)
    expect(weaponry.swapT).toBe(COMBAT_TUNING.switchDelay)
    expect(weaponry.length).toBe(2)
  })

  it("carries no third weapon: the one of the same size is left behind", () => {
    const { registry, weaponry } = setup()
    weaponry.giveWeapon(registry, "axe")
    weaponry.giveWeapon(registry, "smg")

    expect(weaponry.giveWeapon(registry, "pistol").dropped!.id).toBe("axe")
    expect(weaponry.giveWeapon(registry, "shotgun").dropped!.id).toBe("smg")
    expect(weaponry.weapons.map((weapon) => weapon?.id)).toEqual(["shotgun", "pistol"])
    expect(weaponry.pushStartingWeapon(registry.createInstance("rifle"))).toBe(false)
  })

  it("skips the empty slot when cycling", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("axe"))

    expect(weaponry.select(MAIN_SLOT)).toBe(false)
    expect(weaponry.cycle(1)).toBe(false)
    expect(weaponry.curW).toBe(SIDE_SLOT)
  })

  it("upgrades the rarity of a duplicate and refills its ammunition", () => {
    const { registry, weaponry } = setup()
    weaponry.giveWeapon(registry, "pistol", { rarityIdx: 0 })
    const pistol = weaponry.current
    pistol!.ammo = 10

    const upgrade = weaponry.giveWeapon(registry, "pistol", { rarityIdx: 2 })
    expect(upgrade).toMatchObject({ added: false, upgraded: true, ammoAdded: 0, equipped: false })
    expect(pistol!.rarity.id).toBe("rare")
    expect(pistol!.ammo).toBe(10)

    const duplicate = weaponry.giveWeapon(registry, "pistol", { rarityIdx: 2 })
    expect(duplicate.added).toBe(false)
    expect(duplicate.upgraded).toBe(false)
    expect(duplicate.ammoAdded).toBe(34)
    expect(pistol!.ammo).toBe(44)
    expect(weaponry.length).toBe(1)
  })

  it("passes the ammo factor and mods when creating a runtime", () => {
    const { registry, weaponry } = setup()

    const outcome = weaponry.giveWeapon(registry, "pistol", {
      ammoFactor: 0.5,
      mods: ["bigmag"],
    })

    expect(outcome.weapon.ammo).toBe(67)
    expect(outcome.weapon.magSize).toBe(17)
  })

  it("adds a starting weapon without the auto-equip rule", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("pistol"))
    weaponry.pushStartingWeapon(registry.createInstance("rifle"))

    expect(weaponry.length).toBe(2)
    expect(weaponry.curW).toBe(SIDE_SLOT)
    expect(weaponry.current!.id).toBe("pistol")
  })

  it("selects a weapon slot and arms the swap timers", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("pistol"))
    weaponry.pushStartingWeapon(registry.createInstance("smg"))
    weaponry.reloadT = 0.4
    weaponry.fireCd = 0

    expect(weaponry.select(2)).toBe(false)
    expect(weaponry.select(-1)).toBe(false)
    expect(weaponry.select(SIDE_SLOT)).toBe(false)
    expect(weaponry.reloadT).toBe(0.4)

    expect(weaponry.select(MAIN_SLOT)).toBe(true)
    expect(weaponry.curW).toBe(MAIN_SLOT)
    expect(weaponry.reloadT).toBe(0)
    expect(weaponry.swapT).toBe(COMBAT_TUNING.switchDelay)
    expect(weaponry.fireCd).toBe(COMBAT_TUNING.switchFireCooldown)
  })

  it("never reloads a melee weapon with infinite stores", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("axe"))

    expect(weaponry.beginReload([]).started).toBe(false)
    expect(weaponry.reloadT).toBe(0)
  })

  it("refills the magazine instantly when the reserve is unlimited", () => {
    const { registry, weaponry } = setup()
    const runtime = registry.createInstance("pistol")
    // Simulate an unlimited-reserve definition with a finite magazine.
    runtime.definition = {
      ...runtime.definition,
      stats: { ...runtime.definition.stats, ammoMax: Infinity },
    }
    runtime.mag = 2
    weaponry.pushStartingWeapon(runtime)

    expect(weaponry.beginReload([])).toEqual({ started: false, empty: false, instant: true })
    expect(runtime.mag).toBe(12)
    expect(runtime.ammo).toBe(96)
  })

  it("finishes a reload by taking rounds from the reserve", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("pistol"))
    const pistol = weaponry.current

    pistol!.mag = 4
    expect(weaponry.finishReload()).toBe(true)
    expect(pistol!.mag).toBe(12)
    expect(pistol!.ammo).toBe(88)

    // Partial refill when the reserve is smaller than the magazine need.
    pistol!.mag = 10
    pistol!.ammo = 1
    weaponry.finishReload()
    expect(pistol!.mag).toBe(11)
    expect(pistol!.ammo).toBe(0)
  })

  it("keeps the best tunes of both weapons when taking a duplicate", () => {
    const { registry, weaponry } = setup()
    weaponry.giveWeapon(registry, "pistol")
    const carried = weaponry.current!
    expect(carried.tune("damage", [])).toBe(true)
    const ground = registry.createInstance("pistol")
    expect(ground.tune("magazine", [])).toBe(true)
    ground.mag = ground.magSize

    const outcome = weaponry.take(ground)

    expect(outcome).toEqual({ taken: true, dropped: null })
    expect(carried.tunes).toEqual({ damage: 1, magazine: 1 })
    expect(carried.magSize).toBe(Math.round(12 * (1 + TUNES.magazine.step)))
    expect(carried.mag).toBe(carried.magSize)
  })

  it("keeps what the carried weapon has mounted, and takes what a duplicate has on its empty mounts", () => {
    const { registry, weaponry } = setup()
    weaponry.giveWeapon(registry, "pistol")
    const carried = weaponry.current!
    carried.attachments = { muzzle: "compensator" }
    const ground = registry.createInstance("pistol")
    ground.attachments = { muzzle: "suppressor", side: "laser" }
    ground.mag = 0
    ground.ammo = 0

    // Nothing to give but a laser: the duplicate is taken for it.
    expect(weaponry.take(ground)).toEqual({ taken: true, dropped: null })
    expect(carried.attachments).toEqual({ muzzle: "compensator", side: "laser" })
    expect(carried.effective).toEqual({ accuracy: 1, reload: -1, rate: 1, damage: -1 })

    // The same mounts, nothing more to give: not taken.
    const same = registry.createInstance("pistol")
    same.attachments = { muzzle: "compensator", side: "laser" }
    same.mag = 0
    same.ammo = 0
    expect(weaponry.take(same)).toEqual({ taken: false, dropped: null })
  })

  it("gives a weapon taken up the slot of its size, whatever is in hand", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("smg"))
    weaponry.pushStartingWeapon(registry.createInstance("pistol"))
    weaponry.select(SIDE_SLOT)

    // The pistol is thrown away: the rifle stays in hand.
    const thrown = weaponry.drop()!
    expect(thrown.id).toBe("pistol")
    expect(weaponry.curW).toBe(MAIN_SLOT)

    // Taken back, it returns to its slot and leaves the rifle alone.
    expect(weaponry.take(thrown)).toEqual({ taken: true, dropped: null })
    expect(weaponry.weapons.map((weapon) => weapon?.id)).toEqual(["smg", "pistol"])
    expect(weaponry.curW).toBe(SIDE_SLOT)

    // A big weapon in hand does not change that: a pistol still goes beside it.
    weaponry.select(MAIN_SLOT)
    expect(weaponry.take(registry.createInstance("magnum-revolver"))).toMatchObject({
      taken: true,
      dropped: { id: "pistol" },
    })
    expect(weaponry.weapons.map((weapon) => weapon?.id)).toEqual(["smg", "magnum-revolver"])

    // A rifle taken up while the pistol is in hand replaces the rifle carried, not the pistol.
    expect(weaponry.take(registry.createInstance("shotgun"))).toMatchObject({
      taken: true,
      dropped: { id: "smg" },
    })
    expect(weaponry.weapons.map((weapon) => weapon?.id)).toEqual(["shotgun", "magnum-revolver"])
    expect(weaponry.curW).toBe(MAIN_SLOT)
  })
})
