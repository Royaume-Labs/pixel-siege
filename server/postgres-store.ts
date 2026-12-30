/*
 * The store of `game-store.ts`, in PostgreSQL through Drizzle. Every call runs
 * alone: a cap is read before the row that fills it is written, and two callers
 * must not both find room for one more. The statistics live in
 * `telemetry-store.ts` and the progression in `progression-store.ts`, on the
 * same queue.
 */
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto"
import { and, count, desc, eq, isNull, lt, min, or, sql } from "drizzle-orm"
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import type { ChapterStats } from "@/shared/types/stats"
import { DAY, MAX_GAMES, MAX_PLAYERS, MAX_PURCHASE_ROWS, MAX_ROOMS, MAX_SKIN_ROWS, type GameStore, type GameStoreOptions } from "./game-store.ts"
import { CREATE_TABLES, MIGRATE_TABLES } from "./postgres-schema.ts"
import { progressionStore } from "./progression-store.ts"
import { questStore } from "./quest-store.ts"
import { games, maintenance, meta, portraits, progress, rooms, royBudget, royDays, royOrders, royPurchases, royRuns, skins, wardrobe, wardrobeGifts, worn, wornLook } from "./schema.ts"
import { greatest, type StoreContext } from "./store-tools.ts"
import { telemetryStore } from "./telemetry-store.ts"

/** The database may still be starting when the server comes up. */
const CONNECT_ATTEMPTS = 30
const CONNECT_DELAY_MS = 2000
const CONNECT_TIMEOUT_MS = 5000

export interface PostgresStoreOptions extends GameStoreOptions {
  /** Where the tables live when several stores share a database: a schema of its own. */
  schema?: string
  connectAttempts?: number
  connectDelayMs?: number
}

/** Creates the tables, asking again while the database refuses the connection. */
const createTables = async (db: NodePgDatabase, attempts: number, delayMs: number) => {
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

export const openPostgresStore = async (url: string, options: PostgresStoreOptions = {}): Promise<GameStore> => {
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

  /**
   * The id of a game sealed for the store, to be told back to the player who
   * holds it. The ids are drawn at random, so one fixed initial vector is
   * safe: the same id always seals alike, and the seal opens with the key alone.
   */
  const TOKEN_KEY = createHash("sha256").update(`token:${secret}`).digest()
  const TOKEN_IV = createHash("sha256").update(`iv:${secret}`).digest().subarray(0, 12)

  const seal = (id: string) => {
    const cipher = createCipheriv("aes-256-gcm", TOKEN_KEY, TOKEN_IV)

    return Buffer.concat([
      cipher.update(id),
      cipher.final(),
      cipher.getAuthTag(),
    ]).toString("base64url")
  }

  const unseal = (token: string) => {
    const sealed = Buffer.from(token, "base64url")
    const decipher = createDecipheriv("aes-256-gcm", TOKEN_KEY, TOKEN_IV)

    decipher.setAuthTag(sealed.subarray(sealed.length - 16))
    return Buffer.concat([
      decipher.update(sealed.subarray(0, -16)),
      decipher.final(),
    ]).toString()
  }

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

  /** A game as the browser lists it, from what it saved and the id its player can read it by. */
  const listed = (token: string | null, data: string) => {
    const { difficulty, wave, score } = JSON.parse(data) as {
      difficulty: string
      wave: number
      score: number
    }

    return {
      id: token ? unseal(token) : "",
      difficulty,
      wave,
      score,
    }
  }

  /** A game belongs to `player`, or to nobody when it was saved before the server knew whose it was. */
  const ofPlayer = (player: string | null | undefined) =>
    player === undefined ? undefined : player === null ? isNull(games.player) : or(isNull(games.player), eq(games.player, player))

  /** The purchase kept first, the one a full table forgets. */
  const oldestPurchase = () => db.select({ transaction: royPurchases.transaction }).from(royPurchases).orderBy(royPurchases.at).limit(1)

  const context: StoreContext = { db, now, key, alone, write, changed }

  return {
    ...telemetryStore(context),
    ...progressionStore(context),
    ...questStore(context),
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
    create: (data, player = null) => {
      const at = now()

      return alone(async () => {
        // A run is never silently deleted nor replaced: one save per player.
        if (player && (await db.$count(games, and(eq(games.player, player)))) > 0) return null

        if ((await db.$count(games)) >= MAX_GAMES) await db.delete(games).where(eq(games.usedAt, leastRecentlyUsed(games)))

        // Unguessable: knowing it is what gives access to the game.
        const id = randomBytes(16).toString("hex")

        await db.insert(games).values({ id: key(id), data, usedAt: at, player, token: seal(id) })
        return id
      })
    },
    heldGame: (player) =>
      alone(async () => {
        const row = (
          await db.select({ token: games.token, data: games.data }).from(games).where(eq(games.player, player)).orderBy(desc(games.usedAt)).limit(1)
        )[0]

        // The id on disk is hashed: the browser is told the one it can read.
        return row?.token ? listed(row.token, row.data) : null
      }),
    read: (id, player) => {
      const at = now()
      const stored = key(id)

      return alone(async () => {
        const row = (
          await db
            .select({ data: games.data })
            .from(games)
            .where(and(eq(games.id, stored), ofPlayer(player) ?? sql`true`))
        )[0]

        if (row === undefined) return null

        await db.update(games).set({ usedAt: at }).where(eq(games.id, stored))
        return row.data
      })
    },
    update: (id, data, player) => {
      const at = now()

      return changed(() =>
        db
          .update(games)
          .set({ data, usedAt: at })
          .where(and(eq(games.id, key(id)), ofPlayer(player) ?? sql`true`)),
      ).then((rows) => rows > 0)
    },
    remove: (id, player) => changed(() => db.delete(games).where(and(eq(games.id, key(id)), ofPlayer(player) ?? sql`true`))).then((rows) => rows > 0),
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
