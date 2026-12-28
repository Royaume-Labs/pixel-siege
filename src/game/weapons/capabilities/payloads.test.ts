import { describe, expect, it, vi } from 'vitest'
import { BUILTIN_PAYLOADS, damagePayload, explodePayload, knockbackPayload } from '@/game/weapons/capabilities/payloads'

function createContext() {
  return {
    applyDamage: vi.fn((_target: object, _amount: number) => 10),
    explode: vi.fn(),
    applyStatus: vi.fn(),
    knockback: vi.fn(),
  }
}

function createTarget({ alive = true, immune = false, hp = 100 } = {}) {
  const target = {
    alive,
    hp,
    isImmune: () => immune,
    isAttacked: vi.fn(),
  }
  return target
}

describe('payload capabilities', () => {
  it('registers the built-in payloads by id', () => {
    expect(BUILTIN_PAYLOADS).toEqual({ damage: damagePayload, explode: explodePayload, knockback: knockbackPayload })
  })

  describe('damage payload', () => {
    it('routes the hit amount through the combat context', () => {
      const context = createContext()
      const target = createTarget()
      const source = { weaponId: 'pistol' }

      const result = damagePayload.apply(context, {}, { target, amount: 26, source, damageType: 'hitscan' })

      expect(result).toEqual({ applied: 10, killed: false })
      expect(context.applyDamage).toHaveBeenCalledWith(target, 26, { source, damageType: 'hitscan' })
    })

    it('applies the minimum damage of one', () => {
      const context = createContext()

      damagePayload.apply(context, {}, { target: createTarget(), amount: 0.1 })
      expect(context.applyDamage.mock.calls[0][1]).toBe(1)

      damagePayload.apply(context, { minDamage: 3 }, { target: createTarget(), amount: 0.1 })
      expect(context.applyDamage.mock.calls[1][1]).toBe(3)
    })

    it('ignores missing targets, zero damage and immune targets', () => {
      const context = createContext()

      expect(damagePayload.apply(context, {}, { target: null, amount: 10 })).toEqual({ applied: 0, killed: false })
      expect(damagePayload.apply(context, {}, { target: createTarget(), amount: 0 })).toEqual({ applied: 0, killed: false })
      expect(damagePayload.apply(context, {}, { target: createTarget({ immune: true }), amount: 10 })).toEqual({ applied: 0, killed: false })
      expect(context.applyDamage).not.toHaveBeenCalled()
    })

    it('reports a kill only when the target died from this hit', () => {
      const context = createContext()
      const target = createTarget()
      context.applyDamage.mockImplementation(() => {
        target.alive = false
        return 10
      })

      expect(damagePayload.apply(context, {}, { target, amount: 10 })).toEqual({ applied: 10, killed: true })

      const alreadyDead = createTarget({ alive: false })
      expect(damagePayload.apply(context, {}, { target: alreadyDead, amount: 10 })).toEqual({ applied: 10, killed: false })
    })

    it('takes the head for three times as much, then tells the body what the bullet tore', () => {
      const context = createContext()
      const crossed = { zone: 'head', x: 0, y: 0.11, z: -0.4, factor: 3 }
      const target = { ...createTarget(), locateHit: vi.fn(() => crossed), wound: vi.fn() }
      const source = { weaponId: 'pistol' }
      const shot = {
        target,
        amount: 26,
        source,
        damageType: 'hitscan',
        point: { x: 0, y: 1.64, z: 4.6 },
        direction: { x: 0, y: 0, z: 1 },
      }
      context.applyDamage.mockImplementation(() => 60)

      damagePayload.apply(context, {}, shot)

      expect(target.locateHit).toHaveBeenCalledWith(shot.point, shot.direction)
      expect(context.applyDamage).toHaveBeenCalledWith(target, 78, { source, damageType: 'hitscan' })
      // What was taken off is known once the damage is: a head comes off whole of a body the shot killed.
      expect(target.wound).toHaveBeenCalledWith(crossed, 60, source)
    })

    it('leaves the body alone to a blast, a spark, a blow or a target without zones', () => {
      const context = createContext()
      const target = { ...createTarget(), locateHit: vi.fn(() => ({ factor: 3 })), wound: vi.fn() }
      const shot = {
        target,
        amount: 26,
        damageType: 'hitscan',
        point: { x: 0, y: 1.64, z: 4.6 },
        direction: { x: 0, y: 0, z: 1 },
      }

      for (const damageType of ['explosion', 'chain', 'melee']) {
        damagePayload.apply(context, {}, { ...shot, damageType })
      }

      damagePayload.apply(context, {}, { target: createTarget(), amount: 26, damageType: 'hitscan' })

      expect(target.locateHit).not.toHaveBeenCalled()
      expect(target.wound).not.toHaveBeenCalled()
      expect(context.applyDamage.mock.calls.map(([, amount]) => amount)).toEqual([26, 26, 26, 26])
    })
  })

  describe('explode payload', () => {
    it('triggers an explosion at the impact point', () => {
      const context = createContext()
      const source = { weaponId: 'rocket' }

      const result = explodePayload.apply(
        context,
        { radius: 5.5, damagePlayer: 0 },
        {
          point: { x: 1, y: 2, z: 3 },
          amount: 150,
          source,
        },
      )

      expect(result).toEqual({ exploded: true })
      expect(context.explode).toHaveBeenCalledWith({ x: 1, y: 2, z: 3, radius: 5.5, damageEnemies: 150, damagePlayer: 0, source })
    })

    it('scales the enemy damage by the damage factor and uses defaults', () => {
      const context = createContext()

      explodePayload.apply(
        context,
        { damageFactor: 0.45 },
        {
          point: { x: 0, y: 0, z: 0 },
          amount: 100,
          source: null,
        },
      )

      expect(context.explode).toHaveBeenCalledWith({ x: 0, y: 0, z: 0, radius: 2.4, damageEnemies: 45, damagePlayer: 0, source: null })
    })

    it('does nothing without an impact point', () => {
      const context = createContext()

      expect(explodePayload.apply(context, {}, { point: null, amount: 10 })).toEqual({ exploded: false })
      expect(context.explode).not.toHaveBeenCalled()
    })
  })

  describe('knockback payload', () => {
    it('pushes the target along the hit direction', () => {
      const context = createContext()
      const target = createTarget()

      const result = knockbackPayload.apply(
        context,
        { strength: 9, duration: 0.18 },
        {
          target,
          knockback: { x: 0, z: 1 },
        },
      )

      expect(result).toEqual({ knocked: true })
      expect(context.knockback).toHaveBeenCalledWith(target, 0, 9, 0.18)
    })

    it('does nothing without a target or knockback direction', () => {
      const context = createContext()

      expect(knockbackPayload.apply(context, { strength: 9 }, { target: null })).toEqual({ knocked: false })
      expect(knockbackPayload.apply(context, { strength: 9 }, { target: createTarget(), knockback: null })).toEqual({ knocked: false })
      expect(context.knockback).not.toHaveBeenCalled()
    })
  })
})
