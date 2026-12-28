import { createHash } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from 'pg'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { openGameStore } from './game-store.ts'
import { TABLES, type SqlRunner } from './postgres-schema.ts'
import { openPostgresStore } from './postgres-store.ts'
import { copySqliteStore, MIGRATED } from './sqlite-to-postgres.ts'

/** A PostgreSQL the tests may use, such as the one of a throwaway container. */
const POSTGRES = process.env.TEST_DATABASE_URL
/** A schema of its own: another file may use the same database at the same time. */
const SCHEMA = 'pixel_siege_copy'
const SEARCH_PATH = `-c search_path=${SCHEMA}`
const NOW = Date.UTC(2026, 11, 27, 10)

/** A PostgreSQL that writes nothing down: it keeps what it was asked. */
function recording() {
  const asked: {
    text: string
    values?: unknown[]
  }[] = []
  let marked = false
  const sql: SqlRunner = {
    query: async (text, values) => {
      asked.push({ text, values })

      if (text.startsWith('SELECT value FROM meta')) return {
        rows: marked ? [{ value: 'copied' }] : [],
        rowCount: marked ? 1 : 0,
      }

      if (text.startsWith('INSERT INTO meta')) marked = true
      return {
        rows: [],
        rowCount: null,
      }
    },
  }
  const statements = (start: string) => asked.filter(({ text }) => text.startsWith(start))

  return { sql, asked, statements }
}

/** What a server leaves behind: a row at least in every table, and more skins than one statement carries. */
async function filled(path: string) {
  const store = openGameStore(path, {
    secret: 'server-key',
    now: () => 1_700_000_000_000,
  })
  const skin = (owned: boolean) => ({ weapon: 'rifle', skin: 'sakura', price: 900, transaction: 'tx-1', owned })

  await store.saveSkin('discord:1', 'roy', skin(true))
  await store.saveSkin('discord:1', 'roy', { ...skin(false), skin: 'roi-debene' })
  await store.saveWardrobePiece('discord:1', 'roy', { piece: 'helmet-blue', price: 1200, transaction: 'tx-3', owned: true })
  await store.saveWardrobeGift('discord:1', 'roy', 'bots:4')

  const game = await store.create('{"wave":4}')
  await store.saveRoom('ABCDE', '{"nextId":2}')
  await store.recordProgress('royaume', 'discord:1', 500, true)
  await store.wearSkin('discord:1', 'rifle', 'sakura')
  await store.royEarn('2026-12-27', 'discord:1', 150)
  await store.roySpendBudget('2026-12-27', 1900)
  await store.royTrackRun('discord:1', 3, 3, 1000)
  await store.royRememberOrder('discord:1', '["armory",3,null]', 'tx-2')
  await store.savePurchase({ transaction: 'tx-4', player: 'discord:1', item: 'armory', price: 200, wave: 3, at: 1000 })
  await store.setMaintenance(true)
  await store.recordKills('discord:1', 'zombie-standard', 7)
  await store.recordRun('discord:1', 50, true)
  await store.close()

  // The other skins in one transaction: a file takes its time over each write.
  const database = new DatabaseSync(path)

  database.exec('BEGIN')

  for (let player = 2; player <= 1_205; player++)
    database.prepare('INSERT INTO skins VALUES (?, ?, ?, ?, ?, ?, ?)').run(`discord:${player}`, 'roy', 'rifle', 'sakura', 900, 'tx-1', 1)

  database.exec('COMMIT')
  database.close()

  return game
}

const COUNTS = {
  games: 1,
  rooms: 1,
  progress: 1,
  worn: 1,
  skins: 1_206,
  wardrobe: 1,
  wardrobe_gifts: 1,
  roy_days: 1,
  roy_budget: 1,
  roy_runs: 1,
  roy_orders: 1,
  roy_purchases: 1,
  maintenance: 1,
  kills: 1,
  runs: 1,
}

const digest = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex')

const backups = (folder: string) => readdirSync(folder).filter((file) => file.includes('.backup-'))

