import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createWeaponRegistry } from '../weapons/weapon-arsenal.ts'
import { ARSENAL } from './arsenal.ts'
import { WEAPON_MODELS } from './weapon-models.ts'
import { WEAPONS } from './weapons.ts'

describe('catalogue weapons', () => {
  it('completes the fifty-six weapons of the catalogue', () => {
    const slugs = Object.values(WEAPON_MODELS).map(({ model }) => model)

    expect(WEAPONS).toHaveLength(57)
    // The railgun and the tesla share the energy weapon.
    expect(new Set(slugs).size).toBe(56)
    expect(new Set(WEAPONS.map(({ name }) => name)).size).toBe(57)
  })

  it('gives each one a model file and a usable runtime', () => {
    const registry = createWeaponRegistry()

    for (const { id } of ARSENAL) {
      expect(existsSync(`public/assets/models/weapons/${id}.glb`), id).toBe(
        true,
      )
      expect(registry.createInstance(id).id).toBe(id)
    }
    registry.dispose()
  })

  it('wraps the target with the weapons that bind', () => {
    const registry = createWeaponRegistry()

    for (const { id, binds } of ARSENAL) {
      const types = registry.require(id).payload.map(({ type }) => type)
      expect(types.includes('bind'), id).toBe(!!binds)
    }
    registry.dispose()
  })
})
