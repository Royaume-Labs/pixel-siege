import { describe, expect, it, vi } from 'vitest'
import {
  BUILTIN_PAYLOADS,
  areaPayload,
  pushPayload,
  bindPayload,
  damagePayload,
  explodePayload,
  knockbackPayload,
} from './payloads.ts'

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
    expect(BUILTIN_PAYLOADS).toEqual({
      damage: damagePayload,
      explode: explodePayload,
      bind: bindPayload,
      knockback: knockbackPayload,
      area: areaPayload,
      push: pushPayload,
    })
  })

  describe('damage payload', () => {
    it('routes the hit amount through the combat context', () => {
      const context = createContext()
      const target = createTarget()
      const source = { weaponId: 'pistol' }

      const result = damagePayload.apply(
        context,
        {},
        { target, amount: 26, source, damageType: 'hitscan' },
      )

      expect(result).toEqual({ applied: 10, killed: false })
      expect(context.applyDamage).toHaveBeenCalledWith(target, 26, {
        source,
        damageType: 'hitscan',
      })
    })

    it('applies the legacy minimum damage of one', () => {
      const context = createContext()

      damagePayload.apply(context, {}, { target: createTarget(), amount: 0.1 })
      expect(context.applyDamage.mock.calls[0][1]).toBe(1)

      damagePayload.apply(
        context,
        { minDamage: 3 },
        { target: createTarget(), amount: 0.1 },
      )
      expect(context.applyDamage.mock.calls[1][1]).toBe(3)
    })

    it('ignores missing targets, zero damage and immune targets', () => {
      const context = createContext()

      expect(
        damagePayload.apply(context, {}, { target: null, amount: 10 }),
      ).toEqual({
        applied: 0,
        killed: false,
      })
      expect(
        damagePayload.apply(context, {}, { target: createTarget(), amount: 0 }),
      ).toEqual({ applied: 0, killed: false })
      expect(
        damagePayload.apply(
          context,
          {},
          { target: createTarget({ immune: true }), amount: 10 },
        ),
      ).toEqual({ applied: 0, killed: false })
      expect(context.applyDamage).not.toHaveBeenCalled()
    })

    it('reports a kill only when the target died from this hit', () => {
      const context = createContext()
      const target = createTarget()
      context.applyDamage.mockImplementation(() => {
        target.alive = false
        return 10
      })

      expect(damagePayload.apply(context, {}, { target, amount: 10 })).toEqual({
        applied: 10,
        killed: true,
      })

      const alreadyDead = createTarget({ alive: false })
      expect(
        damagePayload.apply(context, {}, { target: alreadyDead, amount: 10 }),
      ).toEqual({ applied: 10, killed: false })
    })
  })

  describe('explode payload', () => {
    it('triggers an explosion at the impact point', () => {
      const context = createContext()
      const source = { weaponId: 'rocket' }

      const result = explodePayload.apply(
        context,
        { radius: 5.5, damagePlayer: 0, damageWorld: 110 },
        {
          point: { x: 1, y: 2, z: 3 },
          amount: 150,
          source,
        },
      )

      expect(result).toEqual({ exploded: true })
      expect(context.explode).toHaveBeenCalledWith({
        x: 1,
        y: 2,
        z: 3,
        radius: 5.5,
        damageEnemies: 150,
        damagePlayer: 0,
        damageWorld: 110,
        source,
      })
    })

    it('scales the enemy damage by the damage factor and uses defaults', () => {
      const context = createContext()

      explodePayload.apply(
        context,
        { damageFactor: 0.45 },
        { point: { x: 0, y: 0, z: 0 }, amount: 100, source: null },
      )

      expect(context.explode).toHaveBeenCalledWith({
        x: 0,
        y: 0,
        z: 0,
        radius: 2.4,
        damageEnemies: 45,
        damagePlayer: 0,
        damageWorld: 0,
        source: null,
      })
    })

    it('does nothing without an impact point', () => {
      const context = createContext()

      expect(
        explodePayload.apply(context, {}, { point: null, amount: 10 }),
      ).toEqual({ exploded: false })
      expect(context.explode).not.toHaveBeenCalled()
    })
  })

  describe('bind payload', () => {
    it('applies the bind status with the configured buildup', () => {
      const context = createContext()
      const target = createTarget()
      const source = { weaponId: 'toilet-paper-launcher' }

      const result = bindPayload.apply(
        context,
        { status: 'bind', buildup: 0.5, duration: 3, threshold: 1 },
        { target, source, weaponId: 'toilet-paper-launcher' },
      )

      expect(result).toEqual({ statusApplied: true })
      expect(context.applyStatus).toHaveBeenCalledWith(
        target,
        'bind',
        { status: 'bind', buildup: 0.5, duration: 3, threshold: 1 },
        { buildup: 0.5, source, weaponId: 'toilet-paper-launcher' },
      )
    })

    it('defaults to the bind status and ignores missing targets', () => {
      const context = createContext()
      const target = createTarget()

      bindPayload.apply(context, {}, { target, source: null, weaponId: 'w' })
      expect(context.applyStatus.mock.calls[0][1]).toBe('bind')
      expect(context.applyStatus.mock.calls[0][3].buildup).toBeUndefined()

      expect(bindPayload.apply(context, {}, { target: null })).toEqual({
        statusApplied: false,
      })
    })
  })

  describe('knockback payload', () => {
    it('pushes the target along the hit direction', () => {
      const context = createContext()
      const target = createTarget()

      const result = knockbackPayload.apply(
        context,
        { strength: 9, duration: 0.18 },
        { target, knockback: { x: 0, z: 1 } },
      )

      expect(result).toEqual({ knocked: true })
      expect(context.knockback).toHaveBeenCalledWith(target, 0, 9, 0.18)
    })

    it('does nothing without a target or knockback direction', () => {
      const context = createContext()

      expect(
        knockbackPayload.apply(context, { strength: 9 }, { target: null }),
      ).toEqual({ knocked: false })
      expect(
        knockbackPayload.apply(
          context,
          { strength: 9 },
          { target: createTarget(), knockback: null },
        ),
      ).toEqual({ knocked: false })
      expect(context.knockback).not.toHaveBeenCalled()
    })
  })
})
