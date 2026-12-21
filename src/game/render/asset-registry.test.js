import { describe, expect, it } from 'vitest'
import {
  ASSET_IDS,
  ASSET_TYPES,
  DEFAULT_ASSET_BASE_PATH,
} from './asset-registry.js'

describe('asset registry', () => {
  it('exposes the toilet paper launcher asset identifiers', () => {
    expect(ASSET_IDS.WEAPON_TOILET_PAPER_LAUNCHER).toBe(
      'WEAPON_TOILET_PAPER_LAUNCHER',
    )
    expect(ASSET_IDS.WEAPON_TOILET_PAPER_ROLL).toBe('WEAPON_TOILET_PAPER_ROLL')
  })

  it('keeps identifiers and types frozen', () => {
    expect(Object.isFrozen(ASSET_IDS)).toBe(true)
    expect(Object.isFrozen(ASSET_TYPES)).toBe(true)
    expect(DEFAULT_ASSET_BASE_PATH).toBe('/assets/')
  })
})
