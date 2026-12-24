import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createEnemyRegistry } from '../systems/enemies/enemy-registry.ts'
import { SPAWN_STYLE_BY_KIND, spawnStyleOf } from './spawn-styles.ts'

const kinds = createEnemyRegistry().ids()

describe('spawn styles', () => {
  it('only name monsters that have a model', () => {
    const unknown = Object.keys(SPAWN_STYLE_BY_KIND).filter(
      (kind) => !existsSync(`public/assets/models/enemies/${kind}.glb`),
    )
    expect(unknown).toEqual([])
  })

  it('give every mega boss its lightning', () => {
    expect(spawnStyleOf('gravedigger')).toBe('lightning')
    expect(spawnStyleOf('giant-spider')).toBe('web')
    expect(spawnStyleOf('shambler')).toBe('ground')
  })

  it('have a model for every monster', () => {
    const missing = kinds.filter(
      (kind) => !existsSync(`public/assets/models/enemies/${kind}.glb`),
    )
    expect(missing).toEqual([])
  })
})
