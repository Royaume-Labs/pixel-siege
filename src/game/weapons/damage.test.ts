import { describe, expect, it, vi } from 'vitest'
import {
  DAMAGE_TYPES,
  applyDamage,
  type DamageTarget,
  createDamageSource,
  resolveDamageAttacker,
} from './damage.ts'

describe('damage', () => {
  it('builds a frozen structured damage source with defaults', () => {
    const attacker = { id: 1 }
    const source = createDamageSource({ attacker, weaponId: 'pistol' })

    expect(Object.isFrozen(source)).toBe(true)
    expect(source).toEqual({
      attacker,
      weaponId: 'pistol',
      rarity: null,
      damageType: DAMAGE_TYPES.HITSCAN,
    })
    expect(createDamageSource()).toEqual({
      attacker: null,
      weaponId: null,
      rarity: null,
      damageType: DAMAGE_TYPES.HITSCAN,
    })
  })

  it('resolves the attacker behind structured sources and bare actors', () => {
    const attacker = { id: 1 }

    expect(resolveDamageAttacker(createDamageSource({ attacker }))).toBe(
      attacker,
    )
    expect(resolveDamageAttacker(attacker)).toBe(attacker)
    expect(resolveDamageAttacker(createDamageSource())).toBeNull()
    expect(resolveDamageAttacker(null)).toBeNull()
    expect(resolveDamageAttacker(undefined)).toBeNull()
  })

  it('routes damage through isAttacked with the structured source', () => {
    const source = createDamageSource({ weaponId: 'pistol' })
    const target = { isAttacked: vi.fn(() => 12) }

    expect(applyDamage(target, 12, source)).toBe(12)
    expect(target.isAttacked).toHaveBeenCalledWith(12, source)
    expect(applyDamage(target, 5)).toBe(12)
    expect(target.isAttacked).toHaveBeenLastCalledWith(5, null)
  })

  it('validates the target and the amount', () => {
    const target = { isAttacked: vi.fn(() => 0) }

    // The first two targets are deliberately invalid.

    expect(() => applyDamage(null!, 1)).toThrow(TypeError)
    expect(() => applyDamage({} as DamageTarget, 1)).toThrow(/isAttacked/)
    expect(() => applyDamage(target, -1)).toThrow(RangeError)
    expect(() => applyDamage(target, Number.NaN)).toThrow(RangeError)
    expect(() => applyDamage(target, Infinity)).toThrow(RangeError)
    expect(target.isAttacked).not.toHaveBeenCalled()
    expect(applyDamage(target, 0)).toBe(0)
  })
})