describe('the copy of a SQLite store', () => {
  let folder: string
  let file: string

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'pixel-siege-'))
    file = join(folder, 'games.sqlite')
  })

  afterEach(() => {
    vi.restoreAllMocks()
    rmSync(folder, { recursive: true })
  })

  it('asks for nothing when there is no file', async () => {
    const { sql, asked } = recording()

    expect(
      await copySqliteStore(file, sql, {
        now: () => NOW,
      }),
    ).toBeNull()
    expect(asked).toEqual([])
  })

  it('reads every table and writes the same rows, in one transaction', async () => {
    const said = vi.spyOn(console, 'log').mockImplementation(() => {})
    await filled(file)
    const before = digest(file)
    const { sql, asked, statements } = recording()

    expect(
      await copySqliteStore(file, sql, {
        now: () => NOW,
      }),
    ).toEqual(COUNTS)

    // All of it, or none of it: the copy holds the database from BEGIN to COMMIT.
    expect(asked[0]!.text).toBe('BEGIN')
    expect(asked.at(-1)!.text).toBe('COMMIT')
    expect(asked.at(-2)).toMatchObject({
      text: expect.stringContaining('INSERT INTO meta'),
      values: [MIGRATED, expect.stringContaining('skins=1206')],
    })

    // Every table, by hundreds of rows, with what a row already there keeps.
    for (const [table, { columns, key, merge }] of Object.entries(TABLES)) {
      const inserts = statements(`INSERT INTO ${table} (`)

      expect(inserts.length, table).toBeGreaterThan(0)
      expect(inserts[0]!.text).toContain(`INSERT INTO ${table} (${columns.join(', ')}) VALUES ($1`)
      expect(inserts[0]!.text.slice(-` ON CONFLICT ${key} ${merge}`.length)).toBe(` ON CONFLICT ${key} ${merge}`)
      expect(inserts[0]!.values).toHaveLength(columns.length * Math.min(500, COUNTS[table as keyof typeof COUNTS]))
    }

    expect(statements('INSERT INTO skins (').map(({ values }) => values!.length)).toEqual([3500, 3500, 1442])
    expect(statements('INSERT INTO skins (')[0]!.text).toContain('($22, $23, $24, $25, $26, $27, $28), ($29, $30, $31, $32, $33, $34, $35), (')
    expect(statements('INSERT INTO skins (')[0]!.values!.slice(7, 14)).toEqual(['discord:1', 'roy', 'rifle', 'roi-debene', 900, 'tx-1', 0])
    expect(statements('INSERT INTO maintenance (')[0]!.values).toEqual([1, 1])

    // The file is left as it was, with a dated copy beside it that holds the same rows.
    expect(digest(file)).toBe(before)
    expect(backups(folder)).toEqual(['games.backup-2026-12-27T10-00-00.sqlite'])
    const original = new DatabaseSync(file, { readOnly: true })
    const copy = new DatabaseSync(join(folder, backups(folder)[0]!), { readOnly: true })

    for (const table of Object.keys(TABLES)) {
      expect(copy.prepare(`SELECT * FROM ${table}`).all()).toEqual(original.prepare(`SELECT * FROM ${table}`).all())
    }

    original.close()
    copy.close()
    expect(said.mock.calls.map(([line]) => line)).toEqual([
      'Copied ' +
        file +
        ' into PostgreSQL: games=1, rooms=1, progress=1, worn=1, skins=1206, wardrobe=1, wardrobe_gifts=1, roy_days=1, roy_budget=1, roy_runs=1, roy_orders=1, roy_purchases=1, maintenance=1, kills=1, runs=1',
      `The SQLite file is kept as a backup, with a dated copy: ${join(folder, 'games.backup-2026-12-27T10-00-00.sqlite')}`,
    ])
  })

  it('never runs again once the database remembers it', async () => {
    await filled(file)
    const said = vi.spyOn(console, 'log').mockImplementation(() => {})
    const { sql, statements } = recording()

    expect(
      await copySqliteStore(file, sql, {
        now: () => NOW,
      }),
    ).toEqual(COUNTS)
    expect(
      await copySqliteStore(file, sql, {
        now: () => NOW + 1000,
      }),
    ).toBeNull()

    expect(statements('INSERT INTO games (')).toHaveLength(1)
    expect(backups(folder)).toHaveLength(1)
    expect(said).toHaveBeenLastCalledWith(`PostgreSQL already holds the data of ${file}: the file is kept as a backup`)
  })

  it('rolls back everything when a statement fails', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    await filled(file)
    const { sql, asked } = recording()

    const failure = await copySqliteStore(file, {
      query: async (text, values) => {
        if (text.startsWith('INSERT INTO kills')) {
          asked.push({ text, values })
          throw new Error('relation "kills" is broken')
        }

        return sql.query(text, values)
      },
    }).catch((error: unknown) => error as Error)

    if (!(failure instanceof Error)) throw new Error('The copy should have failed')

    expect(failure.message).toContain('relation "kills" is broken')
    expect(failure.message).toContain('rolled back')
    expect(failure.message).toContain('Nothing was changed in the database')
    expect(failure.message).toContain('SQLite file is untouched')
    expect(failure.message).toContain('The next start tries the copy again')

    // The tables before the broken one were written, and none of it stays.
    expect(asked.some(({ text }) => text.startsWith('INSERT INTO games'))).toBe(true)
    expect(asked.filter(({ text }) => text === 'BEGIN' || text === 'COMMIT' || text === 'ROLLBACK').map(({ text }) => text)).toEqual(['BEGIN', 'ROLLBACK'])
  })

  it('carries a database born before the wave of a run, and without every table', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const old = new DatabaseSync(file)

    old.exec('CREATE TABLE runs (player TEXT PRIMARY KEY, runs INTEGER NOT NULL, victories INTEGER NOT NULL)')
    old.exec("INSERT INTO runs VALUES ('discord:7', 3, 1)")
    old.close()

    const { sql, statements } = recording()

    expect(
      await copySqliteStore(file, sql, {
        now: () => NOW,
      }),
    ).toEqual(Object.fromEntries(Object.keys(TABLES).map((table) => [table, table === 'runs' ? 1 : 0])))
    expect(statements('INSERT INTO runs (')[0]!.values).toEqual(['discord:7', 3, 1, 0])
    expect(statements('INSERT INTO worn (')).toEqual([])
  })
})

