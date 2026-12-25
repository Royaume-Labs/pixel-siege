import { describe, expect, it } from 'vitest'
import { createWeaponRegistry } from '../weapons/weapon-arsenal.ts'
import { WeaponExecutor } from '../weapons/weapon-executor.ts'
import { WEAPON_MODES, WEAPON_SPARKS } from './weapon-modes.ts'

describe('weapon modes', () => {
  it('offers the seven sauces of the catalogue', () => {
    expect(WEAPON_MODES['sauce-launcher'].map(({ id }) => id)).toEqual([
      'mustard',
      'ketchup',
      'cheese',
      'mayonnaise',
      'barbecue',
      'hot',
      'green',
    ])
  })

  it('adds the effects of the loaded sauce to the shot', () => {
    const registry = createWeaponRegistry()
    const executor = new WeaponExecutor({ registry })
    const weapon = registry.createInstance('sauce-launcher')
    weapon.mode = 5

    const shot = executor.buildShot(weapon, {
      yaw: 0,
      pitch: 0,
      rayOrigin: { x: 0, y: 0, z: 0 },
      muzzle: { x: 0, y: 0, z: 0 },
      source: null,
    } as never)

    expect(shot.payload.map(({ type }) => type)).toEqual(['damage', 'area'])
    expect(shot.colour).toBe(0xff5a14)
    registry.dispose()
  })
})

describe('festive weapons', () => {
  it('bursts its colours where the wand strikes', () => {
    expect(WEAPON_SPARKS['magic-wand'].length).toBeGreaterThan(1)
    expect(WEAPON_SPARKS['confetti-cannon'].length).toBeGreaterThan(1)
  })
})
