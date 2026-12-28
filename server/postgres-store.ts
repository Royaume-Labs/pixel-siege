/*
 * The store of `game-store.ts`, in PostgreSQL through Drizzle. Every call runs
 * alone: a cap is read before the row that fills it is written, and two callers
 * must not both find room for one more.
 */
import { createHmac, randomBytes } from 'node:crypto'
import { and, count, desc, eq, gt, like, lt, min, sql, type SQL } from 'drizzle-orm'
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { type AnyPgColumn, union } from 'drizzle-orm/pg-core'
import { Pool } from 'pg'
import type { ChapterStats } from '../src/shared/types/stats.ts'
import { DAY, MAX_GAMES, MAX_KILL_ROWS, MAX_PLAYERS, MAX_PURCHASE_ROWS, MAX_ROOMS, MAX_SKIN_ROWS, type GameStore, type GameStoreOptions } from './game-store.ts'
import { CREATE_TABLES } from './postgres-schema.ts'
import { games, kills, maintenance, meta, progress, rooms, royBudget, royDays, royOrders, royPurchases, royRuns, runs, skins, wardrobe, wardrobeGifts, worn } from './schema.ts'
import { copySqliteStore } from './sqlite-to-postgres.ts'

/** The database may still be starting when the server comes up. */
const CONNECT_ATTEMPTS = 30
const CONNECT_DELAY_MS = 2000
const CONNECT_TIMEOUT_MS = 5000

/** The greater of what is kept and of what comes: SQLite writes it `MAX(a, b)`, an aggregate in PostgreSQL, and Drizzle has no function for it. */
const greatest = (kept: AnyPgColumn, incoming: number) => sql<number>`greatest(${kept}, ${incoming})`

// Sums over a whole table, named once: `pg` answers a sum as text, so each one is read as a number.
const KILLS = sql<number>`sum(${kills.count})`.mapWith(Number)
const PLAYED = sql<number>`sum(${runs.runs})`.mapWith(Number)
const VICTORIES = sql<number>`sum(${runs.victories})`.mapWith(Number)

/** A sum over no row is `0`, not `null`. */
const totalOf = (summed: SQL<number>) => sql<number>`coalesce(${summed}, 0)`.mapWith(Number)

export interface PostgresStoreOptions extends GameStoreOptions {
  /** The SQLite file of the server before PostgreSQL: carried in at the first start, then kept as a backup. */
  sqlitePath?: string
  /** Where the tables live when several stores share a database: a schema of its own. */
  schema?: string
  connectAttempts?: number
  connectDelayMs?: number
}

