import { closeSync, openSync, readSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ASSET_PATHS } from './asset-registry.ts'

const MAGIC: Record<string, string> = { glb: 'glTF', png: '\x89PNG' }

describe('registered asset files', () => {
  it('all exist and match their extension', () => {
    const invalid = Object.values(ASSET_PATHS as Record<string, string>).filter(
      (path) => {
        const header = Buffer.alloc(4)
        try {
          const file = openSync(`public/assets/${path}`, 'r')
          readSync(file, header, 0, 4, 0)
          closeSync(file)
        } catch {
          return true
        }
        return header.toString('latin1') !== MAGIC[path.split('.').pop()!]
      },
    )
    expect(invalid).toEqual([])
  })
})
