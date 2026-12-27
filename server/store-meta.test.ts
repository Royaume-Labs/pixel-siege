import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from 'pg'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { type GameStore, type GameStoreOptions, openGameStore } from './game-store.ts'
import { openPostgresStore } from './postgres-store.ts'

/** A PostgreSQL the tests may use, such as the one of a throwaway container. */
const POSTGRES = process.env.TEST_DATABASE_URL
/** A schema of its own: another file may use the same database at the same time. */
const SCHEMA = 'pixel_siege_meta'

interface Backend {
  reset(): Promise<void>
  /** Opens the store of the test: a kept one still holds what was written. */
  open(options?: GameStoreOptions & { kept?: boolean }): Promise<GameStore>
  done(): Promise<void>
}

const sqlite = (): Backend => {
  let folder = ''

  return {
    reset: async () => {
      if (folder) rmSync(folder, { recursive: true })
      folder = mkdtempSync(join(tmpdir(), 'pixel-siege-'))
    },
    open: ({ kept, ...options } = {}) => Promise.resolve(openGameStore(kept ? join(folder, 'games.sqlite') : ':memory:', options)),
    done: async () => rmSync(folder, { recursive: true }),
  }
}

const postgres = (url: string): Backend => {
  let fresh = false

  return {
    reset: async () => void (fresh = false),
    open: async ({ kept: _kept, ...options } = {}) => {
      const store = await openPostgresStore(url, { ...options, schema: SCHEMA })

      // The database is shared: the first store of a test empties it.
      if (!fresh) {
        const client = new Client({ connectionString: url, options: `-c search_path=${SCHEMA}` })

        await client.connect()
        await client.query('TRUNCATE meta')
        await client.end()
        fresh = true
      }

      return store
    },
    done: async () => undefined,
  }
}

const backends: [string, Backend][] = [['SQLite', sqlite()], ...(POSTGRES ? ([['PostgreSQL', postgres(POSTGRES)]] as [string, Backend][]) : [])]

beforeAll(async () => {
  if (!POSTGRES) return

  const client = new Client({ connectionString: POSTGRES })

  await client.connect()
  await client.query(`CREATE SCHEMA IF NOT EXISTS ${SCHEMA}`)
  await client.end()
})

beforeEach(async () => {
  for (const [, backend] of backends) await backend.reset()
})

afterAll(async () => {
  for (const [, backend] of backends) await backend.done()
})

describe.each(backends)('%s store', (_name, backend) => {
  it('keeps a value under a name, and the first one written', async () => {
    const store = await backend.open()

    expect(await store.meta('nothing')).toBeNull()
    expect(await store.remember('version', '0.2.0')).toBe('0.2.0')
    expect(await store.remember('version', '0.3.0')).toBe('0.2.0')
    expect(await store.meta('version')).toBe('0.2.0')
    await store.close()
  })

  it('finds it again after a restart', async () => {
    const first = await backend.open({ kept: true })

    await first.remember('turn-username', 'siege-abc')
    await first.close()

    const again = await backend.open({ kept: true })

    expect(await again.meta('turn-username')).toBe('siege-abc')
    expect(await again.remember('turn-username', 'siege-xyz')).toBe('siege-abc')
    await again.close()
  })
})
