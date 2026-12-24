import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { prune } from './vite-prune-build.ts'

describe('prune', () => {
  it('drops the sources and the previews the game never shows', () => {
    const root = mkdtempSync(join(tmpdir(), 'prune-'))
    const files = {
      'models/enemies/grunt.glb': true,
      'models/enemies/sources/grunt.bbmodel': false,
      'models/enemies/previews/grunt.png': false,
      'models/weapons/previews/knife.png': true,
      'models/character/previews/worn/beret.png': true,
      'models/character/previews/beret.png': false,
    }
    for (const file of Object.keys(files)) {
      mkdirSync(dirname(join(root, file)), { recursive: true })
      writeFileSync(join(root, file), '')
    }

    prune(root)

    for (const [file, kept] of Object.entries(files)) {
      expect([file, existsSync(join(root, file))]).toEqual([file, kept])
    }
  })
})
