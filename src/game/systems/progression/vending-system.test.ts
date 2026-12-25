import { describe, expect, it } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { Player } from '../../entities/player/player.ts'
import { createWeaponRegistry } from '../../weapons/weapon-arsenal.ts'
import { VendingSystem } from './vending-system.ts'

function setup(kills = 0) {
  const state = { kills, wave: 1 }
  const vending = new VendingSystem({
    seed: 'SHOP',
    world: {
      spawn: { x: 0, z: 0 },
      halfExtent: 640,
      spawnManager: { isFreeSpot: () => true },
    },
    kills: () => state.kills,
    wave: () => state.wave,
  })
  const player = new Player({ events: new EventBus() })
  const context = {
    player,
    weapons: createWeaponRegistry(),
    ammoFactor: 1,
    addScore: () => {},
  }
  const machine = (kind: string) =>
    vending.machines.find((machine) => machine.kind === kind)!
  return { vending, player, context, machine, state }
}

describe('VendingSystem', () => {
  it('stands one of each by the spawn and more across the map', () => {
    const { vending } = setup()
    expect(vending.machines.slice(0, 4).map(({ kind }) => kind)).toEqual([
      'weapon',
      'ammo',
      'shield',
      'upgrade',
    ])
    expect(vending.machines).toHaveLength(4 + 16)
    expect(setup().vending.machines).toEqual(vending.machines)
  })

  it('takes the fictive ROY that the kills earned', () => {
    const { vending, state } = setup()
    expect(vending.pay(150)).toBe(false)
    state.kills = 20
    expect(vending.pay(150)).toBe(true)
    expect(vending.credits).toBe(50)
  })

  it('gives a free refill once a wave', () => {
    const { vending, player, context, machine, state } = setup()
    expect(vending.buy(machine('shield'), context)).toBe(true)
    expect(player.guard).toBe(50)
    expect(vending.used('shield')).toBe(true)
    expect(vending.buy(machine('shield'), context)).toBe(false)
    expect(vending.buy(machine('ammo'), context)).toBe(true)
    state.wave = 2
    expect(vending.buy(machine('shield'), context)).toBe(true)
    expect(vending.spent).toBe(0)
  })

  it('does not hand a weapon over the counter', () => {
    const { vending, player, context, machine } = setup(50)
    expect(vending.buy(machine('weapon'), context)).toBe(false)
    expect(player.weaponry.length).toBe(0)
    expect(vending.credits).toBe(500)
  })
})
