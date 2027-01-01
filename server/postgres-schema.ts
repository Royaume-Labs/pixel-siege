/*
 * The tables of the store in PostgreSQL: the server creates them at its first
 * start, and `schema.ts` declares them for Drizzle.
 */
import { CRATE_IDS, COLLECTION_IDS, PIECE_PREFIX_IDS, SLOT_IDS, SKIN_IDS, WEAPON_IDS } from "@/game/data/delivery-ids"

/**
 * Written by hand, and kept to `schema.ts` by `postgres-schema.test.ts`: Drizzle
 * creates tables through `drizzle-kit`, a migration tool the server does
 * without, so that nothing is left to run before a deployment.
 */
export const CREATE_TABLES = `
CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, data TEXT NOT NULL, used_at BIGINT NOT NULL, player TEXT, token TEXT);
CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, used_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS progress (chapter TEXT NOT NULL, player TEXT NOT NULL, wave INTEGER NOT NULL, completed INTEGER NOT NULL, PRIMARY KEY (chapter, player));
CREATE TABLE IF NOT EXISTS worn (player TEXT NOT NULL, weapon TEXT NOT NULL, skin TEXT NOT NULL, PRIMARY KEY (player, weapon));
CREATE TABLE IF NOT EXISTS skins (player TEXT NOT NULL, currency TEXT NOT NULL, weapon TEXT NOT NULL, skin TEXT NOT NULL, price INTEGER NOT NULL, tx TEXT NOT NULL, owned INTEGER NOT NULL, PRIMARY KEY (player, currency, weapon, skin));
CREATE TABLE IF NOT EXISTS wardrobe (player TEXT NOT NULL, currency TEXT NOT NULL, piece TEXT NOT NULL, price INTEGER NOT NULL, tx TEXT NOT NULL, owned INTEGER NOT NULL, PRIMARY KEY (player, currency, piece));
CREATE TABLE IF NOT EXISTS wardrobe_gifts (player TEXT NOT NULL, currency TEXT NOT NULL, gift TEXT NOT NULL, at TEXT NOT NULL, taken_at TEXT, seen_at TEXT, PRIMARY KEY (player, currency, gift));
CREATE TABLE IF NOT EXISTS roy_days (day TEXT NOT NULL, player TEXT NOT NULL, won INTEGER NOT NULL, PRIMARY KEY (day, player));
CREATE TABLE IF NOT EXISTS roy_budget (day TEXT PRIMARY KEY, budget INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS roy_runs (player TEXT PRIMARY KEY, tracked INTEGER NOT NULL, reached INTEGER NOT NULL, advanced_at BIGINT NOT NULL, rewarded_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS roy_purchases (tx TEXT PRIMARY KEY, player TEXT NOT NULL, item TEXT NOT NULL, price INTEGER NOT NULL, wave INTEGER NOT NULL, at BIGINT NOT NULL, refunded_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS maintenance (id INTEGER PRIMARY KEY CHECK (id = 1), enabled INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS kills (player TEXT NOT NULL, mode TEXT NOT NULL, kind TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (player, mode, kind));
CREATE TABLE IF NOT EXISTS runs (player TEXT NOT NULL, mode TEXT NOT NULL, runs INTEGER NOT NULL, victories INTEGER NOT NULL, wave INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (player, mode));
CREATE TABLE IF NOT EXISTS kill_details (day TEXT NOT NULL, player TEXT NOT NULL, kind TEXT NOT NULL, weapon TEXT NOT NULL, zone TEXT NOT NULL, critical INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (day, player, kind, weapon, zone, critical));
CREATE TABLE IF NOT EXISTS meta (name TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS worn_look (player TEXT PRIMARY KEY, look TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS portraits (player TEXT PRIMARY KEY, portrait TEXT NOT NULL, at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS players_progress (player TEXT PRIMARY KEY, xp INTEGER NOT NULL, prestiges INTEGER NOT NULL, xp_today_day TEXT NOT NULL, xp_today INTEGER NOT NULL, converted INTEGER NOT NULL, class_slot INTEGER NOT NULL DEFAULT 1, reached INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS player_boosts (player TEXT NOT NULL, boost TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (player, boost));
CREATE TABLE IF NOT EXISTS player_boost_running (player TEXT PRIMARY KEY, boost TEXT NOT NULL, ends_at BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS finishes (player TEXT NOT NULL, currency TEXT NOT NULL, finish TEXT NOT NULL, price INTEGER NOT NULL, tx TEXT NOT NULL, owned INTEGER NOT NULL, PRIMARY KEY (player, currency, finish));
CREATE TABLE IF NOT EXISTS worn_finishes (player TEXT PRIMARY KEY, finish TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS attachments (player TEXT NOT NULL, currency TEXT NOT NULL, attachment TEXT NOT NULL, price INTEGER NOT NULL, tx TEXT NOT NULL, owned INTEGER NOT NULL, PRIMARY KEY (player, currency, attachment));
CREATE TABLE IF NOT EXISTS player_classes (player TEXT NOT NULL, slot INTEGER NOT NULL, name TEXT NOT NULL, main TEXT NOT NULL, main_rarity INTEGER NOT NULL, main_tunes TEXT NOT NULL, main_attachments TEXT NOT NULL, side TEXT NOT NULL, side_rarity INTEGER NOT NULL, side_tunes TEXT NOT NULL, side_attachments TEXT NOT NULL, PRIMARY KEY (player, slot));
CREATE TABLE IF NOT EXISTS wave_replays (player TEXT NOT NULL, wave INTEGER NOT NULL, replays INTEGER NOT NULL, PRIMARY KEY (player, wave));
CREATE TABLE IF NOT EXISTS quest_draws (player TEXT NOT NULL, series INTEGER NOT NULL, quest TEXT NOT NULL, tier TEXT NOT NULL, goal INTEGER NOT NULL, progress INTEGER NOT NULL, drawn_at BIGINT NOT NULL, done_at BIGINT NOT NULL, said_at BIGINT NOT NULL, claimed_at BIGINT NOT NULL, PRIMARY KEY (player, series, quest));
CREATE TABLE IF NOT EXISTS quest_tally (player TEXT PRIMARY KEY, tally TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS shop_orders (player TEXT PRIMARY KEY, key TEXT NOT NULL, tx TEXT NOT NULL);
`

