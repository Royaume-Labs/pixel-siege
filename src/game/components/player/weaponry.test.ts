import { describe, expect, it } from 'vitest'
import { LEGACY_COMBAT_TUNING } from '../../data/weapon-profiles.ts'
import { createWeaponRegistry } from '../../weapons/weapon-arsenal.ts'
import { MELEE_SLOT, Weaponry } from './weaponry.ts'

function setup() {
  const registry = createWeaponRegistry()
  const weaponry = new Weaponry()
  return { registry, weaponry }
}

describe('Weaponry', () => {
  it('starts with an empty inventory and idle timers', () => {
    const { weaponry } = setup()

    expect(weaponry.weapons).toEqual([null, null, null])
    expect(weaponry.current).toBeNull()
    expect(weaponry.length).toBe(0)
    expect(weaponry.fireCd).toBe(0)
    expect(weaponry.reloadT).toBe(0)
    expect(weaponry.swapT).toBe(0)
    expect(weaponry.swingT).toBe(0)
    expect(weaponry.swingDur).toBe(0.3)
    expect(weaponry.switchDelay).toBe(LEGACY_COMBAT_TUNING.switchDelay)
  })

  it('adds a weapon, equips it when it has the best tier and reports the outcome', () => {
    const { registry, weaponry } = setup()

    const first = weaponry.giveWeapon(registry, 'pistol')
    expect(first.added).toBe(true)
    expect(first.equipped).toBe(false)
    expect(weaponry.current!.id).toBe('pistol')

    // SMG has a higher tier than the pistol: auto-equipped silently.
    const second = weaponry.giveWeapon(registry, 'smg')
    expect(second.equipped).toBe(true)
    expect(weaponry.curW).toBe(1)
    expect(weaponry.swapT).toBe(LEGACY_COMBAT_TUNING.switchDelay)

    // The axe is tier 2, higher than the SMG tier 1.
    const third = weaponry.giveWeapon(registry, 'axe')
    expect(third.equipped).toBe(true)
    expect(third.dropped).toBeNull()
    expect(weaponry.curW).toBe(MELEE_SLOT)
    expect(weaponry.length).toBe(3)
  })

  it('replaces the gun in hand when both gun slots are full', () => {
    const { registry, weaponry } = setup()
    weaponry.giveWeapon(registry, 'pistol')
    weaponry.giveWeapon(registry, 'smg')
    weaponry.select(0)

    const outcome = weaponry.giveWeapon(registry, 'shotgun')

    expect(outcome.dropped!.id).toBe('pistol')
    expect(outcome.equipped).toBe(true)
    expect(weaponry.weapons.map((weapon) => weapon?.id)).toEqual([
      'shotgun',
      'smg',
      undefined,
    ])
  })

  it('replaces the last held gun when the melee weapon is in hand', () => {
    const { registry, weaponry } = setup()
    weaponry.giveWeapon(registry, 'pistol')
    weaponry.giveWeapon(registry, 'smg')
    weaponry.giveWeapon(registry, 'axe')
    weaponry.select(1)
    weaponry.select(MELEE_SLOT)

    const outcome = weaponry.giveWeapon(registry, 'shotgun')

    expect(outcome.dropped!.id).toBe('smg')
    expect(weaponry.weapons[1]!.id).toBe('shotgun')
    expect(weaponry.current!.id).toBe('axe')
  })

  it('keeps one melee weapon, outside the two gun slots', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('axe'))

    expect(weaponry.pushStartingWeapon(registry.createInstance('axe'))).toBe(
      false,
    )
    weaponry.giveWeapon(registry, 'pistol')
    weaponry.giveWeapon(registry, 'smg')
    expect(weaponry.length).toBe(3)
    expect(weaponry.pushStartingWeapon(registry.createInstance('rifle'))).toBe(
      false,
    )
  })

  it('selects slot 3 for the melee weapon and skips empty slots when cycling', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('pistol'))
    weaponry.pushStartingWeapon(registry.createInstance('axe'))

    expect(weaponry.select(1)).toBe(false)
    expect(weaponry.cycle(1)).toBe(true)
    expect(weaponry.curW).toBe(MELEE_SLOT)
    expect(weaponry.cycle(1)).toBe(true)
    expect(weaponry.curW).toBe(0)
  })

  it('upgrades the rarity of a duplicate and refills its ammunition', () => {
    const { registry, weaponry } = setup()
    weaponry.giveWeapon(registry, 'pistol', { rarityIdx: 0 })
    const pistol = weaponry.current
    pistol!.ammo = 10

    const upgrade = weaponry.giveWeapon(registry, 'pistol', { rarityIdx: 2 })
    expect(upgrade).toMatchObject({
      added: false,
      upgraded: true,
      ammoAdded: 0,
      equipped: false,
    })
    expect(pistol!.rarity.id).toBe('rare')
    expect(pistol!.ammo).toBe(10)

    const duplicate = weaponry.giveWeapon(registry, 'pistol', { rarityIdx: 2 })
    expect(duplicate.added).toBe(false)
    expect(duplicate.upgraded).toBe(false)
    expect(duplicate.ammoAdded).toBe(34)
    expect(pistol!.ammo).toBe(44)
    expect(weaponry.length).toBe(1)
  })

  it('passes the ammo factor and mods when creating a runtime', () => {
    const { registry, weaponry } = setup()

    const outcome = weaponry.giveWeapon(registry, 'pistol', {
      ammoFactor: 0.5,
      mods: ['bigmag'],
    })

    expect(outcome.weapon.ammo).toBe(67)
    expect(outcome.weapon.magSize).toBe(17)
  })

  it('adds a starting weapon without the auto-equip rule', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('pistol'))
    weaponry.pushStartingWeapon(registry.createInstance('rifle'))

    expect(weaponry.length).toBe(2)
    expect(weaponry.curW).toBe(0)
    expect(weaponry.current!.id).toBe('pistol')
  })

  it('selects a weapon slot and arms the swap timers', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('pistol'))
    weaponry.pushStartingWeapon(registry.createInstance('smg'))
    weaponry.reloadT = 0.4
    weaponry.fireCd = 0

    expect(weaponry.select(2)).toBe(false)
    expect(weaponry.select(-1)).toBe(false)
    expect(weaponry.select(0)).toBe(false)
    expect(weaponry.reloadT).toBe(0.4)

    expect(weaponry.select(1)).toBe(true)
    expect(weaponry.curW).toBe(1)
    expect(weaponry.reloadT).toBe(0)
    expect(weaponry.swapT).toBe(LEGACY_COMBAT_TUNING.switchDelay)
    expect(weaponry.fireCd).toBe(LEGACY_COMBAT_TUNING.switchFireCooldown)
  })

  it('cycles only when the player owns several weapons and wraps around', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('pistol'))
    expect(weaponry.cycle(1)).toBe(false)

    weaponry.pushStartingWeapon(registry.createInstance('smg'))
    expect(weaponry.cycle(1)).toBe(true)
    expect(weaponry.curW).toBe(1)
    expect(weaponry.cycle(1)).toBe(true)
    expect(weaponry.curW).toBe(0)
    expect(weaponry.cycle(-1)).toBe(true)
    expect(weaponry.curW).toBe(1)
  })

  it('starts a reload only when the magazine is not full and ammo remains', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('pistol'))
    const pistol = weaponry.current

    expect(weaponry.beginReload([])).toEqual({
      started: false,
      empty: false,
      instant: false,
    })

    pistol!.mag = 4
    const started = weaponry.beginReload(['fastreload'])
    expect(started).toEqual({ started: true, empty: false, instant: false })
    expect(weaponry.reloadT).toBeCloseTo(0.95 * 0.65)
    expect(weaponry.reloadDur).toBeCloseTo(0.95 * 0.65)

    // Already reloading: a second request is ignored.
    expect(weaponry.beginReload([]).started).toBe(false)

    weaponry.reloadT = 0
    pistol!.ammo = 0
    expect(weaponry.beginReload([])).toEqual({
      started: false,
      empty: true,
      instant: false,
    })
  })

  it('never reloads a melee weapon with infinite stores', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('axe'))

    expect(weaponry.beginReload([]).started).toBe(false)
    expect(weaponry.reloadT).toBe(0)
  })

  it('refills the magazine instantly when the reserve is unlimited', () => {
    const { registry, weaponry } = setup()
    const runtime = registry.createInstance('pistol')
    // Simulate an unlimited-reserve definition with a finite magazine.
    runtime.definition = {
      ...runtime.definition,
      stats: { ...runtime.definition.stats, ammoMax: Infinity },
    }
    runtime.mag = 2
    weaponry.pushStartingWeapon(runtime)

    expect(weaponry.beginReload([])).toEqual({
      started: false,
      empty: false,
      instant: true,
    })
    expect(runtime.mag).toBe(12)
    expect(runtime.ammo).toBe(96)
  })

  it('finishes a reload by taking rounds from the reserve', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('pistol'))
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

  it('completes a reload when its timer elapses during tick', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('pistol'))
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

  it('decays the fire, swap and swing timers without going below zero', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('axe'))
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

  it('consumes a round and arms the shot cooldown', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('pistol'))

    weaponry.consumeShot(0.26)

    expect(weaponry.current!.mag).toBe(11)
    expect(weaponry.fireCd).toBe(0.26)

    const empty = new Weaponry()
    expect(() => empty.consumeShot(1)).not.toThrow()
  })

  it('resets every field', () => {
    const { registry, weaponry } = setup()
    weaponry.pushStartingWeapon(registry.createInstance('pistol'))
    weaponry.curW = 0
    weaponry.fireCd = 1
    weaponry.reloadT = 1
    weaponry.swapT = 1
    weaponry.swingT = 1

    weaponry.reset()

    expect(weaponry.weapons).toEqual([null, null, null])
    expect(weaponry.curW).toBe(0)
    expect(weaponry.fireCd).toBe(0)
    expect(weaponry.reloadT).toBe(0)
    expect(weaponry.reloadDur).toBe(0)
    expect(weaponry.swapT).toBe(0)
    expect(weaponry.swingT).toBe(0)
    expect(weaponry.current).toBeNull()
  })
})
