/*
 * The tables of the store in PostgreSQL: the server creates them at its first
 * start, and `schema.ts` declares them for Drizzle.
 */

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
CREATE TABLE IF NOT EXISTS wardrobe_gifts (player TEXT NOT NULL, currency TEXT NOT NULL, gift TEXT NOT NULL, at TEXT NOT NULL, taken_at TEXT, seen_at TEXT, PRIMARY KEY (player, currency, gift));
CREATE TABLE IF NOT EXISTS roy_days (day TEXT NOT NULL, player TEXT NOT NULL, won INTEGER NOT NULL, PRIMARY KEY (day, player));
CREATE TABLE IF NOT EXISTS roy_budget (day TEXT PRIMARY KEY, budget INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS roy_runs (player TEXT PRIMARY KEY, tracked INTEGER NOT NULL, reached INTEGER NOT NULL, advanced_at BIGINT NOT NULL, rewarded_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS roy_orders (player TEXT PRIMARY KEY, key TEXT NOT NULL, tx TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS roy_purchases (tx TEXT PRIMARY KEY, player TEXT NOT NULL, item TEXT NOT NULL, price INTEGER NOT NULL, wave INTEGER NOT NULL, at BIGINT NOT NULL, refunded_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS maintenance (id INTEGER PRIMARY KEY CHECK (id = 1), enabled INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS kills (player TEXT NOT NULL, mode TEXT NOT NULL, kind TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (player, mode, kind));
CREATE TABLE IF NOT EXISTS runs (player TEXT NOT NULL, mode TEXT NOT NULL, runs INTEGER NOT NULL, victories INTEGER NOT NULL, wave INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (player, mode));
CREATE TABLE IF NOT EXISTS kill_details (day TEXT NOT NULL, player TEXT NOT NULL, kind TEXT NOT NULL, weapon TEXT NOT NULL, zone TEXT NOT NULL, critical INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (day, player, kind, weapon, zone, critical));
CREATE TABLE IF NOT EXISTS meta (name TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS worn_look (player TEXT PRIMARY KEY, look TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS portraits (player TEXT PRIMARY KEY, portrait TEXT NOT NULL, at BIGINT NOT NULL);
`

/**
 * What a database born before a column gets, once the tables are there:
 * `CREATE TABLE IF NOT EXISTS` leaves a table already there as it is. What
 * was counted before the modes were told apart goes to the squads: it is
 * where a wave is reached the highest, and the solo counters start true.
 */
export const MIGRATE_TABLES = `
ALTER TABLE wardrobe_gifts ADD COLUMN IF NOT EXISTS taken_at TEXT;
ALTER TABLE wardrobe_gifts ADD COLUMN IF NOT EXISTS seen_at TEXT;
ALTER TABLE kills ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'multiplayer';
ALTER TABLE kills ALTER COLUMN mode DROP DEFAULT;
ALTER TABLE kills DROP CONSTRAINT IF EXISTS kills_pkey;
ALTER TABLE kills ADD PRIMARY KEY (player, mode, kind);
ALTER TABLE runs ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'multiplayer';
ALTER TABLE runs ALTER COLUMN mode DROP DEFAULT;
ALTER TABLE runs DROP CONSTRAINT IF EXISTS runs_pkey;
ALTER TABLE runs ADD PRIMARY KEY (player, mode);
`