/**
 * What a database born before a column gets, once the tables are there:
 * `CREATE TABLE IF NOT EXISTS` leaves a table already there as it is. What
 * was counted before the modes were told apart goes to the squads: it is
 * where a wave is reached the highest, and the solo counters start true.
 */
const COLUMNS_ADDED = `
ALTER TABLE games ADD COLUMN IF NOT EXISTS player TEXT;
ALTER TABLE games ADD COLUMN IF NOT EXISTS token TEXT;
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
ALTER TABLE player_classes ADD COLUMN IF NOT EXISTS main_attachments TEXT NOT NULL DEFAULT '{}';
ALTER TABLE player_classes ALTER COLUMN main_attachments DROP DEFAULT;
ALTER TABLE player_classes ADD COLUMN IF NOT EXISTS side_attachments TEXT NOT NULL DEFAULT '{}';
ALTER TABLE player_classes ALTER COLUMN side_attachments DROP DEFAULT;
`

/** `CASE column WHEN 'old' THEN 'new' … ELSE column END`: the ids a table gives up, in SQL. */
const choice = (column: string, table: Readonly<Record<string, string>>) =>
  [`CASE ${column}`, ...Object.entries(table).map(([from, to]) => `WHEN '${from}' THEN '${to}'`), `ELSE ${column} END`].join(" ")

/** The values of a table, as a list SQL reads. */
const anyOf = (table: Readonly<Record<string, string>>) =>
  Object.keys(table)
    .map((id) => `'${id}'`)
    .join(", ")

/** A piece as the delivery named it, under its id of the game: the initials become the collection, the slot its id, the number stays. A piece already in English comes out as it went in. */
const piece = (column: string) => {
  const parts = `string_to_array(${column}, '_')`
  const count = `array_length(${parts}, 1)`

  return `(CASE WHEN ${count} = 3 THEN ${choice(`(${parts})[1]`, PIECE_PREFIX_IDS)} || '_' ELSE '' END) || ${choice(`(${parts})[${count} - 1]`, SLOT_IDS)} || '_' || (${parts})[${count}]`
}

