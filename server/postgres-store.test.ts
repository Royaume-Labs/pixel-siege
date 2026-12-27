import { Client } from 'pg'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { MAX_PURCHASE_ROWS } from './game-store.ts'
import { openPostgresStore } from './postgres-store.ts'

/** A PostgreSQL the tests may use, such as the one of a throwaway container. */
const POSTGRES = process.env.TEST_DATABASE_URL
/** A schema of its own: another file may use the same database at the same time. */
const SCHEMA = 'pixel_siege_purchases'
const SEARCH_PATH = `-c search_path=${SCHEMA}`

/** A client of the schema of these tests. */
const client = () => new Client({ connectionString: POSTGRES, options: SEARCH_PATH })

describe('the PostgreSQL store', () => {
  it('asks again while the database refuses, then gives up', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {})

    // Nothing listens there: every attempt is refused at once.
    await expect(openPostgresStore('postgres://nobody@127.0.0.1:1/none', { connectAttempts: 3, connectDelayMs: 1 })).rejects.toThrow(
      'PostgreSQL answered nothing after 3 attempts',
    )
    expect(warned).toHaveBeenCalledTimes(2)

    warned.mockRestore()
  })
})

describe.skipIf(!POSTGRES)('the PostgreSQL store, on a database', () => {
  beforeAll(async () => {
    const admin = new Client({ connectionString: POSTGRES })

    await admin.connect()
    await admin.query(`CREATE SCHEMA IF NOT EXISTS ${SCHEMA}`)
    await admin.end()
  })

  afterAll(async () => {
    const admin = new Client({ connectionString: POSTGRES })

    await admin.connect()
    await admin.query(`DROP SCHEMA ${SCHEMA} CASCADE`)
    await admin.end()
  })

  it('gives the oldest purchase way when the table is full', { timeout: 60_000 }, async () => {
    const store = await openPostgresStore(POSTGRES!, { schema: SCHEMA })

    const fill = client()

    await fill.connect()
    // A hundred thousand rows in one statement: as many calls would take minutes.
    await fill.query(
      "INSERT INTO roy_purchases (tx, player, item, price, wave, at, refunded_at) SELECT 'tx-' || n, 'discord:1', 'armory', 200, 3, n, 0 FROM generate_series(1, $1::integer) AS n",
      [MAX_PURCHASE_ROWS],
    )
    await fill.end()

    await store.savePurchase({ transaction: 'tx-late', player: 'discord:1', item: 'armory', price: 200, wave: 3, at: MAX_PURCHASE_ROWS + 1 })

    expect(await store.purchase('tx-1')).toBeNull()
    expect(await store.purchase('tx-2')).toMatchObject({ at: 2 })
    expect(await store.purchase('tx-late')).toMatchObject({ at: MAX_PURCHASE_ROWS + 1 })
    await store.close()

    const counted = client()

    await counted.connect()
    expect((await counted.query('SELECT count(*)::int AS total FROM roy_purchases')).rows[0].total).toBe(MAX_PURCHASE_ROWS)
    await counted.end()
  })
})
