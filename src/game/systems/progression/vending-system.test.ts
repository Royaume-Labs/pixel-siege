import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { Player } from '../../entities/player/player.ts'
import { createWeaponRegistry } from '../../weapons/weapon-arsenal.ts'
import { VendingSystem } from './vending-system.ts'

function setup(score = 0) {
  const state = { score }
  const vending = new VendingSystem({
    seed: 'SHOP',
    world: {
      spawn: { x: 0, z: 0 },
      halfExtent: 640,
      spawnManager: { isFreeSpot: () => true },
    },
    score: () => state.score,
    wave: () => 1,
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

  it('sells nothing without the credits, then takes them', () => {
    const { vending, player, context, machine, state } = setup()
    expect(vending.buy(machine('shield'), context)).toBe(false)
    state.score = 2000
    expect(vending.credits).toBe(200)
    expect(vending.buy(machine('shield'), context)).toBe(true)
    expect(player.guard).toBe(50)
    expect(vending.credits).toBe(50)
  })

  it('does not hand a weapon over the counter', () => {
    const { vending, player, context, machine } = setup(5000)
    expect(vending.buy(machine('weapon'), context)).toBe(false)
    expect(player.weaponry.length).toBe(0)
    expect(vending.credits).toBe(500)
  })

  it('delivers a ROY purchase only once it is paid', async () => {
    const { vending, player, context, machine } = setup()
    const wallet = { enabled: true, balance: 0, pay: vi.fn() }
    wallet.pay.mockResolvedValueOnce('insufficient')
    wallet.pay.mockResolvedValueOnce('paid')
    const buy = () => vending.buyWithWallet(wallet, machine('shield'), context)
    expect(await buy()).toBe('insufficient')
    expect(player.guard).toBe(0)
    expect(await buy()).toBe('paid')
    expect(player.guard).toBe(50)
    expect(wallet.pay).toHaveBeenLastCalledWith('shield', 1)
    expect(vending.spent).toBe(0)
  })
})
