import { describe, expect, it } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { createWeaponRegistry } from '../../weapons/weapon-arsenal.ts'
import { Player, REVIVE_GRACE, SECOND_WINDS } from './player.ts'

describe('Player second winds', () => {
  const fallen = () => {
    const player = new Player({ events: new EventBus() })
    player.weaponry.giveWeapon(createWeaponRegistry(), 'pistol')
    player.die()
    return player
  }

  it('gets back up with its weapons and a short immunity', () => {
    const player = fallen()
    expect(player.revive()).toBe(true)
    expect(player.alive).toBe(true)
    expect(player.hp).toBe(player.maxHp)
    expect(player.invuln).toBe(REVIVE_GRACE)
    expect(player.weaponry.length).toBe(1)
    expect(player.winds).toBe(SECOND_WINDS - 1)
  })

  it('is out once they are spent', () => {
    const player = fallen()

    for (let used = 0; used < SECOND_WINDS; used++) {
      player.revive()
      player.die()
    }

    expect(player.out).toBe(true)
    expect(player.revive()).toBe(false)
  })
})
