/*
 * The tables of the store in PostgreSQL: the server creates them at its first
 * start, and `sqlite-to-postgres.ts` fills them from the SQLite file.
 */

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

export const CREATE_TABLES = `
CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, data TEXT NOT NULL, used_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, used_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS progress (chapter TEXT NOT NULL, player TEXT NOT NULL, wave INTEGER NOT NULL, completed INTEGER NOT NULL, PRIMARY KEY (chapter, player));
CREATE TABLE IF NOT EXISTS worn (player TEXT NOT NULL, weapon TEXT NOT NULL, skin TEXT NOT NULL, PRIMARY KEY (player, weapon));
CREATE TABLE IF NOT EXISTS skins (player TEXT NOT NULL, currency TEXT NOT NULL, weapon TEXT NOT NULL, skin TEXT NOT NULL, price INTEGER NOT NULL, tx TEXT NOT NULL, owned INTEGER NOT NULL, PRIMARY KEY (player, currency, weapon, skin));
CREATE TABLE IF NOT EXISTS wardrobe (player TEXT NOT NULL, currency TEXT NOT NULL, piece TEXT NOT NULL, price INTEGER NOT NULL, tx TEXT NOT NULL, owned INTEGER NOT NULL, PRIMARY KEY (player, currency, piece));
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

/** Every table the SQLite store holds, with how its rows meet PostgreSQL. */
export const TABLES: Readonly<Record<string, TableShape>> = {
  games: {
    columns: ['id', 'data', 'used_at'],
    key: '(id)',
    merge: 'DO UPDATE SET data = EXCLUDED.data, used_at = EXCLUDED.used_at',
  },
  rooms: {
    columns: ['code', 'data', 'used_at'],
    key: '(code)',
    merge: 'DO UPDATE SET data = EXCLUDED.data, used_at = EXCLUDED.used_at',
  },
  progress: {
    columns: ['chapter', 'player', 'wave', 'completed'],
    key: '(chapter, player)',
    merge: 'DO UPDATE SET wave = GREATEST(progress.wave, EXCLUDED.wave), completed = GREATEST(progress.completed, EXCLUDED.completed)',
  },
  worn: {
    columns: ['player', 'weapon', 'skin'],
    key: '(player, weapon)',
    merge: 'DO UPDATE SET skin = EXCLUDED.skin',
  },
  skins: {
    columns: ['player', 'currency', 'weapon', 'skin', 'price', 'tx', 'owned'],
    key: '(player, currency, weapon, skin)',
    merge: 'DO UPDATE SET price = EXCLUDED.price, tx = EXCLUDED.tx, owned = GREATEST(skins.owned, EXCLUDED.owned)',
  },
  wardrobe: {
    columns: ['player', 'currency', 'piece', 'price', 'tx', 'owned'],
    key: '(player, currency, piece)',
    merge: 'DO UPDATE SET price = EXCLUDED.price, tx = EXCLUDED.tx, owned = GREATEST(wardrobe.owned, EXCLUDED.owned)',
  },
  roy_days: {
    columns: ['day', 'player', 'won'],
    key: '(day, player)',
    merge: 'DO UPDATE SET won = GREATEST(roy_days.won, EXCLUDED.won)',
  },
  roy_budget: {
    columns: ['day', 'budget'],
    key: '(day)',
    // The budget is what is left: the smaller one keeps the bank safe.
    merge: 'DO UPDATE SET budget = LEAST(roy_budget.budget, EXCLUDED.budget)',
  },
  roy_runs: {
    columns: ['player', 'tracked', 'reached', 'advanced_at', 'rewarded_at'],
    key: '(player)',
    merge:
      'DO UPDATE SET tracked = EXCLUDED.tracked, reached = GREATEST(roy_runs.reached, EXCLUDED.reached), advanced_at = GREATEST(roy_runs.advanced_at, EXCLUDED.advanced_at), rewarded_at = GREATEST(roy_runs.rewarded_at, EXCLUDED.rewarded_at)',
  },
  roy_orders: {
    columns: ['player', 'key', 'tx'],
    key: '(player)',
    merge: 'DO UPDATE SET key = EXCLUDED.key, tx = EXCLUDED.tx',
  },
  roy_purchases: {
    columns: ['tx', 'player', 'item', 'price', 'wave', 'at', 'refunded_at'],
    key: '(tx)',
    // A purchase paid back on one side is paid back on both.
    merge: 'DO UPDATE SET refunded_at = GREATEST(roy_purchases.refunded_at, EXCLUDED.refunded_at)',
  },
  maintenance: {
    columns: ['id', 'enabled'],
    key: '(id)',
    merge: 'DO UPDATE SET enabled = EXCLUDED.enabled',
  },
  kills: {
    columns: ['player', 'kind', 'count'],
    key: '(player, kind)',
    merge: 'DO UPDATE SET count = GREATEST(kills.count, EXCLUDED.count)',
  },
  runs: {
    columns: ['player', 'runs', 'victories', 'wave'],
    key: '(player)',
    merge:
      'DO UPDATE SET runs = GREATEST(runs.runs, EXCLUDED.runs), victories = GREATEST(runs.victories, EXCLUDED.victories), wave = GREATEST(runs.wave, EXCLUDED.wave)',
  },
}
