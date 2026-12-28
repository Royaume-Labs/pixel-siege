import { describe, expect, it, vi } from 'vitest'
import { Game } from '@/game/core/game'
import { restoreKit } from '@/game/run/kit'
import { createBoxWorld } from '@/game/systems/player/player-test-world'

function run() {
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    world: createBoxWorld(),
  })
  game.startRun()
  return game
}

describe('restoreKit', () => {
  it('keeps leveled mods and the workbench upgrades of a saved weapon', () => {
    const game = run()
    const rifle = game.weaponRegistry.require('rifle')
    const tunes = { damage: 4, magazine: 2, rate: 3, reload: 1 }
    const tags = { boughtWave: 2, boughtPrice: 1200 }

    expect(() =>
      restoreKit(game, {
        weapons: [{ id: 'rifle', rarity: 2, mag: 70, ammo: 300, tunes, tags }],
        mods: ['bigmag:2', 'hawk:2'],
        guard: 0,
      }),
    ).not.toThrow()

    const player = game.player!
    expect(player.mods).toEqual(['bigmag:2', 'hawk:2'])

    const weapon = player.weaponry.current!
    expect(weapon.id).toBe('rifle')
    expect(weapon.tunes).toEqual(tunes)
    expect(weapon.tags).toEqual(tags)
    expect(weapon.rarityIdx).toBe(2)
    expect(weapon.magSize).toBe(weapon.magazine(player.mods))
    expect(weapon.ammoMax).toBe(Math.round((rifle.stats.ammoMax ?? 0) * 1.8))
    expect(weapon.mag).toBe(70)
    expect(weapon.ammo).toBe(300)
    game.endRun()
  })
})
