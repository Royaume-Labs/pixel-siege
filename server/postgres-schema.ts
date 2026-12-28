/*
 * The tables of the store in PostgreSQL: the server creates them at its first
 * start, `schema.ts` declares them for Drizzle, and `sqlite-to-postgres.ts`
 * fills them from the SQLite file.
 */
import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core'
import * as tables from './schema.ts'

/** What runs a statement: the pool, one of its clients, or a double in tests. */
export interface SqlRunner {
  query(
    text: string,
    values?: unknown[],
  ): Promise<{
    rows: Record<string, unknown>[]
    rowCount: number | null
  }>
}

/**
 * Written by hand, and kept to `schema.ts` by `postgres-schema.test.ts`: Drizzle
 * creates tables through `drizzle-kit`, a migration tool the server does
 * without, so that nothing is left to run before a deployment.
 */
export const CREATE_TABLES = `
CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, data TEXT NOT NULL, used_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, used_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS progress (chapter TEXT NOT NULL, player TEXT NOT NULL, wave INTEGER NOT NULL, completed INTEGER NOT NULL, PRIMARY KEY (chapter, player));
CREATE TABLE IF NOT EXISTS worn (player TEXT NOT NULL, weapon TEXT NOT NULL, skin TEXT NOT NULL, PRIMARY KEY (player, weapon));
CREATE TABLE IF NOT EXISTS skins (player TEXT NOT NULL, currency TEXT NOT NULL, weapon TEXT NOT NULL, skin TEXT NOT NULL, price INTEGER NOT NULL, tx TEXT NOT NULL, owned INTEGER NOT NULL, PRIMARY KEY (player, currency, weapon, skin));
CREATE TABLE IF NOT EXISTS wardrobe (player TEXT NOT NULL, currency TEXT NOT NULL, piece TEXT NOT NULL, price INTEGER NOT NULL, tx TEXT NOT NULL, owned INTEGER NOT NULL, PRIMARY KEY (player, currency, piece));
CREATE TABLE IF NOT EXISTS wardrobe_gifts (player TEXT NOT NULL, currency TEXT NOT NULL, gift TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (player, currency, gift));
CREATE TABLE IF NOT EXISTS roy_days (day TEXT NOT NULL, player TEXT NOT NULL, won INTEGER NOT NULL, PRIMARY KEY (day, player));
CREATE TABLE IF NOT EXISTS roy_budget (day TEXT PRIMARY KEY, budget INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS roy_runs (player TEXT PRIMARY KEY, tracked INTEGER NOT NULL, reached INTEGER NOT NULL, advanced_at BIGINT NOT NULL, rewarded_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS roy_orders (player TEXT PRIMARY KEY, key TEXT NOT NULL, tx TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS roy_purchases (tx TEXT PRIMARY KEY, player TEXT NOT NULL, item TEXT NOT NULL, price INTEGER NOT NULL, wave INTEGER NOT NULL, at BIGINT NOT NULL, refunded_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS maintenance (id INTEGER PRIMARY KEY CHECK (id = 1), enabled INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS kills (player TEXT NOT NULL, kind TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (player, kind));
CREATE TABLE IF NOT EXISTS runs (player TEXT PRIMARY KEY, runs INTEGER NOT NULL, victories INTEGER NOT NULL, wave INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS meta (name TEXT PRIMARY KEY, value TEXT NOT NULL);
`

export interface TableShape {
  /** In the order of the SQLite table as of the PostgreSQL one. */
  columns: readonly string[]
  /** The primary key, which makes a row the same on both sides. */
  key: string
  /**
   * What a row already there takes from the SQLite one. A copy that ran again
   * must change nothing: counters and flags keep the greater of the two.
   */
  merge: string
}

/** The table as Drizzle declares it: its columns in order, and its primary key for the conflict clause. */
const shape = (table: PgTable, merge: string): TableShape => {
  const { columns, primaryKeys } = getTableConfig(table)
  // Drizzle hands the key back with columns of its own: they are told by name.
  const keyed = new Set(primaryKeys.flatMap(({ columns }) => columns.map(({ name }) => name)))

  return {
    columns: columns.map(({ name }) => name),
    key: `(${columns
      .filter((column) => column.primary || keyed.has(column.name))
      .map(({ name }) => name)
      .join(', ')})`,
    merge,
  }
}

/** How the rows of each table already in PostgreSQL meet those of the SQLite file. */
const MERGES: readonly [table: PgTable, merge: string][] = [
  [tables.games, 'DO UPDATE SET data = EXCLUDED.data, used_at = EXCLUDED.used_at'],
  [tables.rooms, 'DO UPDATE SET data = EXCLUDED.data, used_at = EXCLUDED.used_at'],
  [tables.progress, 'DO UPDATE SET wave = GREATEST(progress.wave, EXCLUDED.wave), completed = GREATEST(progress.completed, EXCLUDED.completed)'],
  [tables.worn, 'DO UPDATE SET skin = EXCLUDED.skin'],
  [tables.skins, 'DO UPDATE SET price = EXCLUDED.price, tx = EXCLUDED.tx, owned = GREATEST(skins.owned, EXCLUDED.owned)'],
  [tables.wardrobe, 'DO UPDATE SET price = EXCLUDED.price, tx = EXCLUDED.tx, owned = GREATEST(wardrobe.owned, EXCLUDED.owned)'],
  // A gift is the same on both sides: when it was given is all that may differ.
  [tables.wardrobeGifts, 'DO UPDATE SET at = EXCLUDED.at'],
  [tables.royDays, 'DO UPDATE SET won = GREATEST(roy_days.won, EXCLUDED.won)'],
  // The budget is what is left: the smaller one keeps the bank safe.
  [tables.royBudget, 'DO UPDATE SET budget = LEAST(roy_budget.budget, EXCLUDED.budget)'],
  [
    tables.royRuns,
    'DO UPDATE SET tracked = EXCLUDED.tracked, reached = GREATEST(roy_runs.reached, EXCLUDED.reached), advanced_at = GREATEST(roy_runs.advanced_at, EXCLUDED.advanced_at), rewarded_at = GREATEST(roy_runs.rewarded_at, EXCLUDED.rewarded_at)',
  ],
  [tables.royOrders, 'DO UPDATE SET key = EXCLUDED.key, tx = EXCLUDED.tx'],
  // A purchase paid back on one side is paid back on both.
  [tables.royPurchases, 'DO UPDATE SET refunded_at = GREATEST(roy_purchases.refunded_at, EXCLUDED.refunded_at)'],
  [tables.maintenance, 'DO UPDATE SET enabled = EXCLUDED.enabled'],
  [tables.kills, 'DO UPDATE SET count = GREATEST(kills.count, EXCLUDED.count)'],
  [
    tables.runs,
    'DO UPDATE SET runs = GREATEST(runs.runs, EXCLUDED.runs), victories = GREATEST(runs.victories, EXCLUDED.victories), wave = GREATEST(runs.wave, EXCLUDED.wave)',
  ],
]

/** Every table the SQLite store holds, with how its rows meet PostgreSQL. */
export const TABLES: Readonly<Record<string, TableShape>> = Object.fromEntries(
  MERGES.map(([table, merge]) => [getTableConfig(table).name, shape(table, merge)]),
)