describe.skipIf(!POSTGRES)('the copy into a real PostgreSQL', () => {
  let folder: string
  let file: string

  /** A client of the schema of these tests. */
  const client = () => new Client({ connectionString: POSTGRES, options: SEARCH_PATH })
  const open = (sqlitePath: string) => openPostgresStore(POSTGRES!, { secret: 'server-key', sqlitePath, schema: SCHEMA })

  beforeAll(async () => {
    const admin = new Client({ connectionString: POSTGRES })

    await admin.connect()
    await admin.query(`CREATE SCHEMA IF NOT EXISTS ${SCHEMA}`)
    await admin.end()
    // The tables of the shared database, so that each test starts from an empty one.
    await (await open('')).close()
  })

  beforeEach(async () => {
    folder = mkdtempSync(join(tmpdir(), 'pixel-siege-'))
    file = join(folder, 'games.sqlite')
    vi.spyOn(console, 'log').mockImplementation(() => {})

    const admin = client()

    await admin.connect()
    await admin.query(`TRUNCATE ${[...Object.keys(TABLES), 'meta'].join(', ')}`)
    await admin.end()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    rmSync(folder, { recursive: true })
  })

  it('finds every row of the server in PostgreSQL, under the same ids and codes', async () => {
    const game = await filled(file)

    const store = await open(file)

    expect(await store.read(game)).toBe('{"wave":4}')
    expect(await store.loadRoom('ABCDE')).toBe('{"nextId":2}')
    // PostgreSQL keeps no order of its own: what matters is that both rows are there, as they were.
    expect((await store.skins('discord:1', 'roy')).sort((a, b) => a.skin.localeCompare(b.skin))).toEqual([
      { weapon: 'rifle', skin: 'roi-debene', price: 900, transaction: 'tx-1', owned: false },
      { weapon: 'rifle', skin: 'sakura', price: 900, transaction: 'tx-1', owned: true },
    ])
    expect(await store.wornSkins('discord:1')).toEqual({ rifle: 'sakura' })
    expect(await store.chapterStats('royaume')).toEqual({
      players: 1,
      completed: 1,
      waves: [[500, 1]],
    })
    expect(await store.royEarned('2026-12-27', 'discord:1')).toBe(150)
    expect(await store.royBudget('2026-12-27')).toBe(1900)
    expect(await store.royRun('discord:1')).toEqual({ tracked: 3, reached: 3, advancedAt: 1000, rewardedAt: 0 })
    expect(await store.royOrder('discord:1')).toEqual({ key: '["armory",3,null]', transaction: 'tx-2' })
    expect(await store.maintenance()).toBe(true)
    expect(await store.playerCounters('discord:1')).toEqual({ kills: 7, runs: 1, victories: 1, bestWave: 50 })
    expect(await store.telemetryTotals()).toEqual({ players: 1, runs: 1, victories: 1, kills: 7 })
    expect((await store.skins('discord:1205', 'roy')).length).toBe(1)

    // A restart copies nothing again, and changes no count.
    await store.close()
    const again = await open(file)

    expect(await again.telemetryTotals()).toEqual({ players: 1, runs: 1, victories: 1, kills: 7 })
    expect(backups(folder)).toHaveLength(1)
    await again.close()

    // Even with the mark gone, a second copy changes nothing: counters keep the greater.
    const second = client()

    await second.connect()
    await second.query('DELETE FROM meta WHERE name = $1', [MIGRATED])
    expect(
      await copySqliteStore(file, second, {
        now: () => NOW,
      }),
    ).toEqual(COUNTS)
    expect((await second.query('SELECT COUNT(*)::int AS total FROM skins')).rows[0].total).toBe(1206)
    expect((await second.query('SELECT count FROM kills WHERE player = $1', ['discord:1'])).rows[0].count).toBe(7)
    await second.end()
  })
})
