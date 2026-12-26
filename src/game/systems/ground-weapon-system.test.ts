import { describe, expect, it } from 'vitest'
import { EventBus } from '../core/event-bus.ts'
import { Player } from '../entities/player/player.ts'
import { createWeaponRegistry } from '../weapons/weapon-arsenal.ts'
import { World } from '../world/world.ts'
import { GroundWeaponSystem } from './ground-weapon-system.ts'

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
  it('picks up the weapon within reach and holds it', () => {
    const { system, player, lay, held } = setup('pistol')
    lay('rifle', 1)

    expect(system.pickUp(player)).toBe(true)

    expect(held()).toEqual(['rifle', 'pistol'])
    expect(player.weaponry.current!.id).toBe('rifle')
    expect(system.items).toEqual([])
  })

  it('leaves what is out of reach', () => {
    const { system, player, lay } = setup('pistol')
    lay('rifle', 3)

    expect(system.pickUp(player)).toBe(false)
    expect(system.items).toHaveLength(1)
  })

  it('leaves behind the carried weapon of the same size', () => {
    const { system, player, lay, held } = setup('pistol', 'smg')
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
