/*
 * Carries the SQLite store into PostgreSQL, once. The file is never written
 * again: it stays where it is, with a dated copy beside it, and the database
 * remembers the copy in `meta`.
 */
import { existsSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { backup, DatabaseSync } from 'node:sqlite'
import { type SqlRunner, type TableShape, TABLES } from './postgres-schema.ts'

/** The mark in `meta`: while it is there, the copy never runs again. */
export const MIGRATED = 'sqlite-migrated'
/** Rows of one statement: PostgreSQL takes 65 535 parameters, and one round trip beats many. */
const ROWS_PER_INSERT = 500
/** Locks the copy among the servers sharing the database: two starting together make one copy. */
const MIGRATION_LOCK = 20261227

export interface CopyOptions {
  now?: () => number
}

/** `2026-12-27T10-00-00`: a date that fits a file name. */
const stamp = (at: number) => new Date(at).toISOString().slice(0, 19).replaceAll(':', '-')

const columnsOf = (sqlite: DatabaseSync, table: string) => (sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map(({ name }) => name)

/** Copies one table, in statements of `ROWS_PER_INSERT` rows. */
async function copyTable(sql: SqlRunner, sqlite: DatabaseSync, table: string, { columns, key, merge }: TableShape) {
  if (!sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table)) return 0

  const known = columnsOf(sqlite, table)
  // A database born before the wave of a run: the wave of every run is then none.
  const selected = columns.map((column) => (column === 'wave' && !known.includes('wave') ? '0 AS wave' : column)).join(', ')
  const rows = sqlite.prepare(`SELECT ${selected} FROM ${table}`).iterate()
  let batch: unknown[][] = []
  let count = 0

  const flush = async () => {
    if (batch.length === 0) return

    const width = columns.length
    const groups = batch.map((_, row) => `(${columns.map((_, column) => `$${row * width + column + 1}`).join(', ')})`)
    await sql.query(`INSERT INTO ${table} (${columns.join(', ')}) VALUES ${groups.join(', ')} ON CONFLICT ${key} ${merge}`, batch.flat())
    count += batch.length
    batch = []
  }

  for (const row of rows) {
    batch.push(columns.map((column) => row[column]))
    if (batch.length >= ROWS_PER_INSERT) await flush()
  }

  await flush()
  return count
}

/**
 * Copies every table of the SQLite file at `path` into the database `sql`
 * talks to, inside one transaction, unless the database holds it already.
 * @returns What was copied, table by table; `null` when there was nothing to do.
 */
export async function copySqliteStore(path: string, sql: SqlRunner, { now = Date.now }: CopyOptions = {}): Promise<Record<string, number> | null> {
  if (!existsSync(path)) return null

  await sql.query('BEGIN')

  try {
    await sql.query(`SELECT pg_advisory_xact_lock(${MIGRATION_LOCK})`)
    const mark = (await sql.query('SELECT value FROM meta WHERE name = $1', [MIGRATED])).rows[0]

    if (mark !== undefined) {
      await sql.query('COMMIT')
      console.log(`PostgreSQL already holds the data of ${path}: the file is kept as a backup`)
      return null
    }

    // Copied through SQLite itself: a consistent snapshot, even of a file another server still writes.
    const copy = join(dirname(path), `${basename(path, extname(path))}.backup-${stamp(now())}${extname(path)}`)
    const source = new DatabaseSync(path, { readOnly: true })

    try {
      await backup(source, copy)
    } finally {
      source.close()
    }

    const counts: Record<string, number> = {}
    const snapshot = new DatabaseSync(copy, { readOnly: true })

    try {
      for (const [table, shape] of Object.entries(TABLES)) counts[table] = await copyTable(sql, snapshot, table, shape)
    } finally {
      snapshot.close()
    }

    const summary = Object.entries(counts)
      .map(([table, rows]) => `${table}=${rows}`)
      .join(', ')
    await sql.query('INSERT INTO meta (name, value) VALUES ($1, $2) ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value', [
      MIGRATED,
      `${path}, copied on ${new Date(now()).toISOString()}: ${summary}`,
    ])
    await sql.query('COMMIT')
    console.log(`Copied ${path} into PostgreSQL: ${summary}`)
    console.log(`The SQLite file is kept as a backup, with a dated copy: ${copy}`)
    return counts
  } catch (error) {
    await sql.query('ROLLBACK').catch(() => undefined)
    const reason = error instanceof Error ? error.message : String(error)
    throw new Error(
      `The copy of ${path} into PostgreSQL failed and its transaction was rolled back: ${reason}\n` +
        'Nothing was changed in the database and the SQLite file is untouched. The next start tries the copy again.',
      { cause: error },
    )
  }
}