/** Creates the tables, asking again while the database refuses the connection. */
async function createTables(db: NodePgDatabase, attempts: number, delayMs: number) {
  for (let attempt = 1; ; attempt++) {
    try {
      // Drizzle leaves the creation of a table to `drizzle-kit`, a migration tool the server does without: `postgres-schema.ts` holds the statements.
      return await db.execute(sql.raw(CREATE_TABLES))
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
  const db = drizzle({ client: pool })

  // A connection the database drops emits its error on the pool: unheard, it would crash the server.
  pool.on('error', (error: Error) => console.error('PostgreSQL connection lost', error))

  try {
    await createTables(db, connectAttempts, connectDelayMs)

    if (sqlitePath) {
      // The copy holds one connection from its `BEGIN` to its `COMMIT` and writes thousands of parameters at once: Drizzle has no call for either.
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

  let queue: Promise<unknown> = Promise.resolve()

  /** The calls yet to run, in order: what is asked first is answered first. */
  const alone = <T>(task: () => PromiseLike<T>): Promise<T> => {
    const run = queue.then(task)

    queue = run.catch(() => undefined)
    return run
  }

  /** A call that only writes. */
  const write = (task: () => PromiseLike<unknown>): Promise<void> => alone(task).then(() => undefined)

  /** A call answered by how many rows it changed. */
  const changed = (task: () => PromiseLike<{ rowCount: number | null }>): Promise<number> => alone(task).then((result) => result.rowCount ?? 0)

  /** The row used least recently, which gives way when the table is full. */
  const leastRecentlyUsed = (table: typeof games | typeof rooms) => db.select({ usedAt: min(table.usedAt) }).from(table)

  /** The purchase kept first, the one a full table forgets. */
  const oldestPurchase = () => db.select({ transaction: royPurchases.transaction }).from(royPurchases).orderBy(royPurchases.at).limit(1)

  /** Every player the game counted, once: who killed and who ran is one player. */
  const everyPlayer = () => union(db.select({ player: kills.player }).from(kills), db.select({ player: runs.player }).from(runs)).as('players')

  return {
    skins: (player, currency) =>
      alone(async () =>
        (
          await db
            .select({ weapon: skins.weapon, skin: skins.skin, price: skins.price, transaction: skins.transaction, owned: skins.owned })
            .from(skins)
            .where(and(eq(skins.player, player), eq(skins.currency, currency)))
        ).map(({ owned, ...row }) => ({ ...row, owned: Boolean(owned) })),
      ),
    saveSkin: (player, currency, { weapon, skin, price, transaction, owned }) =>
      alone(async () => {
        // A payment already sent can always be finished.
        const pending = await db.$count(skins, and(eq(skins.player, player), eq(skins.currency, currency), eq(skins.weapon, weapon), eq(skins.skin, skin)))

        if (pending === 0 && (await db.$count(skins)) >= MAX_SKIN_ROWS) return false

        await db
          .insert(skins)
          .values({ player, currency, weapon, skin, price, transaction, owned: Number(owned) })
          .onConflictDoUpdate({
            target: [skins.player, skins.currency, skins.weapon, skins.skin],
            set: { price, transaction, owned: greatest(skins.owned, Number(owned)) },
          })
        return true
      }),
    dropSkin: (player, currency, weapon, skin) =>
      write(() =>
        db.delete(skins).where(and(eq(skins.player, player), eq(skins.currency, currency), eq(skins.weapon, weapon), eq(skins.skin, skin), eq(skins.owned, 0))),
      ),
    wornSkins: (player) =>
      alone(async () =>
        Object.fromEntries(
          (await db.select({ weapon: worn.weapon, skin: worn.skin }).from(worn).where(eq(worn.player, player))).map((row) => [row.weapon, row.skin]),
        ),
      ),
    wearSkin: (player, weapon, skin) =>
      skin === null
        ? write(() => db.delete(worn).where(and(eq(worn.player, player), eq(worn.weapon, weapon))))
        : write(() =>
            db
              .insert(worn)
              .values({ player, weapon, skin })
              .onConflictDoUpdate({
                target: [worn.player, worn.weapon],
                set: { skin },
              }),
          ),
    wardrobe: (player, currency) =>
      alone(async () =>
        (
          await db
            .select({ piece: wardrobe.piece, price: wardrobe.price, transaction: wardrobe.transaction, owned: wardrobe.owned })
            .from(wardrobe)
            .where(and(eq(wardrobe.player, player), eq(wardrobe.currency, currency)))
        ).map(({ owned, ...row }) => ({ ...row, owned: Boolean(owned) })),
      ),
    saveWardrobePiece: (player, currency, { piece, price, transaction, owned }) =>
      alone(async () => {
        // A payment already sent can always be finished.
        const pending = await db.$count(wardrobe, and(eq(wardrobe.player, player), eq(wardrobe.currency, currency), eq(wardrobe.piece, piece)))

        if (pending === 0 && (await db.$count(wardrobe)) >= MAX_SKIN_ROWS) return false

        await db
          .insert(wardrobe)
          .values({ player, currency, piece, price, transaction, owned: Number(owned) })
          .onConflictDoUpdate({
            target: [wardrobe.player, wardrobe.currency, wardrobe.piece],
            set: { price, transaction, owned: greatest(wardrobe.owned, Number(owned)) },
          })
        return true
      }),
    dropWardrobePiece: (player, currency, piece) =>
      write(() =>
        db.delete(wardrobe).where(and(eq(wardrobe.player, player), eq(wardrobe.currency, currency), eq(wardrobe.piece, piece), eq(wardrobe.owned, 0))),
      ),
    wardrobeGifts: (player, currency) =>
      alone(async () =>
        (
          await db
            .select({ gift: wardrobeGifts.gift })
            .from(wardrobeGifts)
            .where(and(eq(wardrobeGifts.player, player), eq(wardrobeGifts.currency, currency)))
        ).map(({ gift }) => gift),
      ),
    saveWardrobeGift: (player, currency, gift) =>
      write(() => db.insert(wardrobeGifts).values({ player, currency, gift, at: new Date().toISOString() }).onConflictDoNothing()),
    dropWardrobeGift: (player, currency, gift) =>
      write(() => db.delete(wardrobeGifts).where(and(eq(wardrobeGifts.player, player), eq(wardrobeGifts.currency, currency), eq(wardrobeGifts.gift, gift)))),
    // The clock is read when the call comes, not when its turn comes: calls
    // made in order are used in order, whoever is late to answer.
    create: (data) => {
      const at = now()

      return alone(async () => {
        if ((await db.$count(games)) >= MAX_GAMES) await db.delete(games).where(eq(games.usedAt, leastRecentlyUsed(games)))

        // Unguessable: knowing it is what gives access to the game.
        const id = randomBytes(16).toString('hex')

        await db.insert(games).values({ id: key(id), data, usedAt: at })
        return id
      })
    },
    read: (id) => {
      const at = now()
      const stored = key(id)

      return alone(async () => {
        const row = (await db.select({ data: games.data }).from(games).where(eq(games.id, stored)))[0]

        if (row === undefined) return null

        await db.update(games).set({ usedAt: at }).where(eq(games.id, stored))
        return row.data
      })
    },
    update: (id, data) => {
      const at = now()

      return changed(() =>
        db
          .update(games)
          .set({ data, usedAt: at })
          .where(eq(games.id, key(id))),
      ).then((rows) => rows > 0)
    },
    remove: (id) => write(() => db.delete(games).where(eq(games.id, key(id)))),
    purge: (days) => {
      const before = now() - days * DAY

      return changed(() => db.delete(games).where(lt(games.usedAt, before)))
    },
    saveRoom: (code, data) => {
      const at = now()
      const stored = key(code)

      return alone(async () => {
        const saved = await db.$count(rooms, eq(rooms.code, stored))

        if (saved === 0 && (await db.$count(rooms)) >= MAX_ROOMS) await db.delete(rooms).where(eq(rooms.usedAt, leastRecentlyUsed(rooms)))

        await db
          .insert(rooms)
          .values({ code: stored, data, usedAt: at })
          .onConflictDoUpdate({
            target: rooms.code,
            set: { data, usedAt: at },
          })
      })
    },
    loadRoom: (code) =>
      alone(
        async () =>
          (
            await db
              .select({ data: rooms.data })
              .from(rooms)
              .where(eq(rooms.code, key(code)))
          )[0]?.data ?? null,
      ),
    removeRoom: (code) => write(() => db.delete(rooms).where(eq(rooms.code, key(code)))),
    loadRooms: () => alone(async () => (await db.select({ data: rooms.data }).from(rooms)).map((row) => row.data)),
    purgeRooms: (days) => {
      const before = now() - days * DAY

      return changed(() => db.delete(rooms).where(lt(rooms.usedAt, before)))
    },
    royEarned: (day, player) =>
      alone(
        async () =>
          (
            await db
              .select({ won: royDays.won })
              .from(royDays)
              .where(and(eq(royDays.day, day), eq(royDays.player, player)))
          )[0]?.won ?? 0,
      ),
    royEarn: (day, player, amount) =>
      write(() =>
        db
          .insert(royDays)
          .values({ day, player, won: amount })
          .onConflictDoUpdate({
            target: [royDays.day, royDays.player],
            set: { won: sql`${royDays.won} + ${amount}` },
          }),
      ),
    royBudget: (day) => alone(async () => (await db.select({ budget: royBudget.budget }).from(royBudget).where(eq(royBudget.day, day)))[0]?.budget ?? null),
    roySpendBudget: (day, left) =>
      write(() =>
        db
          .insert(royBudget)
          .values({ day, budget: left })
          .onConflictDoUpdate({
            target: royBudget.day,
            set: { budget: left },
          }),
      ),
    royRun: (player) =>
      alone(
        async () =>
          (
            await db
              .select({ tracked: royRuns.tracked, reached: royRuns.reached, advancedAt: royRuns.advancedAt, rewardedAt: royRuns.rewardedAt })
              .from(royRuns)
              .where(eq(royRuns.player, player))
          )[0] ?? null,
      ),
    royTrackRun: (player, tracked, reached, advancedAt) =>
      write(() =>
        db.insert(royRuns).values({ player, tracked, reached, advancedAt, rewardedAt: 0 }).onConflictDoUpdate({
          target: royRuns.player,
          set: { tracked, reached, advancedAt },
        }),
      ),
    royRewardedAt: (player, at) => write(() => db.update(royRuns).set({ rewardedAt: at }).where(eq(royRuns.player, player))),
    royOrder: (player) =>
      alone(
        async () =>
          (await db.select({ key: royOrders.key, transaction: royOrders.transaction }).from(royOrders).where(eq(royOrders.player, player)))[0] ?? null,
      ),
    royRememberOrder: (player, key, transaction) =>
      write(() =>
        db.insert(royOrders).values({ player, key, transaction }).onConflictDoUpdate({
          target: royOrders.player,
          set: { key, transaction },
        }),
      ),
    royForgetOrder: (player) => write(() => db.delete(royOrders).where(eq(royOrders.player, player))),
    savePurchase: ({ transaction, player, item, price, wave, at }) =>
      alone(async () => {
        if ((await db.$count(royPurchases)) >= MAX_PURCHASE_ROWS) await db.delete(royPurchases).where(eq(royPurchases.transaction, oldestPurchase()))

        await db
          .insert(royPurchases)
          .values({ transaction, player, item, price, wave, at, refundedAt: 0 })
          .onConflictDoUpdate({
            target: royPurchases.transaction,
            set: { refundedAt: royPurchases.refundedAt },
          })
      }),
    purchase: (transaction) => alone(async () => (await db.select().from(royPurchases).where(eq(royPurchases.transaction, transaction)))[0] ?? null),
    setPurchaseRefunded: (transaction, at) =>
      changed(() =>
        db
          .update(royPurchases)
          .set({ refundedAt: at ?? 0 })
          .where(eq(royPurchases.transaction, transaction)),
      ).then((rows) => rows > 0),
    maintenance: () =>
      alone(async () => Boolean((await db.select({ enabled: maintenance.enabled }).from(maintenance).where(eq(maintenance.id, 1)))[0]?.enabled)),
    setMaintenance: (enabled) =>
      write(() =>
        db
          .insert(maintenance)
          .values({ id: 1, enabled: Number(enabled) })
          .onConflictDoUpdate({
            target: maintenance.id,
            set: { enabled: Number(enabled) },
          }),
      ),
    meta: (name) => alone(async () => (await db.select({ value: meta.value }).from(meta).where(eq(meta.name, name)))[0]?.value ?? null),
    remember: (name, value) =>
      alone(async () => {
        await db.insert(meta).values({ name, value }).onConflictDoNothing({ target: meta.name })
        return (await db.select({ value: meta.value }).from(meta).where(eq(meta.name, name)))[0]!.value
      }),
    recordKills: (player, kind, killed) =>
      alone(async () => {
        if ((await db.$count(kills, and(eq(kills.player, player), eq(kills.kind, kind)))) === 0 && (await db.$count(kills)) >= MAX_KILL_ROWS) return

        await db
          .insert(kills)
          .values({ player, kind, count: killed })
          .onConflictDoUpdate({
            target: [kills.player, kills.kind],
            set: { count: sql`${kills.count} + ${killed}` },
          })
      }),
    recordRun: (player, wave, victory) =>
      alone(async () => {
        if ((await db.$count(runs, eq(runs.player, player))) === 0 && (await db.$count(runs)) >= MAX_PLAYERS) return

        await db
          .insert(runs)
          .values({ player, runs: 1, victories: Number(victory), wave })
          .onConflictDoUpdate({
            target: runs.player,
            set: { runs: sql`${runs.runs} + 1`, victories: sql`${runs.victories} + ${Number(victory)}`, wave: greatest(runs.wave, wave) },
          })
      }),
    telemetryTotals: () =>
      alone(async () => {
        const [played] = await db.select({ runs: totalOf(PLAYED), victories: totalOf(VICTORIES) }).from(runs)

        const [counted] = await db.select({ players: count() }).from(everyPlayer())

        const [killed] = await db.select({ kills: totalOf(KILLS) }).from(kills)

        return { players: counted!.players, runs: played!.runs, victories: played!.victories, kills: killed!.kills }
      }),
    topKills: (players) =>
      alone(() =>
        db
          .select({ player: kills.player, kills: KILLS })
          .from(kills)
          .where(like(kills.player, 'discord:%'))
          .groupBy(kills.player)
          .orderBy(desc(KILLS))
          .limit(players),
      ),
    topWaves: (players) =>
      alone(() =>
        db
          .select({ player: runs.player, wave: runs.wave })
          .from(runs)
          .where(and(gt(runs.wave, 0), like(runs.player, 'discord:%')))
          .orderBy(desc(runs.wave))
          .limit(players),
      ),
    topVictories: (players) =>
      alone(() =>
        db
          .select({ player: runs.player, victories: runs.victories })
          .from(runs)
          .where(like(runs.player, 'discord:%'))
          .orderBy(desc(runs.victories))
          .limit(players),
      ),
    playerCounters: (player) =>
      alone(async () => {
        const [killed] = await db
          .select({ kills: totalOf(KILLS) })
          .from(kills)
          .where(eq(kills.player, player))

        const played = (await db.select({ runs: runs.runs, victories: runs.victories, bestWave: runs.wave }).from(runs).where(eq(runs.player, player)))[0]

        return {
          kills: killed!.kills,
          runs: played?.runs ?? 0,
          victories: played?.victories ?? 0,
          bestWave: played?.bestWave ?? 0,
        }
      }),
    recordProgress: (chapter, player, wave, completed) =>
      alone(async () => {
        const stored = key(player)
        const known = await db.$count(progress, and(eq(progress.chapter, chapter), eq(progress.player, stored)))

        if (known === 0 && (await db.$count(progress)) >= MAX_PLAYERS) return

        await db
          .insert(progress)
          .values({ chapter, player: stored, wave, completed: Number(completed) })
          .onConflictDoUpdate({
            target: [progress.chapter, progress.player],
            set: { wave: greatest(progress.wave, wave), completed: greatest(progress.completed, Number(completed)) },
          })
      }),
    chapterStats: (chapter) =>
      alone(async () => {
        const stats: ChapterStats = {
          players: 0,
          completed: 0,
          waves: [],
        }

        for (const row of await db
          .select({ wave: progress.wave, players: count(), completed: sql<number>`sum(${progress.completed})`.mapWith(Number) })
          .from(progress)
          .where(eq(progress.chapter, chapter))
          .groupBy(progress.wave)
          .orderBy(progress.wave)) {
          stats.players += row.players
          stats.completed += row.completed
          stats.waves.push([row.wave, row.players])
        }

        return stats
      }),
    close: () => pool.end().then(() => undefined),
  }
}
