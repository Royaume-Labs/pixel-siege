/*
 * The store of `game-store.ts`, in PostgreSQL through Drizzle. Every call runs
 * alone: a cap is read before the row that fills it is written, and two callers
 * must not both find room for one more.
 */
import { createHmac, randomBytes } from "node:crypto"
import { and, count, desc, eq, gt, isNull, like, lt, min, sql, type SQL } from "drizzle-orm"
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres"
import { type AnyPgColumn, union } from "drizzle-orm/pg-core"
import { Pool } from "pg"
import type { ChapterStats } from "@/shared/types/stats"
import type { KillDetail, ZoneKind } from "@/shared/types/telemetry"
import { DAY, MAX_GAMES, MAX_KILL_ROWS, MAX_PLAYERS, MAX_PURCHASE_ROWS, MAX_ROOMS, MAX_SKIN_ROWS, type GameStore, type GameStoreOptions } from "./game-store.ts"
import { CREATE_TABLES, MIGRATE_TABLES } from "./postgres-schema.ts"
import { games, killDetails, kills, maintenance, meta, portraits, progress, rooms, royBudget, royDays, royOrders, royPurchases, royRuns, runs, skins, wardrobe, wardrobeGifts, worn, wornLook } from "./schema.ts"

/** The database may still be starting when the server comes up. */
const CONNECT_ATTEMPTS = 30
const CONNECT_DELAY_MS = 2000
const CONNECT_TIMEOUT_MS = 5000

/** The greater of what is kept and of what comes: PostgreSQL has no two-argument `max`, so its `greatest` is written by hand. */
const greatest = (kept: AnyPgColumn, incoming: number) => sql<number>`greatest(${kept}, ${incoming})`

// Sums over a whole table, named once: `pg` answers a sum as text, so each one is read as a number.
const KILLS = sql<number>`sum(${kills.count})`.mapWith(Number)
const PLAYED = sql<number>`sum(${runs.runs})`.mapWith(Number)
const VICTORIES = sql<number>`sum(${runs.victories})`.mapWith(Number)

/** A sum over no row is `0`, not `null`. */
const totalOf = (summed: SQL<number>) => sql<number>`coalesce(${summed}, 0)`.mapWith(Number)

export interface PostgresStoreOptions extends GameStoreOptions {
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
      await db.execute(sql.raw(CREATE_TABLES))
      return await db.execute(sql.raw(MIGRATE_TABLES))
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)

      if (attempt >= attempts) throw new Error(`PostgreSQL answered nothing after ${attempts} attempts: ${reason}`)

      console.warn(`PostgreSQL is not ready yet (${reason}), attempt ${attempt} of ${attempts}`)
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }
}

