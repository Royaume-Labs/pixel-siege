import { describe, expect, it } from 'vitest'
import type { Actor } from '@/game/entities/actor'
import { createEnemy, pressFire, setup } from '@/game/systems/combat/combat-test-helper'

describe('the pierce tune', () => {
  /** Tough zombies in a line down the ray of the tests. */
  const line = (count: number) =>
    Array.from({ length: count }, (_, at) =>
      createEnemy({
        id: 2 + at,
        position: { x: 0, y: 0, z: 4 * (at + 1) },
        maxHp: 1000,
        height: 4,
      }),
    )
  const health = (ctx: ReturnType<typeof setup>) => (ctx.enemies as Actor[]).map(({ hp }) => hp)
  /**
   * Draws at 0.5, so nothing scatters and the kick goes straight up; the
   * fourth is that of the tune, `ofTheTune`, when a bullet draws it.
   */
  const draws = (ofTheTune = 0.5) => {
    const values = [0.5, 0.5, 0.5, ofTheTune]
    return {
      random: () => values.shift() ?? 0.5,
      count: () => 4 - values.length,
    }
  }

  it('lets a bullet through one zombie at the first level, two at the second, at full damage', () => {
    // A common weapon opens one level of it, as of any characteristic.
    const one = setup({
      weapons: ['pistol'],
      enemies: line(4),
      random: draws(0.1).random,
    })
    const common = one.player.weaponry.current!
    expect(common.tune('pierce', [])).toBe(true)
    expect(common.tune('pierce', [])).toBe(false)

    pressFire(one)

    const shot = one.registry.damageOf(common, [])
    expect(health(one)).toEqual([1000 - shot, 1000 - shot, 1000, 1000])

    const two = setup({
      weapons: [['pistol', { rarityIdx: 1 }]],
      enemies: line(5),
      random: draws(0.1).random,
    })
    const uncommon = two.player.weaponry.current!
    expect(uncommon.tune('pierce', [])).toBe(true)
    expect(uncommon.tune('pierce', [])).toBe(true)
    expect(uncommon.tune('pierce', [])).toBe(false)

    pressFire(two)

    const whole = two.registry.damageOf(uncommon, [])
    expect(health(two)).toEqual([1000 - whole, 1000 - whole, 1000 - whole, 1000, 1000])
  })

  it('stops the bullet when the draw fails', () => {
    const ctx = setup({
      weapons: ['pistol'],
      enemies: line(3),
      random: draws(0.9).random,
    })
    ctx.player.weaponry.current!.tune('pierce', [])

    pressFire(ctx)

    expect(health(ctx)).toEqual([974, 1000, 1000])
  })

  it('draws the chance only once the weapon has the tune, and only on a zombie', () => {
    // The kick, then the two draws of the spread: as many as a shot drew before the tune.
    const plain = draws()
    const without = setup({
      weapons: ['pistol'],
      enemies: line(2),
      random: plain.random,
    })

    pressFire(without)

    expect(plain.count()).toBe(3)
    expect(health(without)).toEqual([974, 1000])

    const tuned = draws(0.1)
    const withTune = setup({
      weapons: ['pistol'],
      enemies: line(2),
      random: tuned.random,
    })
    withTune.player.weaponry.current!.tune('pierce', [])

    pressFire(withTune)

    expect(tuned.count()).toBe(4)
    expect(health(withTune)).toEqual([974, 974])

    // Nothing under the crosshair: nothing to draw.
    const aimed = draws(0.1)
    const atNothing = setup({
      weapons: ['pistol'],
      enemies: [],
      random: aimed.random,
    })
    atNothing.player.weaponry.current!.tune('pierce', [])

    pressFire(atNothing)

    expect(aimed.count()).toBe(3)
  })

  it('adds up with the pierce of the weapon and of the mod, certain at the fourth level', () => {
    // Two of the sniper, one of the mod, four of the tune: through seven zombies, and it stops in the eighth.
    const ctx = setup({
      weapons: [['sniper', { rarityIdx: 3 }]],
      mods: ['piercing'],
      enemies: line(9),
      random: draws(0.99).random,
    })
    const sniper = ctx.player.weaponry.current!

    for (let level = 0; level < 4; level++) expect(sniper.tune('pierce', ['piercing'])).toBe(true)

    expect(sniper.tune('pierce', ['piercing'])).toBe(false)

    pressFire(ctx)

    const shot = ctx.registry.damageOf(sniper, ['piercing'])
    expect(health(ctx)).toEqual([...Array.from({ length: 8 }, () => 1000 - shot), 1000])
  })
})
