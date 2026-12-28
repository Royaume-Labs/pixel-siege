import { describe, expect, it, vi } from 'vitest'
import { MAX_PURCHASE_ROWS } from './game-store.ts'
import { openPostgresStore } from './postgres-store.ts'
import { TEST_DATABASE_URL, testStore } from './test-store.ts'

const testing = testStore('purchases')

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

describe.skipIf(!TEST_DATABASE_URL)('the PostgreSQL store, on a database', () => {
  it('gives the oldest purchase way when the table is full', { timeout: 60_000 }, async () => {
    const store = await testing.open()

    const fill = testing.client()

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

    const counted = testing.client()

    await counted.connect()
    expect((await counted.query('SELECT count(*)::int AS total FROM roy_purchases')).rows[0].total).toBe(MAX_PURCHASE_ROWS)
    await counted.end()
  })
})