export async function openPostgresStore(url: string, options: PostgresStoreOptions = {}): Promise<GameStore> {
  const { now = Date.now, secret = "", schema, connectAttempts = CONNECT_ATTEMPTS, connectDelayMs = CONNECT_DELAY_MS } = options
  const pool = new Pool({ connectionString: url, max: 1, connectionTimeoutMillis: CONNECT_TIMEOUT_MS, ...(schema && { options: `-c search_path=${schema}` }) })
  const db = drizzle({ client: pool })

  // A connection the database drops emits its error on the pool: unheard, it would crash the server.
  pool.on("error", (error: Error) => console.error("PostgreSQL connection lost", error))

  try {
    await createTables(db, connectAttempts, connectDelayMs)
  } catch (error) {
    await pool.end().catch(() => undefined)
    throw error
  }

  // The file alone does not give the ids that open the games.
  const key = (id: string) => createHmac("sha256", secret).update(id).digest("hex")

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
  const everyPlayer = () => union(db.select({ player: kills.player }).from(kills), db.select({ player: runs.player }).from(runs)).as("players")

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
    wornLook: (player) => alone(async () => (await db.select({ look: wornLook.look }).from(wornLook).where(eq(wornLook.player, player)))[0]?.look ?? null),
    wearLook: (player, look) =>
      write(() =>
        db.insert(wornLook).values({ player, look }).onConflictDoUpdate({
          target: wornLook.player,
          set: { look },
        }),
      ),
    portrait: (player) =>
      alone(async () => {
        const row = (await db.select({ portrait: portraits.portrait, at: portraits.at }).from(portraits).where(eq(portraits.player, player)))[0]

        return row === undefined ? null : { portrait: row.portrait, at: row.at }
      }),
    savePortrait: (player, portrait) => {
      const at = now()

      return write(() =>
        db.insert(portraits).values({ player, portrait, at }).onConflictDoUpdate({
          target: portraits.player,
          set: { portrait, at },
        }),
      )
    },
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
    // A gift is kept once given, taken or not, said or not: only what is still to do is listed.
    wardrobeGifts: (player, currency) =>
      alone(async () =>
        (
          await db
            .select({ gift: wardrobeGifts.gift })
            .from(wardrobeGifts)
            .where(and(eq(wardrobeGifts.player, player), eq(wardrobeGifts.currency, currency), isNull(wardrobeGifts.takenAt)))
        ).map(({ gift }) => gift),
      ),
    wardrobeGiftsUnsaid: (player, currency) =>
      alone(async () =>
        (
          await db
            .select({ gift: wardrobeGifts.gift })
            .from(wardrobeGifts)
            .where(and(eq(wardrobeGifts.player, player), eq(wardrobeGifts.currency, currency), isNull(wardrobeGifts.takenAt), isNull(wardrobeGifts.seenAt)))
        ).map(({ gift }) => gift),
      ),
    saveWardrobeGift: (player, currency, gift, taken = false) => {
      const at = new Date(now()).toISOString()

      return write(() =>
        db
          .insert(wardrobeGifts)
          .values({ player, currency, gift, at, takenAt: taken ? at : null, seenAt: taken ? at : null })
          .onConflictDoNothing(),
      )
    },
    takeWardrobeGift: (player, currency, gift) => {
      const at = new Date(now()).toISOString()

      return write(() =>
        db
          .update(wardrobeGifts)
          .set({ takenAt: at, seenAt: at })
          .where(and(eq(wardrobeGifts.player, player), eq(wardrobeGifts.currency, currency), eq(wardrobeGifts.gift, gift))),
      )
    },
    sayWardrobeGift: (player, currency, gift) =>
      write(() =>
        db
          .update(wardrobeGifts)
          .set({ seenAt: new Date(now()).toISOString() })
          .where(and(eq(wardrobeGifts.player, player), eq(wardrobeGifts.currency, currency), eq(wardrobeGifts.gift, gift), isNull(wardrobeGifts.seenAt))),
      ),
    // The clock is read when the call comes, not when its turn comes: calls
    // made in order are used in order, whoever is late to answer.
    create: (data) => {
      const at = now()

      return alone(async () => {
        if ((await db.$count(games)) >= MAX_GAMES) await db.delete(games).where(eq(games.usedAt, leastRecentlyUsed(games)))

        // Unguessable: knowing it is what gives access to the game.
        const id = randomBytes(16).toString("hex")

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
    recordKills: (player, mode, kind, killed) =>
      alone(async () => {
        if (
          (await db.$count(kills, and(eq(kills.player, player), eq(kills.mode, mode), eq(kills.kind, kind)))) === 0 &&
          (await db.$count(kills)) >= MAX_KILL_ROWS
        ) return

        await db
          .insert(kills)
          .values({ player, mode, kind, count: killed })
          .onConflictDoUpdate({
            target: [kills.player, kills.mode, kills.kind],
            set: { count: sql`${kills.count} + ${killed}` },
          })
      }),
    recordRun: (player, mode, wave, victory) =>
      alone(async () => {
        if ((await db.$count(runs, and(eq(runs.player, player), eq(runs.mode, mode)))) === 0 && (await db.$count(runs)) >= MAX_PLAYERS) return

        await db
          .insert(runs)
          .values({ player, mode, runs: 1, victories: Number(victory), wave })
          .onConflictDoUpdate({
            target: [runs.player, runs.mode],
            set: { runs: sql`${runs.runs} + 1`, victories: sql`${runs.victories} + ${Number(victory)}`, wave: greatest(runs.wave, wave) },
          })
      }),
    // The run goes on: only the best wave moves, never the count of runs.
    reachWave: (player, mode, wave) =>
      write(() =>
        db
          .insert(runs)
          .values({ player, mode, runs: 0, victories: 0, wave })
          .onConflictDoUpdate({
            target: [runs.player, runs.mode],
            set: { wave: greatest(runs.wave, wave) },
          }),
      ),
    recordKillDetails: (day, player, details) =>
      write(async () => {
        for (const { kind, weapon, zone, critical, count } of details) {
          await db
            .insert(killDetails)
            .values({ day, player, kind, weapon, zone, critical: Number(critical), count })
            .onConflictDoUpdate({
              target: [killDetails.day, killDetails.player, killDetails.kind, killDetails.weapon, killDetails.zone, killDetails.critical],
              set: { count: sql`${killDetails.count} + ${count}` },
            })
        }
      }),
    killDetails: (day, player) =>
      alone(async () =>
        (
          await db
            .select({ kind: killDetails.kind, weapon: killDetails.weapon, zone: killDetails.zone, critical: killDetails.critical, count: killDetails.count })
            .from(killDetails)
            .where(and(eq(killDetails.day, day), eq(killDetails.player, player)))
        ).map(({ critical, ...row }): KillDetail => ({ ...row, zone: row.zone as ZoneKind, critical: Boolean(critical) })),
      ),
    purgeKillDetails: (days) => {
      const before = new Date(now() - days * DAY).toISOString().slice(0, 10)

      return changed(() => db.delete(killDetails).where(lt(killDetails.day, before)))
    },
    telemetryTotals: () =>
      alone(async () => {
        const [played] = await db.select({ runs: totalOf(PLAYED), victories: totalOf(VICTORIES) }).from(runs)

        const [counted] = await db.select({ players: count() }).from(everyPlayer())

        const [killed] = await db.select({ kills: totalOf(KILLS) }).from(kills)

        return { players: counted!.players, runs: played!.runs, victories: played!.victories, kills: killed!.kills }
      }),
    topKills: (players, mode) =>
      alone(() =>
        db
          .select({ player: kills.player, kills: KILLS })
          .from(kills)
          .where(and(like(kills.player, "discord:%"), eq(kills.mode, mode)))
          .groupBy(kills.player)
          .orderBy(desc(KILLS))
          .limit(players),
      ),
    topWaves: (players, mode) =>
      alone(() =>
        db
          .select({ player: runs.player, wave: runs.wave })
          .from(runs)
          .where(and(gt(runs.wave, 0), like(runs.player, "discord:%"), eq(runs.mode, mode)))
          .orderBy(desc(runs.wave))
          .limit(players),
      ),
    topVictories: (players, mode) =>
      alone(() =>
        db
          .select({ player: runs.player, victories: runs.victories })
          .from(runs)
          .where(and(like(runs.player, "discord:%"), eq(runs.mode, mode)))
          .orderBy(desc(runs.victories))
          .limit(players),
      ),
    playerCounters: (player, mode) =>
      alone(async () => {
        const [killed] = await db
          .select({ kills: totalOf(KILLS) })
          .from(kills)
          .where(and(eq(kills.player, player), eq(kills.mode, mode)))

        const played = (
          await db
            .select({ runs: runs.runs, victories: runs.victories, bestWave: runs.wave })
            .from(runs)
            .where(and(eq(runs.player, player), eq(runs.mode, mode)))
        )[0]

        return {
          kills: killed!.kills,
          runs: played?.runs ?? 0,
          victories: played?.victories ?? 0,
          bestWave: played?.bestWave ?? 0,
        }
      }),
    playerRanks: (player, mode) =>
      alone(async () => {
        const [killed] = await db
          .select({ kills: totalOf(KILLS) })
          .from(kills)
          .where(and(eq(kills.player, player), eq(kills.mode, mode)))

        const played = (
          await db
            .select({ runs: runs.runs, victories: runs.victories, bestWave: runs.wave })
            .from(runs)
            .where(and(eq(runs.player, player), eq(runs.mode, mode)))
        )[0]
        /** 1 plus however many Discord players did better than `better` says, in the mode. */
        const rank = (better: SQL) => db.execute(sql`select count(*) + 1 as rank from (${better}) as ahead`).then(({ rows }) => Number(rows[0]!.rank))
        const inMode = sql`mode = ${mode}`

        return {
          kills:
            killed!.kills > 0
              ? await rank(sql`select player from kills where player like 'discord:%' and ${inMode} group by player having sum(count) > ${killed!.kills}`)
              : 0,
          wave:
            played && played.bestWave > 0
              ? await rank(sql`select player from runs where player like 'discord:%' and ${inMode} and wave > ${played.bestWave}`)
              : 0,
          victories: played ? await rank(sql`select player from runs where player like 'discord:%' and ${inMode} and victories > ${played.victories}`) : 0,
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
