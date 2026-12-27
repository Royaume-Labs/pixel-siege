/*
 * The store of `game-store.ts`, in PostgreSQL. Every call runs alone: a cap is
 * read before the row that fills it is written, and two callers must not both
 * find room for one more.
 */
import { createHmac, randomBytes } from 'node:crypto'
import { Pool } from 'pg'
import type { ChapterStats } from '../src/shared/types/stats.ts'
import { DAY, MAX_GAMES, MAX_KILL_ROWS, MAX_PLAYERS, MAX_PURCHASE_ROWS, MAX_ROOMS, MAX_SKIN_ROWS, type GameStore, type GameStoreOptions } from './game-store.ts'
import { CREATE_TABLES } from './postgres-schema.ts'
import { copySqliteStore } from './sqlite-to-postgres.ts'

/** The database may still be starting when the server comes up. */
const CONNECT_ATTEMPTS = 30
const CONNECT_DELAY_MS = 2000
const CONNECT_TIMEOUT_MS = 5000

export interface PostgresStoreOptions extends GameStoreOptions {
  /** The SQLite file of the server before PostgreSQL: carried in at the first start, then kept as a backup. */
  sqlitePath?: string
  /** Where the tables live when several stores share a database: a schema of its own. */
  schema?: string
  connectAttempts?: number
  connectDelayMs?: number
}

/** Creates the tables, asking again while the database refuses the connection. */
async function createTables(pool: Pool, attempts: number, delayMs: number) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await pool.query(CREATE_TABLES)
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)

      if (attempt >= attempts) throw new Error(`PostgreSQL answered nothing after ${attempts} attempts: ${reason}`)

      console.warn(`PostgreSQL is not ready yet (${reason}), attempt ${attempt} of ${attempts}`)
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }
}

