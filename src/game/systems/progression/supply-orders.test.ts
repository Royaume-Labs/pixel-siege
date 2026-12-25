import { describe, expect, it } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { Player } from '../../entities/player/player.ts'
import { createWeaponRegistry } from '../../weapons/weapon-arsenal.ts'
import { landed, SupplyOrders } from './supply-orders.ts'

function setup(wave = 9, money = 10_000) {
  const state = { wave, money }
  const orders = new SupplyOrders({
    seed: 'DROP',
    wave: () => state.wave,
    loot: 1,
    prices: () => ({ weapon: 300, supply: 150 }),
    pay: (price) => {
      if (state.money < price) return false
      state.money -= price
      return true
    },
    isFreeSpot: () => true,
  })
  const player = new Player({ events: new EventBus() })
  const context = {
    player,
    weapons: createWeaponRegistry(),
    ammoFactor: 1,
    addScore: () => {},
  }
  const buyer = { x: 0, z: 0 }
  return { orders, state, player, context, buyer }
}

describe('SupplyOrders', () => {
  it('opens only during the wave before a mega boss', () => {
    const { orders, state } = setup(8)
    expect(orders.offers()).toEqual([])
    expect(orders.opensAt).toBe(9)
    state.wave = 9
    expect(orders.offers().map(({ content }) => content.type)).toEqual([
      'weapon',
      'weapon',
      expect.stringMatching(/ammo|shield/),
    ])
    state.wave = 10
    expect(orders.open).toBe(false)
    expect(orders.opensAt).toBe(19)
  })

  it('sells two of the three, and two again before the next boss', () => {
    const { orders, state, buyer } = setup()
    expect(orders.order(0, buyer, 0)).toBe(true)
    expect(orders.order(0, buyer, 0)).toBe(false)
    expect(orders.order(1, buyer, 0)).toBe(true)
    expect(orders.order(2, buyer, 0)).toBe(false)
    expect(orders.left).toBe(0)
    state.wave = 19
    expect(orders.left).toBe(2)
  })

  it('sends nothing that is not paid', () => {
    const { orders, buyer } = setup(9, 0)
    expect(orders.order(0, buyer, 0)).toBe(false)
    expect(orders.deliveries).toEqual([])
    expect(orders.left).toBe(2)
  })

  it('gives the content once the crate has landed and is taken', () => {
    const { orders, player, context, buyer } = setup()
    orders.order(0, buyer, 0)
    const [delivery] = orders.deliveries
    expect(player.weaponry.length).toBe(0)
    expect(orders.claim(delivery, context)).toBe(false)
    orders.update(8)
    expect(landed(delivery)).toBe(true)
    expect(orders.crateNear(delivery)).toBe(delivery)
    expect(orders.claim(delivery, context)).toBe(true)
    expect(player.weaponry.length).toBe(1)
    expect(orders.deliveries).toEqual([])
  })

  it('delivers again what a saved game had paid for', () => {
    const first = setup()
    first.orders.order(1, first.buyer, 0)
    const resumed = setup()
    resumed.orders.restore(first.orders.save(), resumed.buyer, 0)
    expect(resumed.orders.left).toBe(1)
    expect(resumed.orders.offers()[1].taken).toBe(true)
    expect(resumed.orders.deliveries).toHaveLength(1)
  })
})
