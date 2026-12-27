import { mkdtempSync, rmSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { is, type SQL } from 'drizzle-orm'
import { getTableConfig, PgDialect, PgTable } from 'drizzle-orm/pg-core'
import { Client } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { openGameStore } from './game-store.ts'
import { CREATE_TABLES, TABLES } from './postgres-schema.ts'
import { openPostgresStore } from './postgres-store.ts'
import * as schema from './schema.ts'

/** A PostgreSQL the tests may use, such as the one of a throwaway container. */
const POSTGRES = process.env.TEST_DATABASE_URL
/** A schema of its own: another file may use the same database at the same time. */
const SCHEMA = 'pixel_siege_schema'
const SEARCH_PATH = `-c search_path=${SCHEMA}`

/** Every table Drizzle declares, in the order of `schema.ts`, by the name it has in PostgreSQL. */
const declared = (Object.values(schema) as unknown[])
  .filter((value): value is PgTable => is(value, PgTable))
  .map((table) => [getTableConfig(table).name, table] as const)

/** The columns of the primary key: those said on the column, then those said on the table. */
const keyOf = (table: PgTable) => {
  const { columns, primaryKeys } = getTableConfig(table)

  return [...columns.filter((column) => column.primary).map(({ name }) => name), ...primaryKeys.flatMap(({ columns }) => columns.map(({ name }) => name))]
}

/** A check of the schema as a statement writes it: no quote, no name of the table. */
const plain = (table: string, check: SQL) => new PgDialect().sqlToQuery(check).sql.replaceAll('"', '').replace(`${table}.`, '')

/** A comma that separates two definitions of a statement: inside parentheses, none does. */
const DEFINITIONS = /,(?![^()]*\))/
/** A column of a statement, with what it carries: `name TYPE [PRIMARY KEY] [NOT NULL] [ DEFAULT n] [ CHECK (…)]`. */
const COLUMN = /^(\w+) (BIGINT|INTEGER|TEXT)( PRIMARY KEY)?( NOT NULL)?(?: DEFAULT (\d+))?(?: CHECK \((.+)\))?$/
/** A constraint of a statement, said on the table: `PRIMARY KEY (…)` or `CHECK (…)`. */
const CONSTRAINT = /^(PRIMARY KEY|CHECK) \((.+)\)$/

type Column = [name: string, type: string, primary: boolean, notNull: boolean, byDefault: string | undefined]

/** What one statement of `CREATE_TABLES` declares. */
const created = (statement: string) => {
  const head = /^CREATE TABLE IF NOT EXISTS (\w+) \((.*)\);$/.exec(statement)
  const columns: Column[] = []
  const key: string[] = []
  const checks: string[] = []

  if (!head) throw new Error(`A statement the test cannot read: ${statement}`)

  for (const definition of head[2]!.split(DEFINITIONS)) {
    const text = definition.trim()
    const column = COLUMN.exec(text)
    const constraint = CONSTRAINT.exec(text)

    if (column) {
      // A primary key is never null, said or not.
      columns.push([
        column[1]!,
        column[2]!,
        Boolean(column[3]),
        Boolean(column[4] || column[3]),
        column[5],
      ])

      if (column[6]) checks.push(column[6])
    } else if (constraint?.[1] === 'PRIMARY KEY') key.push(...constraint[2]!.split(', '))
    else if (constraint) checks.push(constraint[2]!)
    else throw new Error(`A definition the test cannot read: ${text}`)
  }

  return {
    table: head[1]!,
    columns,
    key,
    checks,
  }
}