export async function openPostgresStore(url: string, options: PostgresStoreOptions = {}): Promise<GameStore> {
  const { now = Date.now, secret = '', sqlitePath, schema, connectAttempts = CONNECT_ATTEMPTS, connectDelayMs = CONNECT_DELAY_MS } = options
  const pool = new Pool({ connectionString: url, max: 1, connectionTimeoutMillis: CONNECT_TIMEOUT_MS, ...(schema && { options: `-c search_path=${schema}` }) })

  // A connection the database drops emits its error on the pool: unheard, it would crash the server.
  pool.on('error', (error: Error) => console.error('PostgreSQL connection lost', error))

  try {
    await createTables(pool, connectAttempts, connectDelayMs)

    if (sqlitePath) {
      const client = await pool.connect()

      try {
        await copySqliteStore(sqlitePath, client)
      } finally {
        client.release()
      }
    }
  } catch (error) {
    await pool.end().catch(() => undefined)
    throw error
  }

  // The file alone does not give the ids that open the games.
  const key = (id: string) => createHmac('sha256', secret).update(id).digest('hex')
  const rows = async (text: string, values: unknown[] = []) => (await pool.query(text, values)).rows
  const written = async (text: string, values: unknown[] = []) => void (await pool.query(text, values))
  const changed = async (text: string, values: unknown[] = []) => (await pool.query(text, values)).rowCount ?? 0
  /** The `total` of a count. */
  const total = async (text: string, values: unknown[] = []) => Number((await rows(text, values))[0]!.total)
  const known = async (text: string, values: unknown[] = []) => (await rows(text, values)).length > 0

  let queue: Promise<unknown> = Promise.resolve()
  /** The calls yet to run, in order: what is asked first is answered first. */
  const alone = <T>(task: () => Promise<T>): Promise<T> => {
    const run = queue.then(task)

    queue = run.catch(() => undefined)
    return run
  }

  return {
    skins: (player, currency) =>
      alone(async () =>
        (await rows('SELECT weapon, skin, price, tx, owned FROM skins WHERE player = $1 AND currency = $2', [player, currency])).map((row) => ({
          weapon: String(row.weapon),
          skin: String(row.skin),
          price: Number(row.price),
          transaction: String(row.tx),
          owned: Boolean(row.owned),
        })),
      ),
    saveSkin: (player, currency, { weapon, skin, price, transaction, owned }) =>
      alone(async () => {
        // A payment already sent can always be finished.
        const pending = await known('SELECT 1 FROM skins WHERE player = $1 AND currency = $2 AND weapon = $3 AND skin = $4', [player, currency, weapon, skin])

        if (!pending && (await total('SELECT COUNT(*) AS total FROM skins')) >= MAX_SKIN_ROWS) {
          return false
        }

        await written(
          'INSERT INTO skins (player, currency, weapon, skin, price, tx, owned) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (player, currency, weapon, skin) DO UPDATE SET price = EXCLUDED.price, tx = EXCLUDED.tx, owned = GREATEST(skins.owned, EXCLUDED.owned)',
          [player, currency, weapon, skin, price, transaction, Number(owned)],
        )
        return true
      }),
    dropSkin: (player, currency, weapon, skin) =>
      alone(() =>
        written('DELETE FROM skins WHERE player = $1 AND currency = $2 AND weapon = $3 AND skin = $4 AND owned = 0', [player, currency, weapon, skin]),
      ),
    wornSkins: (player) =>
      alone(async () =>
        Object.fromEntries(
          (await rows('SELECT weapon, skin FROM worn WHERE player = $1', [player])).map((row) => [
            String(row.weapon),
            String(row.skin),
          ]),
        ),
      ),
    wearSkin: (player, weapon, skin) =>
      alone(async () => {
        if (skin === null) await written('DELETE FROM worn WHERE player = $1 AND weapon = $2', [player, weapon])
        else
          await written('INSERT INTO worn (player, weapon, skin) VALUES ($1, $2, $3) ON CONFLICT (player, weapon) DO UPDATE SET skin = EXCLUDED.skin', [
            player,
            weapon,
            skin,
          ])
      }),
    wardrobe: (player, currency) =>
      alone(async () =>
        (await rows('SELECT piece, price, tx, owned FROM wardrobe WHERE player = $1 AND currency = $2', [player, currency])).map((row) => ({
          piece: String(row.piece),
          price: Number(row.price),
          transaction: String(row.tx),
          owned: Boolean(row.owned),
        })),
      ),
    saveWardrobePiece: (player, currency, { piece, price, transaction, owned }) =>
      alone(async () => {
        // A payment already sent can always be finished.
        const pending = await known('SELECT 1 FROM wardrobe WHERE player = $1 AND currency = $2 AND piece = $3', [player, currency, piece])

        if (!pending && (await total('SELECT COUNT(*) AS total FROM wardrobe')) >= MAX_SKIN_ROWS) {
          return false
        }

        await written(
          'INSERT INTO wardrobe (player, currency, piece, price, tx, owned) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (player, currency, piece) DO UPDATE SET price = EXCLUDED.price, tx = EXCLUDED.tx, owned = GREATEST(wardrobe.owned, EXCLUDED.owned)',
          [player, currency, piece, price, transaction, Number(owned)],
        )
        return true
      }),
    dropWardrobePiece: (player, currency, piece) =>
      alone(() => written('DELETE FROM wardrobe WHERE player = $1 AND currency = $2 AND piece = $3 AND owned = 0', [player, currency, piece])),
    // The clock is read when the call comes, not when its turn comes: calls
    // made in order are used in order, whoever is late to answer.
    create: (data) => {
      const at = now()

      return alone(async () => {
        if ((await total('SELECT COUNT(*) AS total FROM games')) >= MAX_GAMES) {
          await written('DELETE FROM games WHERE used_at = (SELECT MIN(used_at) FROM games)')
        }

        // Unguessable: knowing it is what gives access to the game.
        const id = randomBytes(16).toString('hex')

        await written('INSERT INTO games (id, data, used_at) VALUES ($1, $2, $3)', [key(id), data, at])
        return id
      })
    },
    read: (id) => {
      const at = now()

      return alone(async () => {
        const row = (await rows('SELECT data FROM games WHERE id = $1', [key(id)]))[0]

        if (row === undefined) return null

        await written('UPDATE games SET used_at = $1 WHERE id = $2', [at, key(id)])
        return String(row.data)
      })
    },
    update: (id, data) => {
      const at = now()

      return alone(() => changed('UPDATE games SET data = $1, used_at = $2 WHERE id = $3', [data, at, key(id)])).then((count) => count > 0)
    },
    remove: (id) => alone(() => written('DELETE FROM games WHERE id = $1', [key(id)])),
    purge: (days) => {
      const before = now() - days * DAY

      return alone(() => changed('DELETE FROM games WHERE used_at < $1', [before]))
    },
    saveRoom: (code, data) => {
      const at = now()

      return alone(async () => {
        const saved = await known('SELECT 1 FROM rooms WHERE code = $1', [key(code)])

        if (!saved && (await total('SELECT COUNT(*) AS total FROM rooms')) >= MAX_ROOMS) {
          await written('DELETE FROM rooms WHERE used_at = (SELECT MIN(used_at) FROM rooms)')
        }

        await written(
          'INSERT INTO rooms (code, data, used_at) VALUES ($1, $2, $3) ON CONFLICT (code) DO UPDATE SET data = EXCLUDED.data, used_at = EXCLUDED.used_at',
          [key(code), data, at],
        )
      })
    },
    loadRoom: (code) =>
      alone(async () => {
        const row = (await rows('SELECT data FROM rooms WHERE code = $1', [key(code)]))[0]

        return row === undefined ? null : String(row.data)
      }),
    removeRoom: (code) => alone(() => written('DELETE FROM rooms WHERE code = $1', [key(code)])),
    loadRooms: () => alone(async () => (await rows('SELECT data FROM rooms')).map((row) => String(row.data))),
    purgeRooms: (days) => {
      const before = now() - days * DAY

      return alone(() => changed('DELETE FROM rooms WHERE used_at < $1', [before]))
    },
    royEarned: (day, player) =>
      alone(async () => {
        const row = (await rows('SELECT won FROM roy_days WHERE day = $1 AND player = $2', [day, player]))[0]

        return Number(row?.won ?? 0)
      }),
    royEarn: (day, player, amount) =>
      alone(() =>
        written('INSERT INTO roy_days (day, player, won) VALUES ($1, $2, $3) ON CONFLICT (day, player) DO UPDATE SET won = roy_days.won + EXCLUDED.won', [
          day,
          player,
          amount,
        ]),
      ),
    royBudget: (day) =>
      alone(async () => {
        const row = (await rows('SELECT budget FROM roy_budget WHERE day = $1', [day]))[0]

        return row === undefined ? null : Number(row.budget)
      }),
    roySpendBudget: (day, left) =>
      alone(() => written('INSERT INTO roy_budget (day, budget) VALUES ($1, $2) ON CONFLICT (day) DO UPDATE SET budget = EXCLUDED.budget', [day, left])),
    royRun: (player) =>
      alone(async () => {
        const row = (await rows('SELECT tracked, reached, advanced_at, rewarded_at FROM roy_runs WHERE player = $1', [player]))[0]

        return row === undefined
          ? null
          : { tracked: Number(row.tracked), reached: Number(row.reached), advancedAt: Number(row.advanced_at), rewardedAt: Number(row.rewarded_at) }
      }),
    royTrackRun: (player, tracked, reached, advancedAt) =>
      alone(() =>
        written(
          'INSERT INTO roy_runs (player, tracked, reached, advanced_at, rewarded_at) VALUES ($1, $2, $3, $4, 0) ON CONFLICT (player) DO UPDATE SET tracked = EXCLUDED.tracked, reached = EXCLUDED.reached, advanced_at = EXCLUDED.advanced_at',
          [player, tracked, reached, advancedAt],
        ),
      ),
    royRewardedAt: (player, at) => alone(() => written('UPDATE roy_runs SET rewarded_at = $1 WHERE player = $2', [at, player])),
    royOrder: (player) =>
      alone(async () => {
        const row = (await rows('SELECT key, tx FROM roy_orders WHERE player = $1', [player]))[0]

        return row === undefined ? null : { key: String(row.key), transaction: String(row.tx) }
      }),
    royRememberOrder: (player, key, transaction) =>
      alone(() =>
        written('INSERT INTO roy_orders (player, key, tx) VALUES ($1, $2, $3) ON CONFLICT (player) DO UPDATE SET key = EXCLUDED.key, tx = EXCLUDED.tx', [
          player,
          key,
          transaction,
        ]),
      ),
    royForgetOrder: (player) => alone(() => written('DELETE FROM roy_orders WHERE player = $1', [player])),
    savePurchase: ({ transaction, player, item, price, wave, at }) =>
      alone(async () => {
        if ((await total('SELECT COUNT(*) AS total FROM roy_purchases')) >= MAX_PURCHASE_ROWS) {
          await written('DELETE FROM roy_purchases WHERE transaction = (SELECT transaction FROM roy_purchases ORDER BY at ASC LIMIT 1)')
        }

        await written(
          'INSERT INTO roy_purchases (tx, player, item, price, wave, at, refunded_at) VALUES ($1, $2, $3, $4, $5, $6, 0) ON CONFLICT (tx) DO UPDATE SET refunded_at = roy_purchases.refunded_at',
          [transaction, player, item, price, wave, at],
        )
      }),
    purchase: (transaction) =>
      alone(async () => {
        const row = (await rows('SELECT player, item, price, wave, at, refunded_at FROM roy_purchases WHERE tx = $1', [transaction]))[0]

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
      }),
    setPurchaseRefunded: (transaction, at) =>
      alone(() => changed('UPDATE roy_purchases SET refunded_at = $1 WHERE tx = $2', [at ?? 0, transaction])).then((count) => count > 0),
    maintenance: () => alone(async () => Boolean((await rows('SELECT enabled FROM maintenance WHERE id = 1'))[0]?.enabled)),
    setMaintenance: (enabled) =>
      alone(() => written('INSERT INTO maintenance (id, enabled) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET enabled = EXCLUDED.enabled', [Number(enabled)])),
    meta: (name) =>
      alone(async () => {
        const row = (await rows('SELECT value FROM meta WHERE name = $1', [name]))[0]

        return row === undefined ? null : String(row.value)
      }),
    remember: (name, value) =>
      alone(async () => {
        await written('INSERT INTO meta (name, value) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING', [name, value])
        return String((await rows('SELECT value FROM meta WHERE name = $1', [name]))[0]!.value)
      }),
    recordKills: (player, kind, count) =>
      alone(async () => {
        const counted = await known('SELECT 1 FROM kills WHERE player = $1 AND kind = $2', [player, kind])

        if (!counted && (await total('SELECT COUNT(*) AS total FROM kills')) >= MAX_KILL_ROWS) return

        await written(
          'INSERT INTO kills (player, kind, count) VALUES ($1, $2, $3) ON CONFLICT (player, kind) DO UPDATE SET count = kills.count + EXCLUDED.count',
          [player, kind, count],
        )
      }),
    recordRun: (player, wave, victory) =>
      alone(async () => {
        const counted = await known('SELECT 1 FROM runs WHERE player = $1', [player])

        if (!counted && (await total('SELECT COUNT(*) AS total FROM runs')) >= MAX_PLAYERS) return

        await written(
          'INSERT INTO runs (player, runs, victories, wave) VALUES ($1, 1, $2, $3) ON CONFLICT (player) DO UPDATE SET runs = runs.runs + 1, victories = runs.victories + EXCLUDED.victories, wave = GREATEST(runs.wave, EXCLUDED.wave)',
          [player, Number(victory), wave],
        )
      }),
    telemetryTotals: () =>
      alone(async () => {
        const totals = (await rows('SELECT COALESCE(SUM(runs), 0) AS runs, COALESCE(SUM(victories), 0) AS victories FROM runs'))[0]!

        return {
          players: await total('SELECT COUNT(*) AS total FROM (SELECT player FROM kills UNION SELECT player FROM runs) AS players'),
          runs: Number(totals.runs),
          victories: Number(totals.victories),
          kills: Number((await rows('SELECT COALESCE(SUM(count), 0) AS kills FROM kills'))[0]!.kills),
        }
      }),
    topKills: (players) =>
      alone(async () =>
        (await rows("SELECT player, SUM(count) AS kills FROM kills WHERE player LIKE 'discord:%' GROUP BY player ORDER BY kills DESC LIMIT $1", [players])).map(
          (row) => ({ player: String(row.player), kills: Number(row.kills) }),
        ),
      ),
    topWaves: (players) =>
      alone(async () =>
        (await rows("SELECT player, wave FROM runs WHERE wave > 0 AND player LIKE 'discord:%' ORDER BY wave DESC LIMIT $1", [players])).map((row) => ({
          player: String(row.player),
          wave: Number(row.wave),
        })),
      ),
    topVictories: (players) =>
      alone(async () =>
        (await rows("SELECT player, victories FROM runs WHERE player LIKE 'discord:%' ORDER BY victories DESC LIMIT $1", [players])).map((row) => ({
          player: String(row.player),
          victories: Number(row.victories),
        })),
      ),
    playerCounters: (player) =>
      alone(async () => {
        const runs = (await rows('SELECT runs, victories, wave FROM runs WHERE player = $1', [player]))[0]

        return {
          kills: Number((await rows('SELECT COALESCE(SUM(count), 0) AS kills FROM kills WHERE player = $1', [player]))[0]!.kills),
          runs: Number(runs?.runs ?? 0),
          victories: Number(runs?.victories ?? 0),
          bestWave: Number(runs?.wave ?? 0),
        }
      }),
    recordProgress: (chapter, player, wave, completed) =>
      alone(async () => {
        const full = (await total('SELECT COUNT(*) AS total FROM progress')) >= MAX_PLAYERS

        if (full && !(await known('SELECT 1 FROM progress WHERE chapter = $1 AND player = $2', [chapter, key(player)]))) return

        await written(
          'INSERT INTO progress (chapter, player, wave, completed) VALUES ($1, $2, $3, $4) ON CONFLICT (chapter, player) DO UPDATE SET wave = GREATEST(progress.wave, EXCLUDED.wave), completed = GREATEST(progress.completed, EXCLUDED.completed)',
          [
            chapter,
            key(player),
            wave,
            Number(completed),
          ],
        )
      }),
    chapterStats: (chapter) =>
      alone(async () => {
        const stats: ChapterStats = {
          players: 0,
          completed: 0,
          waves: [],
        }

        for (const row of await rows(
          'SELECT wave, COUNT(*) AS players, SUM(completed) AS completed FROM progress WHERE chapter = $1 GROUP BY wave ORDER BY wave',
          [chapter],
        )) {
          stats.players += Number(row.players)
          stats.completed += Number(row.completed)
          stats.waves.push([
            Number(row.wave),
            Number(row.players),
          ])
        }

        return stats
      }),
    close: () => pool.end().then(() => undefined),
  }
}