/** A piece as the delivery named it, at the start of a value or after a comma. */
const DELIVERED_PIECE = `(((${Object.keys(PIECE_PREFIX_IDS).join("|")})_)?(${Object.keys(SLOT_IDS).join("|")})_[0-9]+)`

/** The collections a gift names in French: those whose id changed. */
const RENAMED_COLLECTIONS = Object.fromEntries(Object.entries(COLLECTION_IDS).filter(([from, to]) => from !== to))
/** The key of an order names its crate: `crate:<id>`. */
const CRATE_KEYS = Object.fromEntries(Object.entries(CRATE_IDS).map(([from, to]) => [`crate:${from}`, `crate:${to}`]))

/** A column of JSON text where the quoted ids of a table are replaced, as a saved run names a weapon. */
const replaced = (column: string, table: Readonly<Record<string, string>>) =>
  Object.entries(table).reduce((sql, [from, to]) => `replace(${sql}, '"${from}"', '"${to}"')`, column)

const holding = (column: string, table: Readonly<Record<string, string>>) =>
  Object.keys(table)
    .map((id) => `${column} LIKE '%"${id}"%'`)
    .join(" OR ")

/**
 * What a database born before the ids of the game were English holds: the
 * skins, the pieces, the looks, the gifts, the crates and the one weapon named
 * in French, renamed in place. A row already in English matches none of the
 * `WHERE`, so this runs at each start and changes nothing then.
 */
export const RENAMED_IDS = `
UPDATE worn SET skin = ${choice("skin", SKIN_IDS)} WHERE skin IN (${anyOf(SKIN_IDS)});
UPDATE worn SET weapon = ${choice("weapon", WEAPON_IDS)} WHERE weapon IN (${anyOf(WEAPON_IDS)});
UPDATE skins SET skin = ${choice("skin", SKIN_IDS)}, weapon = ${choice("weapon", WEAPON_IDS)} WHERE skin IN (${anyOf(SKIN_IDS)}) OR weapon IN (${anyOf(WEAPON_IDS)});
UPDATE wardrobe SET piece = ${piece("piece")} WHERE piece ~ '^${DELIVERED_PIECE}$';
UPDATE wardrobe_gifts SET gift = ${choice("split_part(gift, ':', 1)", RENAMED_COLLECTIONS)} || ':' || substr(gift, position(':' in gift) + 1) WHERE split_part(gift, ':', 1) IN (${anyOf(RENAMED_COLLECTIONS)});
UPDATE worn_look SET look = (SELECT string_agg(${piece("part")}, ',' ORDER BY at) FROM unnest(string_to_array(worn_look.look, ',')) WITH ORDINALITY AS undone(part, at)) WHERE look ~ '(^|,)${DELIVERED_PIECE}(,|$)';
UPDATE shop_orders SET key = ${choice("key", CRATE_KEYS)} WHERE key IN (${anyOf(CRATE_KEYS)});
UPDATE kill_details SET weapon = ${choice("weapon", WEAPON_IDS)} WHERE weapon IN (${anyOf(WEAPON_IDS)});
UPDATE player_classes SET main = ${choice("main", WEAPON_IDS)}, side = ${choice("side", WEAPON_IDS)} WHERE main IN (${anyOf(WEAPON_IDS)}) OR side IN (${anyOf(WEAPON_IDS)});
UPDATE games SET data = ${replaced("data", WEAPON_IDS)} WHERE ${holding("data", WEAPON_IDS)};
UPDATE rooms SET data = ${replaced("data", WEAPON_IDS)} WHERE ${holding("data", WEAPON_IDS)};
`

/**
 * What the server runs at each start, the tables once created: the columns of
 * old databases, then the ids they hold in French, then the pending ROY
 * orders, renamed and kept under their player's key in the one table of
 * orders. A player holding both a shop order and a ROY order keeps the shop
 * one, already in the table.
 */
export const MIGRATE_TABLES = `${COLUMNS_ADDED}
${RENAMED_IDS}
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'roy_orders') THEN
    UPDATE roy_orders SET key = ${choice("key", CRATE_KEYS)} WHERE key IN (${anyOf(CRATE_KEYS)});
    INSERT INTO shop_orders (player, key, tx) SELECT 'discord:' || player, key, tx FROM roy_orders ON CONFLICT (player) DO NOTHING;
    DROP TABLE roy_orders;
  END IF;
END $$;`
