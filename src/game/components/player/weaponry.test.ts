import { describe, expect, it } from "vitest"
import { TUNES } from "@/game/data/stations"
import { COMBAT_TUNING } from "@/game/data/weapon-profiles"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { MAIN_SLOT, SIDE_SLOT, Weaponry } from "@/game/components/player/weaponry"

function setup() {
  const registry = createWeaponRegistry()
  const weaponry = new Weaponry()
  return { registry, weaponry }
}

describe("Weaponry", () => {
  it("starts with an empty inventory and idle timers", () => {
    const { weaponry } = setup()

    expect(weaponry.weapons).toEqual([null, null])
    expect(weaponry.current).toBeNull()
    expect(weaponry.length).toBe(0)
    expect(weaponry.fireCd).toBe(0)
    expect(weaponry.reloadT).toBe(0)
    expect(weaponry.swapT).toBe(0)
    expect(weaponry.swingT).toBe(0)
    expect(weaponry.swingDur).toBe(0.3)
    expect(weaponry.switchDelay).toBe(COMBAT_TUNING.switchDelay)
  })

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

  it("cycles only when the player owns several weapons and wraps around", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("pistol"))
    expect(weaponry.cycle(1)).toBe(false)

    weaponry.pushStartingWeapon(registry.createInstance("smg"))
    expect(weaponry.cycle(1)).toBe(true)
    expect(weaponry.curW).toBe(MAIN_SLOT)
    expect(weaponry.cycle(1)).toBe(true)
    expect(weaponry.curW).toBe(SIDE_SLOT)
    expect(weaponry.cycle(-1)).toBe(true)
    expect(weaponry.curW).toBe(MAIN_SLOT)
  })

  it("starts a reload only when the magazine is not full and ammo remains", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("pistol"))
    const pistol = weaponry.current

    expect(weaponry.beginReload([])).toEqual({ started: false, empty: false, instant: false })

    pistol!.mag = 4
    const started = weaponry.beginReload(["fastreload"])
    expect(started).toEqual({ started: true, empty: false, instant: false })
    expect(weaponry.reloadT).toBeCloseTo(0.95 * 0.65)
    expect(weaponry.reloadDur).toBeCloseTo(0.95 * 0.65)

    // Already reloading: a second request is ignored.
    expect(weaponry.beginReload([]).started).toBe(false)

    weaponry.reloadT = 0
    pistol!.ammo = 0
    expect(weaponry.beginReload([])).toEqual({ started: false, empty: true, instant: false })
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

  it("completes a reload when its timer elapses during tick", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("pistol"))
    const pistol = weaponry.current
    pistol!.mag = 0

    weaponry.beginReload([])
    expect(weaponry.tick(0.5)).toEqual({ reloadFinished: false })
    expect(weaponry.reloadT).toBeCloseTo(0.45)

    expect(weaponry.tick(0.5)).toEqual({ reloadFinished: true })
    expect(weaponry.reloadT).toBe(0)
    expect(pistol!.mag).toBe(12)
    expect(pistol!.ammo).toBe(84)

    expect(weaponry.tick(0.1)).toEqual({ reloadFinished: false })
  })

  it("decays the fire, swap and swing timers without going below zero", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("axe"))
    weaponry.fireCd = 0.1
    weaponry.swapT = 0.05
    weaponry.swingT = 0.2

    weaponry.tick(0.06)

    expect(weaponry.fireCd).toBeCloseTo(0.04)
    expect(weaponry.swapT).toBe(0)
    expect(weaponry.swingT).toBeCloseTo(0.14)

    weaponry.tick(1)
    expect(weaponry.fireCd).toBe(0)
    expect(weaponry.swingT).toBe(0)
  })

  it("consumes a round and arms the shot cooldown", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("pistol"))

    weaponry.consumeShot(0.26)

    expect(weaponry.current!.mag).toBe(11)
    expect(weaponry.fireCd).toBe(0.26)

    const empty = new Weaponry()
    expect(() => empty.consumeShot(1)).not.toThrow()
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

  it("gives a weapon taken up the slot of its size with nothing in hand", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("smg"))
    const thrown = weaponry.drop()!
    expect(thrown.id).toBe("smg")
    expect(weaponry.current).toBeNull()

    // With nothing in hand, a blade goes to its own slot, and the rifle back to its.
    expect(weaponry.take(registry.createInstance("axe"))).toEqual({ taken: true, dropped: null })
    expect(weaponry.weapons[0]).toBeNull()
    expect(weaponry.weapons[1]!.id).toBe("axe")
    expect(weaponry.curW).toBe(SIDE_SLOT)

    expect(weaponry.take(thrown)).toEqual({ taken: true, dropped: null })
    expect(weaponry.weapons.map((weapon) => weapon?.id)).toEqual(["smg", "axe"])
    expect(weaponry.curW).toBe(MAIN_SLOT)
  })

  it("resets every field", () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance("pistol"))
    weaponry.curW = 1
    weaponry.fireCd = 1
    weaponry.reloadT = 1
    weaponry.swapT = 1
    weaponry.swingT = 1

    weaponry.reset()

    expect(weaponry.weapons).toEqual([null, null])
    expect(weaponry.curW).toBe(0)
    expect(weaponry.fireCd).toBe(0)
    expect(weaponry.reloadT).toBe(0)
    expect(weaponry.reloadDur).toBe(0)
    expect(weaponry.swapT).toBe(0)
    expect(weaponry.swingT).toBe(0)
    expect(weaponry.current).toBeNull()
  })
})
