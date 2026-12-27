import { describe, expect, it } from 'vitest'
import { EventBus } from '@/game/core/event-bus'
import { Player } from '@/game/entities/player/player'
import { createWeaponRegistry } from '@/game/weapons/weapon-arsenal'
import { World } from '@/game/world/world'
import { GroundWeaponSystem } from '@/game/systems/ground-weapon-system'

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

describe('GroundWeaponSystem', () => {
  it('picks up the weapon within reach and holds it, leaving the weapon in hand where it lay', () => {
    const { system, player, lay, held } = setup('pistol')
    lay('rifle', 1)

    expect(system.pickUp(player)).toBe(true)

    // The rifle takes the place of the pistol in hand: same slot, the other one on the ground.
    expect(held()).toEqual([null, 'rifle'])
    expect(player.weaponry.current!.id).toBe('rifle')
    expect(system.items.map((item) => item.runtime.id)).toEqual(['pistol'])
  })

  it('leaves what is out of reach', () => {
    const { system, player, lay } = setup('pistol')
    lay('rifle', 3)

    expect(system.pickUp(player)).toBe(false)
    expect(system.items).toHaveLength(1)
  })

  it('replaces the weapon in hand, whatever its size', () => {
    const { system, player, lay, held } = setup('pistol', 'smg')
    lay('rifle')

    system.pickUp(player)

    expect(held()).toEqual(['smg', 'rifle'])
    expect(player.weaponry.current!.id).toBe('rifle')
    expect(system.items.map((item) => item.runtime.id)).toEqual(['pistol'])
  })

  it('replaces the other weapon when it is the one in hand', () => {
    const { system, player, lay, held } = setup('pistol', 'smg')
    player.weaponry.select(0)
    lay('rifle')

    system.pickUp(player)

    expect(held()).toEqual(['rifle', 'pistol'])
    expect(system.items.map((item) => item.runtime.id)).toEqual(['smg'])
  })

  it('leaves a duplicate that has nothing to give', () => {
    const { system, player, lay } = setup('pistol')
    player.weaponry.current!.ammo = player.weaponry.current!.ammoMax
    lay('pistol')

    expect(system.pickUp(player)).toBe(false)
    expect(system.items).toHaveLength(1)
  })

  it('drops the weapon in hand with its ammunition', () => {
    const { system, player, held } = setup('axe', 'smg')
    player.weaponry.current!.mag = 3

    expect(system.drop(player)).toBe(true)

    expect(held()).toEqual(['smg', null])
    expect(player.weaponry.current!.id).toBe('smg')
    expect(system.items[0].runtime.mag).toBe(3)
    expect(system.drop(player)).toBe(true)
    expect(player.weaponry.current).toBeNull()
    expect(system.drop(player)).toBe(false)
  })
})
