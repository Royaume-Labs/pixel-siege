import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ASSET_PATHS } from '../render/asset-registry.ts'
import { createWeaponRegistry } from '../weapons/weapon-arsenal.ts'
import { ARSENAL } from './arsenal.ts'
import { WEAPON_MODELS } from './weapon-models.ts'
import { WEAPONS } from './weapons.ts'

// Their effect slows without being a wrapping weapon.
const SLOWING = new Set(['shrink-ray-cannon'])

describe('catalogue weapons', () => {
  it('gives every weapon its own model and name', () => {
    const slugs = Object.values(WEAPON_MODELS).map(({ model }) => model)

    expect(WEAPONS).toHaveLength(63)
    expect(new Set(slugs).size).toBe(63)
    expect(new Set(WEAPONS.map(({ name }) => name)).size).toBe(63)
  })

  it('gives each one a model file and a usable runtime', () => {
    const registry = createWeaponRegistry()
    const paths = ASSET_PATHS as Record<string, string>

    for (const { id } of ARSENAL) {
      const path = paths[WEAPON_MODELS[id]!.assetId]!
      expect(existsSync(`public/assets/${path}`), id).toBe(true)
      expect(registry.createInstance(id).id).toBe(id)
    }
    registry.dispose()
  })

  it('registers the model of every weapon', () => {
    for (const { assetId, model } of Object.values(WEAPON_MODELS)) {
      // Those of the kingdom have their own folder.
      expect((ASSET_PATHS as Record<string, string>)[assetId], model).toMatch(
        new RegExp(`^models/(weapons|arms)/${model}\\.glb$`),
      )
    }
  })

  it('wraps the target with the weapons that bind', () => {
    const registry = createWeaponRegistry()

    for (const { id, binds } of ARSENAL) {
      const types = registry.require(id).payload.map(({ type }) => type)
      expect(types.includes('bind'), id).toBe(!!binds || SLOWING.has(id))
    }
    registry.dispose()
  })
})
