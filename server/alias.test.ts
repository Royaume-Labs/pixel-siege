import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/** Runs a module with the alias registered, from the root of the repository, as the server and the tools start. */
const run = (source: string) =>
  spawnSync(process.execPath, ['--import', './server/alias.mjs', '--input-type=module', '--eval', source], {
    cwd: join(import.meta.dirname, '..'),
    encoding: 'utf8',
  })

describe('the @/ alias under Node', () => {
  it('finds the TypeScript file, the JSON file and the index behind an alias', () => {
    const { status, stdout } = run(`
      const freeze = await import('@/shared/utils/deep-freeze')
      const catalogue = await import('@/game/data/skin-catalogue.json', { with: { type: 'json' } })
      const zombies = await import('@/game/data/zombies')
      console.log([typeof freeze.deepFreeze, typeof catalogue.default, typeof zombies.ZOMBIES].join(' '))
    `)

    expect(status).toBe(0)
    expect(stdout.trim()).toBe('function object object')
  })

  it('names the alias that matches no file', () => {
    const { status, stderr } = run(`await import('@/game/data/nowhere')`)

    expect(status).toBe(1)
    expect(stderr).toContain("Cannot find '@/game/data/nowhere'")
  })
})