describe('the tables of the PostgreSQL store', () => {
  it('creates, at the first start, what Drizzle declares', () => {
    const statements = CREATE_TABLES.trim().split('\n').map(created)

    expect(statements.map(({ table }) => table)).toEqual(declared.map(([name]) => name))

    for (const [index, [name, table]] of declared.entries()) {
      const { columns, checks } = getTableConfig(table)
      const statement = statements[index]!

      expect(statement.columns, name).toEqual(
        columns.map((column) => [
          column.name,
          column.getSQLType().toUpperCase(),
          column.primary,
          column.primary || column.notNull,
          column.hasDefault ? String(column.default) : undefined,
        ]),
      )
      expect([...statement.columns.filter(([, , primary]) => primary).map(([column]) => column), ...statement.key], name).toEqual(keyOf(table))
      expect(statement.checks, name).toEqual(checks.map(({ value }) => plain(name, value)))
    }
  })

  it('carries every column of the SQLite file into one Drizzle declares, in the same order', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'pixel-siege-'))
    const file = join(folder, 'games.sqlite')

    await openGameStore(file).close()

    const sqlite = new DatabaseSync(file, { readOnly: true })

    try {
      // Every table but `meta`, which the copy leaves where it is.
      expect(Object.keys(TABLES)).toEqual(declared.map(([name]) => name).filter((name) => name !== 'meta'))

      for (const [name, table] of declared) {
        if (name === 'meta') continue

        const columns = getTableConfig(table).columns.map(({ name }) => name)

        expect(TABLES[name]!.columns, name).toEqual(columns)
        expect(TABLES[name]!.key, name).toBe(`(${keyOf(table).join(', ')})`)
        expect(
          (sqlite.prepare(`PRAGMA table_info(${name})`).all() as { name: string }[]).map(({ name }) => name),
          name,
        ).toEqual(columns)
      }
    } finally {
      sqlite.close()
      rmSync(folder, { recursive: true })
    }
  })
})

describe.skipIf(!POSTGRES)('the tables in a real PostgreSQL', () => {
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

  it('holds what Drizzle declares once the store has created its tables', async () => {
    const store = await openPostgresStore(POSTGRES!, { schema: SCHEMA })

    await store.close()

    const client = new Client({ connectionString: POSTGRES, options: SEARCH_PATH })

    await client.connect()
    const { rows: columns } = await client.query<{
      table_name: string
      column_name: string
      data_type: string
      is_nullable: string
      column_default: string | null
    }>(
      'SELECT table_name, column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = $1 ORDER BY table_name, ordinal_position',
      [SCHEMA],
    )

    const { rows: keyed } = await client.query<{
      table_name: string
      column_name: string
    }>(
      "SELECT kcu.table_name, kcu.column_name FROM information_schema.table_constraints AS tc JOIN information_schema.key_column_usage AS kcu ON kcu.constraint_name = tc.constraint_name AND kcu.constraint_schema = tc.table_schema WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_schema = $1 ORDER BY kcu.table_name, kcu.ordinal_position",
      [SCHEMA],
    )

    const { rows: checked } = await client.query<{
      table: string
      definition: string
    }>(
      "SELECT c.conrelid::regclass::text AS table, pg_get_constraintdef(c.oid) AS definition FROM pg_constraint AS c WHERE c.contype = 'c' AND c.connamespace = $1::regnamespace ORDER BY c.conrelid::regclass::text",
      [SCHEMA],
    )
    await client.end()

    // `information_schema` names the tables by the alphabet: the point is that it holds these ones, and no other.
    expect([...new Set(columns.map(({ table_name }) => table_name))].sort()).toEqual(declared.map(([name]) => name).sort())

    for (const [name, table] of declared) {
      const { columns: wanted, checks } = getTableConfig(table)

      expect(
        columns
          .filter((column) => column.table_name === name)
          .map(({ column_name, data_type, is_nullable, column_default }) => [column_name, data_type, is_nullable, column_default]),
        name,
      ).toEqual(
        wanted.map((column) => [
          column.name,
          column.getSQLType(),
          column.primary || column.notNull ? 'NO' : 'YES',
          column.hasDefault ? String(column.default) : null,
        ]),
      )
      expect(
        keyed.filter((column) => column.table_name === name).map(({ column_name }) => column_name),
        name,
      ).toEqual(keyOf(table))
      // What PostgreSQL keeps of a check is its expression: `CHECK ((id = 1))`.
      expect(
        checked.filter(({ table }) => table.split('.').at(-1) === name).map(({ definition }) => definition.replace(/^CHECK|[()\s]/g, '')),
        name,
      ).toEqual(checks.map(({ value }) => plain(name, value).replaceAll(/\s/g, '')))
    }
  })
})
