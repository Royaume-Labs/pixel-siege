/*
 * What the server keeps between two runs: saved games, rooms, skins, ROY,
 * statistics. Every call answers a promise, be it served by SQLite
 * (`openGameStore`) or by PostgreSQL (`postgres-store.ts`).
 */
import { createHmac, randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { ChapterStats } from '../src/shared/types/stats.ts'

/** Refuse new rooms past this. */
export const MAX_ROOMS = 2_000
/** Past this many games, the least recently used one gives way: a store full of a year of runs never refuses a save. */
export const MAX_GAMES = 20_000
/** Count no new player past this. */
export const MAX_PLAYERS = 200_000
/** A day, for the purges. */
export const DAY = 24 * 60 * 60 * 1000
/** Sell no new skin past this, against someone filling the disk. */
export const MAX_SKIN_ROWS = 500_000
/** Keep no more purchases than this: only the last quarter of an hour of them can be sold back. */
export const MAX_PURCHASE_ROWS = 100_000
/** Count no new kill row past this, for the same reason. */
export const MAX_KILL_ROWS = 500_000

export interface SkinRow {
  weapon: string
  skin: string
  price: number
  /** The payment sent to the bank, kept to be sent again if unanswered. */
  transaction: string
  owned: boolean
}

export interface WardrobeRow {
  piece: string
  price: number
  /** The payment sent to the bank, kept to be sent again if unanswered. */
  transaction: string
  owned: boolean
}

/** A purchase paid at a station, kept so that its weapon can be sold back. */
export interface PurchaseRow {
  transaction: string
  player: string
  item: string
  price: number
  wave: number
  at: number
  /** 0 while the purchase has not been paid back. */
  refundedAt: number
}

export interface GameStore {
  /** Bought and pending skins of a player, never purged. */
  skins(player: string, currency: string): Promise<SkinRow[]>
  /** @returns False when the store is full. */
  saveSkin(player: string, currency: string, row: SkinRow): Promise<boolean>
  /** Forget a payment the bank refused; a bought skin stays. */
  dropSkin(player: string, currency: string, weapon: string, skin: string): Promise<void>
  wornSkins(player: string): Promise<Record<string, string>>
  /** `null` goes back to the common skin. */
  wearSkin(player: string, weapon: string, skin: string | null): Promise<void>
  /** Bought and pending wardrobe pieces of a player, never purged. */
  wardrobe(player: string, currency: string): Promise<WardrobeRow[]>
  /** @returns False when the store is full. */
  saveWardrobePiece(player: string, currency: string, row: WardrobeRow): Promise<boolean>
  /** Forget a payment the bank refused; a bought piece stays. */
  dropWardrobePiece(player: string, currency: string, piece: string): Promise<void>
  /** Skins given to a player and not taken yet, each as `collection:number`. */
  wardrobeGifts(player: string, currency: string): Promise<string[]>
  /** A gift is written down; one already there stays as it is. */
  saveWardrobeGift(player: string, currency: string, gift: string): Promise<void>
  /** The gift taken: forgotten from then on. */
  dropWardrobeGift(player: string, currency: string, gift: string): Promise<void>
  /** @returns The id of the new game: when the store is full, the least recently used one gives way. */
  create(data: string): Promise<string>
  /** Reading a game counts as using it. */
  read(id: string): Promise<string | null>
  /** @returns False for a game that is not there. */
  update(id: string, data: string): Promise<boolean>
  remove(id: string): Promise<void>
  /** Delete the games unused for more than `days`. */
  purge(days: number): Promise<number>
  /** Online runs, kept under the code that joins them. */
  saveRoom(code: string, data: string): Promise<void>
  loadRoom(code: string): Promise<string | null>
  removeRoom(code: string): Promise<void>
  /** Every room kept, as saved. */
  loadRooms(): Promise<string[]>
  /** Delete the rooms nobody played in for more than `days`. */
  purgeRooms(days: number): Promise<number>
  /** ROY won by a player on a UTC day: persisted, a restart must not reset the caps. */
  royEarned(day: string, player: string): Promise<number>
  royEarn(day: string, player: string, amount: number): Promise<void>
  /** What the bank can still pay out that day, `null` until it is read. */
  royBudget(day: string): Promise<number | null>
  roySpendBudget(day: string, left: number): Promise<void>
  /** The counted wave of a player's run, the best ever reached and when: the anti-farm memory. */
  royRun(player: string): Promise<{
    tracked: number
    reached: number
    advancedAt: number
    rewardedAt: number
  } | null>
  royTrackRun(player: string, tracked: number, reached: number, advancedAt: number): Promise<void>
  royRewardedAt(player: string, at: number): Promise<void>
  /** The purchase whose answer is missing, kept to be sent again with its transaction. */
  royOrder(player: string): Promise<{
    key: string
    transaction: string
  } | null>
  royRememberOrder(player: string, key: string, transaction: string): Promise<void>
  royForgetOrder(player: string): Promise<void>
  /** Keep a purchase paid; the oldest gives way when the store is full. */
  savePurchase(purchase: Omit<PurchaseRow, 'refundedAt'>): Promise<void>
  purchase(transaction: string): Promise<PurchaseRow | null>
  /** Mark the purchase paid back at `at`, or not paid back with `null`. @returns False when it is not there. */
  setPurchaseRefunded(transaction: string, at: number | null): Promise<boolean>
  /** Whether the game is closed by an administrator. */
  maintenance(): Promise<boolean>
  setMaintenance(enabled: boolean): Promise<void>
  /** A value kept under a name between two runs, `null` until it is written. */
  meta(name: string): Promise<string | null>
  /** Keeps `value` under `name` unless one is there already. @returns What is kept, whoever came first. */
  remember(name: string, value: string): Promise<string>
  /** Zombies killed by a player, one row per kind. */
  recordKills(player: string, kind: string, count: number): Promise<void>
  /** A finished run, won or lost, and the wave it reached. */
  recordRun(player: string, wave: number, victory: boolean): Promise<void>
  /** The public counters of the whole game. */
  telemetryTotals(): Promise<{
    players: number
    runs: number
    victories: number
    kills: number
  }>
  /** The Discord players with the most zombies killed: an anonymous one is nobody to name. */
  topKills(players: number): Promise<
    {
      player: string
      kills: number
    }[]
  >
  /** The Discord players who went furthest in the waves. */
  topWaves(players: number): Promise<
    {
      player: string
      wave: number
    }[]
  >
  /** The Discord players with the most victories. */
  topVictories(players: number): Promise<
    {
      player: string
      victories: number
    }[]
  >
  /** The public counters of one player. */
  playerCounters(player: string): Promise<{
    kills: number
    runs: number
    victories: number
    bestWave: number
  }>
  /** Keep the best a player ever did in a chapter; never purged. */
  recordProgress(chapter: string, player: string, wave: number, completed: boolean): Promise<void>
  chapterStats(chapter: string): Promise<ChapterStats>
  close(): Promise<void>
}

export interface GameStoreOptions {
  now?: () => number
  /** Keys the hash that stands for each id on disk. */
  secret?: string
}

/** @param path A file, or `:memory:`. */
export function openGameStore(path: string, { now = Date.now, secret = '' }: GameStoreOptions = {}): GameStore {
  // The file alone does not give the ids that open the games.
  const key = (id: string) => createHmac('sha256', secret).update(id).digest('hex')
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const database = new DatabaseSync(path)
  database.exec('CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, data TEXT NOT NULL, used_at INTEGER NOT NULL)')
  database.exec('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, used_at INTEGER NOT NULL)')
  database.exec(
    'CREATE TABLE IF NOT EXISTS progress (chapter TEXT NOT NULL, player TEXT NOT NULL, wave INTEGER NOT NULL, completed INTEGER NOT NULL, PRIMARY KEY (chapter, player))',
  )
  const progressCount = database.prepare('SELECT COUNT(*) AS total FROM progress')
  const progressSelect = database.prepare('SELECT 1 FROM progress WHERE chapter = ? AND player = ?')
  const progressWrite = database.prepare(
    'INSERT INTO progress VALUES (?, ?, ?, ?) ON CONFLICT(chapter, player) DO UPDATE SET wave = MAX(wave, excluded.wave), completed = MAX(completed, excluded.completed)',
  )
  const progressWaves = database.prepare(
    'SELECT wave, COUNT(*) AS players, SUM(completed) AS completed FROM progress WHERE chapter = ? GROUP BY wave ORDER BY wave',
  )
  database.exec('CREATE TABLE IF NOT EXISTS worn (player TEXT NOT NULL, weapon TEXT NOT NULL, skin TEXT NOT NULL, PRIMARY KEY (player, weapon))')
  // Not hashed: a new server key must not lose what was paid for.
  database.exec(
    'CREATE TABLE IF NOT EXISTS skins (player TEXT NOT NULL, currency TEXT NOT NULL, weapon TEXT NOT NULL, skin TEXT NOT NULL, price INTEGER NOT NULL, tx TEXT NOT NULL, owned INTEGER NOT NULL, PRIMARY KEY (player, currency, weapon, skin))',
  )
  database.exec(
    'CREATE TABLE IF NOT EXISTS wardrobe (player TEXT NOT NULL, currency TEXT NOT NULL, piece TEXT NOT NULL, price INTEGER NOT NULL, tx TEXT NOT NULL, owned INTEGER NOT NULL, PRIMARY KEY (player, currency, piece))',
  )
  // The skins given and not taken yet: a row goes as its gift is.
  database.exec(
    'CREATE TABLE IF NOT EXISTS wardrobe_gifts (player TEXT NOT NULL, currency TEXT NOT NULL, gift TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (player, currency, gift))',
  )
  // The ROY caps and the counted waves of a run: a restart must not forget them.
  database.exec('CREATE TABLE IF NOT EXISTS roy_days (day TEXT NOT NULL, player TEXT NOT NULL, won INTEGER NOT NULL, PRIMARY KEY (day, player))')
  database.exec('CREATE TABLE IF NOT EXISTS roy_budget (day TEXT PRIMARY KEY, budget INTEGER NOT NULL)')
  database.exec(
    'CREATE TABLE IF NOT EXISTS roy_runs (player TEXT PRIMARY KEY, tracked INTEGER NOT NULL, reached INTEGER NOT NULL, advanced_at INTEGER NOT NULL, rewarded_at INTEGER NOT NULL)',
  )
  database.exec('CREATE TABLE IF NOT EXISTS roy_orders (player TEXT PRIMARY KEY, key TEXT NOT NULL, tx TEXT NOT NULL)')
  database.exec(
    'CREATE TABLE IF NOT EXISTS roy_purchases (tx TEXT PRIMARY KEY, player TEXT NOT NULL, item TEXT NOT NULL, price INTEGER NOT NULL, wave INTEGER NOT NULL, at INTEGER NOT NULL, refunded_at INTEGER NOT NULL)',
  )
  // The maintenance switch: one row only, so that a restart keeps the state.
  database.exec('CREATE TABLE IF NOT EXISTS maintenance (id INTEGER PRIMARY KEY CHECK (id = 1), enabled INTEGER NOT NULL)')
  // The public counters of the game: zombies killed and runs played.
  database.exec('CREATE TABLE IF NOT EXISTS kills (player TEXT NOT NULL, kind TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (player, kind))')
  database.exec('CREATE TABLE IF NOT EXISTS runs (player TEXT PRIMARY KEY, runs INTEGER NOT NULL, victories INTEGER NOT NULL, wave INTEGER NOT NULL DEFAULT 0)')
  // A database born before the wave of a run: the column is added, not lost.
  if (!(database.prepare('PRAGMA table_info(runs)').all() as { name: string }[]).some((column) => column.name === 'wave')) {
    database.exec('ALTER TABLE runs ADD COLUMN wave INTEGER NOT NULL DEFAULT 0')
  }
  // What a restart must find again: the version announced on Discord, the credentials of the voice relay.
  database.exec('CREATE TABLE IF NOT EXISTS meta (name TEXT PRIMARY KEY, value TEXT NOT NULL)')

  const skinCount = database.prepare('SELECT COUNT(*) AS total FROM skins')
  const skinSelect = database.prepare('SELECT weapon, skin, price, tx, owned FROM skins WHERE player = ? AND currency = ?')
  const skinWrite = database.prepare(
    'INSERT INTO skins VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(player, currency, weapon, skin) DO UPDATE SET price = excluded.price, tx = excluded.tx, owned = MAX(owned, excluded.owned)',
  )
  const skinDrop = database.prepare('DELETE FROM skins WHERE player = ? AND currency = ? AND weapon = ? AND skin = ? AND owned = 0')
  const wornSelect = database.prepare('SELECT weapon, skin FROM worn WHERE player = ?')
  const wornWrite = database.prepare('INSERT INTO worn VALUES (?, ?, ?) ON CONFLICT(player, weapon) DO UPDATE SET skin = excluded.skin')
  const wornDrop = database.prepare('DELETE FROM worn WHERE player = ? AND weapon = ?')
  const wardrobeCount = database.prepare('SELECT COUNT(*) AS total FROM wardrobe')
  const wardrobeSelect = database.prepare('SELECT piece, price, tx, owned FROM wardrobe WHERE player = ? AND currency = ?')
  const wardrobeWrite = database.prepare(
    'INSERT INTO wardrobe VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(player, currency, piece) DO UPDATE SET price = excluded.price, tx = excluded.tx, owned = MAX(owned, excluded.owned)',
  )
  const wardrobeDrop = database.prepare('DELETE FROM wardrobe WHERE player = ? AND currency = ? AND piece = ? AND owned = 0')
  const wardrobeGiftSelect = database.prepare('SELECT gift FROM wardrobe_gifts WHERE player = ? AND currency = ?')
  const wardrobeGiftWrite = database.prepare('INSERT INTO wardrobe_gifts VALUES (?, ?, ?, ?) ON CONFLICT(player, currency, gift) DO NOTHING')
  const wardrobeGiftDrop = database.prepare('DELETE FROM wardrobe_gifts WHERE player = ? AND currency = ? AND gift = ?')
  const royEarnedSelect = database.prepare('SELECT won FROM roy_days WHERE day = ? AND player = ?')
  const royEarnedWrite = database.prepare('INSERT INTO roy_days VALUES (?, ?, ?) ON CONFLICT(day, player) DO UPDATE SET won = won + excluded.won')
  const royBudgetSelect = database.prepare('SELECT budget FROM roy_budget WHERE day = ?')
  const royBudgetWrite = database.prepare('INSERT INTO roy_budget VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET budget = excluded.budget')
  const royRunSelect = database.prepare('SELECT tracked, reached, advanced_at, rewarded_at FROM roy_runs WHERE player = ?')
  const royRunWrite = database.prepare(
    'INSERT INTO roy_runs VALUES (?, ?, ?, ?, 0) ON CONFLICT(player) DO UPDATE SET tracked = excluded.tracked, reached = excluded.reached, advanced_at = excluded.advanced_at',
  )
  const royRewardedWrite = database.prepare('UPDATE roy_runs SET rewarded_at = ? WHERE player = ?')
  const royOrderSelect = database.prepare('SELECT key, tx FROM roy_orders WHERE player = ?')
  const royOrderWrite = database.prepare('INSERT INTO roy_orders VALUES (?, ?, ?) ON CONFLICT(player) DO UPDATE SET key = excluded.key, tx = excluded.tx')
  const royOrderDrop = database.prepare('DELETE FROM roy_orders WHERE player = ?')
  const purchaseCount = database.prepare('SELECT COUNT(*) AS total FROM roy_purchases')
  const purchaseSelect = database.prepare('SELECT player, item, price, wave, at, refunded_at FROM roy_purchases WHERE tx = ?')
  const purchaseWrite = database.prepare(
    'INSERT INTO roy_purchases VALUES (?, ?, ?, ?, ?, ?, 0) ON CONFLICT(tx) DO UPDATE SET refunded_at = roy_purchases.refunded_at',
  )
  const purchaseEvict = database.prepare('DELETE FROM roy_purchases WHERE tx = (SELECT tx FROM roy_purchases ORDER BY at ASC LIMIT 1)')
  const purchaseRefund = database.prepare('UPDATE roy_purchases SET refunded_at = ? WHERE tx = ?')
  const maintenanceSelect = database.prepare('SELECT enabled FROM maintenance WHERE id = 1')
  const maintenanceWrite = database.prepare('INSERT INTO maintenance VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET enabled = excluded.enabled')
  const metaSelect = database.prepare('SELECT value FROM meta WHERE name = ?')
  const metaKeep = database.prepare('INSERT INTO meta VALUES (?, ?) ON CONFLICT(name) DO NOTHING')
  const killWrite = database.prepare('INSERT INTO kills VALUES (?, ?, ?) ON CONFLICT(player, kind) DO UPDATE SET count = count + excluded.count')
  const killKnown = database.prepare('SELECT 1 FROM kills WHERE player = ? AND kind = ?')
  const killCount = database.prepare('SELECT COUNT(*) AS total FROM kills')
  const killTotal = database.prepare('SELECT COALESCE(SUM(count), 0) AS kills FROM kills')
  const killOf = database.prepare('SELECT COALESCE(SUM(count), 0) AS kills FROM kills WHERE player = ?')
  const killTop = database.prepare("SELECT player, SUM(count) AS kills FROM kills WHERE player LIKE 'discord:%' GROUP BY player ORDER BY kills DESC LIMIT ?")
  const runWrite = database.prepare(
    'INSERT INTO runs VALUES (?, 1, ?, ?) ON CONFLICT(player) DO UPDATE SET runs = runs + 1, victories = victories + excluded.victories, wave = MAX(wave, excluded.wave)',
  )
  const runKnown = database.prepare('SELECT 1 FROM runs WHERE player = ?')
  const runCount = database.prepare('SELECT COUNT(*) AS total FROM runs')
  const runTotal = database.prepare('SELECT COALESCE(SUM(runs), 0) AS runs, COALESCE(SUM(victories), 0) AS victories FROM runs')
  const runOf = database.prepare('SELECT runs, victories, wave FROM runs WHERE player = ?')
  const runTop = database.prepare("SELECT player, victories FROM runs WHERE player LIKE 'discord:%' ORDER BY victories DESC LIMIT ?")
  const waveTop = database.prepare("SELECT player, wave FROM runs WHERE wave > 0 AND player LIKE 'discord:%' ORDER BY wave DESC LIMIT ?")
  const playersTotal = database.prepare('SELECT COUNT(*) AS players FROM (SELECT player FROM kills UNION SELECT player FROM runs)')
  const roomCount = database.prepare('SELECT COUNT(*) AS total FROM rooms')
  const roomSelect = database.prepare('SELECT data FROM rooms WHERE code = ?')
  const roomWrite = database.prepare('INSERT INTO rooms VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET data = excluded.data, used_at = excluded.used_at')
  const roomDrop = database.prepare('DELETE FROM rooms WHERE code = ?')
  const roomAll = database.prepare('SELECT data FROM rooms')
  const roomEvict = database.prepare('DELETE FROM rooms WHERE used_at = (SELECT MIN(used_at) FROM rooms)')
  const roomExpire = database.prepare('DELETE FROM rooms WHERE used_at < ?')
  const count = database.prepare('SELECT COUNT(*) AS total FROM games')
  const insert = database.prepare('INSERT INTO games VALUES (?, ?, ?)')
  const gameEvict = database.prepare('DELETE FROM games WHERE used_at = (SELECT MIN(used_at) FROM games)')
  const select = database.prepare('SELECT data FROM games WHERE id = ?')
  const touch = database.prepare('UPDATE games SET used_at = ? WHERE id = ?')
  const write = database.prepare('UPDATE games SET data = ?, used_at = ? WHERE id = ?')
  const drop = database.prepare('DELETE FROM games WHERE id = ?')
  const expire = database.prepare('DELETE FROM games WHERE used_at < ?')

  // Nothing here awaits between a read and the write that follows it: every
  // call is over before another one starts, as when the store was synchronous.
  return {
    skins: async (player, currency) =>
      skinSelect
        .all(player, currency)
        .map((row) => ({
          weapon: String(row.weapon),
          skin: String(row.skin),
          price: Number(row.price),
          transaction: String(row.tx),
          owned: Boolean(row.owned),
        })),
    async saveSkin(player, currency, { weapon, skin, price, transaction, owned }) {
      // A payment already sent can always be finished.
      const known = skinSelect.all(player, currency).some((row) => row.weapon === weapon && row.skin === skin)

      if (!known && Number(skinCount.get()!.total) >= MAX_SKIN_ROWS) {
        return false
      }

      skinWrite.run(player, currency, weapon, skin, price, transaction, Number(owned))
      return true
    },
    dropSkin: async (player, currency, weapon, skin) => void skinDrop.run(player, currency, weapon, skin),
    wornSkins: async (player) =>
      Object.fromEntries(
        wornSelect.all(player).map((row) => [
          String(row.weapon),
          String(row.skin),
        ]),
      ),
    async wearSkin(player, weapon, skin) {
      if (skin === null) wornDrop.run(player, weapon)
      else wornWrite.run(player, weapon, skin)
    },
    wardrobe: async (player, currency) =>
      wardrobeSelect
        .all(player, currency)
        .map((row) => ({ piece: String(row.piece), price: Number(row.price), transaction: String(row.tx), owned: Boolean(row.owned) })),
    async saveWardrobePiece(player, currency, { piece, price, transaction, owned }) {
      // A payment already sent can always be finished.
      if (!wardrobeSelect.all(player, currency).some((row) => row.piece === piece) && Number(wardrobeCount.get()!.total) >= MAX_SKIN_ROWS) {
        return false
      }

      wardrobeWrite.run(player, currency, piece, price, transaction, Number(owned))
      return true
    },
    dropWardrobePiece: async (player, currency, piece) => void wardrobeDrop.run(player, currency, piece),
    wardrobeGifts: async (player, currency) => wardrobeGiftSelect.all(player, currency).map((row) => String(row.gift)),
    saveWardrobeGift: async (player, currency, gift) => void wardrobeGiftWrite.run(player, currency, gift, new Date().toISOString()),
    dropWardrobeGift: async (player, currency, gift) => void wardrobeGiftDrop.run(player, currency, gift),
    async create(data) {
      if (Number(count.get()!.total) >= MAX_GAMES) gameEvict.run()
      // Unguessable: knowing it is what gives access to the game.
      const id = randomBytes(16).toString('hex')
      insert.run(key(id), data, now())
      return id
    },
    async read(id) {
      const row = select.get(key(id))

      if (!row) return null

      touch.run(now(), key(id))
      return String(row.data)
    },
    update: async (id, data) => Number(write.run(data, now(), key(id)).changes) > 0,
    remove: async (id) => void drop.run(key(id)),
    purge: async (days) => Number(expire.run(now() - days * DAY).changes),
    async saveRoom(code, data) {
      if (Number(roomCount.get()!.total) >= MAX_ROOMS && !roomSelect.get(key(code))) roomEvict.run()
      roomWrite.run(key(code), data, now())
    },
    async loadRoom(code) {
      const row = roomSelect.get(key(code))
      return row ? String(row.data) : null
    },
    removeRoom: async (code) => void roomDrop.run(key(code)),
    loadRooms: async () => (roomAll.all() as { data: string }[]).map((row) => String(row.data)),
    purgeRooms: async (days) => Number(roomExpire.run(now() - days * DAY).changes),
    royEarned: async (day, player) => Number((royEarnedSelect.get(day, player) as { won?: number } | undefined)?.won ?? 0),
    royEarn: async (day, player, amount) => void royEarnedWrite.run(day, player, amount),
    async royBudget(day) {
      const row = royBudgetSelect.get(day) as { budget?: number } | undefined

      return row === undefined ? null : Number(row.budget)
    },
    roySpendBudget: async (day, left) => void royBudgetWrite.run(day, left),
    async royRun(player) {
      const row = royRunSelect.get(player) as
        | {
            tracked?: number
            reached?: number
            advanced_at?: number
            rewarded_at?: number
          }
        | undefined

      return row === undefined
        ? null
        : { tracked: Number(row.tracked), reached: Number(row.reached), advancedAt: Number(row.advanced_at), rewardedAt: Number(row.rewarded_at) }
    },
    royTrackRun: async (player, tracked, reached, advancedAt) => void royRunWrite.run(player, tracked, reached, advancedAt),
    royRewardedAt: async (player, at) => void royRewardedWrite.run(at, player),
    async royOrder(player) {
      const row = royOrderSelect.get(player) as
        | {
            key?: string
            tx?: string
          }
        | undefined

      return row === undefined ? null : { key: String(row.key), transaction: String(row.tx) }
    },
    royRememberOrder: async (player, key, transaction) => void royOrderWrite.run(player, key, transaction),
    royForgetOrder: async (player) => void royOrderDrop.run(player),
    async savePurchase({ transaction, player, item, price, wave, at }) {
      if (Number(purchaseCount.get()!.total) >= MAX_PURCHASE_ROWS) purchaseEvict.run()

      purchaseWrite.run(transaction, player, item, price, wave, at)
    },
    async purchase(transaction) {
      const row = purchaseSelect.get(transaction) as
        | {
            player?: string
            item?: string
            price?: number
            wave?: number
            at?: number
            refunded_at?: number
          }
        | undefined

      return row === undefined
        ? null
        : {
            transaction,
            player: String(row.player),
            item: String(row.item),
            price: Number(row.price),
            wave: Number(row.wave),
            at: Number(row.at),
            refundedAt: Number(row.refunded_at),
          }
    },
    setPurchaseRefunded: async (transaction, at) => Number(purchaseRefund.run(at ?? 0, transaction).changes) > 0,
    maintenance: async () => Boolean((maintenanceSelect.get() as { enabled?: number } | undefined)?.enabled),
    setMaintenance: async (enabled) => void maintenanceWrite.run(Number(enabled)),
    async meta(name) {
      const row = metaSelect.get(name) as { value?: string } | undefined

      return row === undefined ? null : String(row.value)
    },
    async remember(name, value) {
      metaKeep.run(name, value)
      return String((metaSelect.get(name) as { value: string }).value)
    },
    async recordKills(player, kind, count) {
      if (!killKnown.get(player, kind) && Number(killCount.get()!.total) >= MAX_KILL_ROWS) return

      killWrite.run(player, kind, count)
    },
    async recordRun(player, wave, victory) {
      if (!runKnown.get(player) && Number(runCount.get()!.total) >= MAX_PLAYERS) return

      runWrite.run(player, Number(victory), wave)
    },
    telemetryTotals: async () => {
      const totals = runTotal.get() as {
        runs: number
        victories: number
      }

      return {
        players: Number((playersTotal.get() as { players: number }).players),
        runs: Number(totals.runs),
        victories: Number(totals.victories),
        kills: Number((killTotal.get() as { kills: number }).kills),
      }
    },
    topKills: async (players) =>
      (
        killTop.all(players) as {
          player: string
          kills: number
        }[]
      ).map((row) => ({ player: String(row.player), kills: Number(row.kills) })),
    topWaves: async (players) =>
      (
        waveTop.all(players) as {
          player: string
          wave: number
        }[]
      ).map((row) => ({ player: String(row.player), wave: Number(row.wave) })),
    topVictories: async (players) =>
      (
        runTop.all(players) as {
          player: string
          victories: number
        }[]
      ).map((row) => ({ player: String(row.player), victories: Number(row.victories) })),
    async playerCounters(player) {
      const runs = runOf.get(player) as
        | {
            runs: number
            victories: number
            wave: number
          }
        | undefined

      return {
        kills: Number((killOf.get(player) as { kills: number }).kills),
        runs: runs ? Number(runs.runs) : 0,
        victories: runs ? Number(runs.victories) : 0,
        bestWave: runs ? Number(runs.wave) : 0,
      }
    },
    async recordProgress(chapter, player, wave, completed) {
      const full = Number(progressCount.get()!.total) >= MAX_PLAYERS

      if (full && !progressSelect.get(chapter, key(player))) return

      progressWrite.run(chapter, key(player), wave, Number(completed))
    },
    async chapterStats(chapter) {
      const stats: ChapterStats = {
        players: 0,
        completed: 0,
        waves: [],
      }

      for (const row of progressWaves.all(chapter)) {
        stats.players += Number(row.players)
        stats.completed += Number(row.completed)
        stats.waves.push([
          Number(row.wave),
          Number(row.players),
        ])
      }

      return stats
    },
    close: async () => void database.close(),
  }
}
