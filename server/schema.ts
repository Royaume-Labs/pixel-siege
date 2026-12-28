/*
 * What the server keeps in PostgreSQL, as Drizzle declares it: the tables that
 * `postgres-schema.ts` creates at the first start and that `postgres-store.ts`
 * reads and writes.
 */
import { sql } from "drizzle-orm"
import { bigint, check, integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core"

/** A moment in milliseconds: `pg` answers a `bigint` as text, so it comes back as a number. */
const instant = (name: string) => bigint(name, { mode: "number" })

export const games = pgTable("games", { id: text("id").primaryKey(), data: text("data").notNull(), usedAt: instant("used_at").notNull() })

export const rooms = pgTable("rooms", { code: text("code").primaryKey(), data: text("data").notNull(), usedAt: instant("used_at").notNull() })

export const progress = pgTable(
  "progress",
  { chapter: text("chapter").notNull(), player: text("player").notNull(), wave: integer("wave").notNull(), completed: integer("completed").notNull() },
  (table) => [
    primaryKey({
      columns: [table.chapter, table.player],
    }),
  ],
)

export const worn = pgTable("worn", { player: text("player").notNull(), weapon: text("weapon").notNull(), skin: text("skin").notNull() }, (table) => [
  primaryKey({
    columns: [table.player, table.weapon],
  }),
])

export const skins = pgTable(
  "skins",
  {
    player: text("player").notNull(),
    currency: text("currency").notNull(),
    weapon: text("weapon").notNull(),
    skin: text("skin").notNull(),
    price: integer("price").notNull(),
    transaction: text("tx").notNull(),
    owned: integer("owned").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.player, table.currency, table.weapon, table.skin],
    }),
  ],
)

export const wardrobe = pgTable(
  "wardrobe",
  {
    player: text("player").notNull(),
    currency: text("currency").notNull(),
    piece: text("piece").notNull(),
    price: integer("price").notNull(),
    transaction: text("tx").notNull(),
    owned: integer("owned").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.player, table.currency, table.piece],
    }),
  ],
)

/** A skin given to a player: once, and kept, taken or not, said or not. */
export const wardrobeGifts = pgTable(
  "wardrobe_gifts",
  {
    player: text("player").notNull(),
    currency: text("currency").notNull(),
    gift: text("gift").notNull(),
    at: text("at").notNull(),
    /** Set once the skin is taken: a restart never gives it again. */
    takenAt: text("taken_at"),
    /** Set once the gift was said on the home, taken or put off: never said again. */
    seenAt: text("seen_at"),
  },
  (table) => [
    primaryKey({
      columns: [table.player, table.currency, table.gift],
    }),
  ],
)

export const royDays = pgTable("roy_days", { day: text("day").notNull(), player: text("player").notNull(), won: integer("won").notNull() }, (table) => [
  primaryKey({
    columns: [table.day, table.player],
  }),
])

export const royBudget = pgTable("roy_budget", { day: text("day").primaryKey(), budget: integer("budget").notNull() })

export const royRuns = pgTable("roy_runs", {
  player: text("player").primaryKey(),
  tracked: integer("tracked").notNull(),
  reached: integer("reached").notNull(),
  advancedAt: instant("advanced_at").notNull(),
  rewardedAt: instant("rewarded_at").notNull(),
})

export const royOrders = pgTable("roy_orders", { player: text("player").primaryKey(), key: text("key").notNull(), transaction: text("tx").notNull() })

export const royPurchases = pgTable("roy_purchases", {
  transaction: text("tx").primaryKey(),
  player: text("player").notNull(),
  item: text("item").notNull(),
  price: integer("price").notNull(),
  wave: integer("wave").notNull(),
  at: instant("at").notNull(),
  refundedAt: instant("refunded_at").notNull(),
})

// The row of the switch is the only one the table takes, so that a restart keeps the state.
export const maintenance = pgTable("maintenance", { id: integer("id").primaryKey(), enabled: integer("enabled").notNull() }, (table) => [
  check("maintenance_id_check", sql`${table.id} = 1`),
])

/** The kills of a player, by mode of play and kind of zombie. */
export const kills = pgTable(
  "kills",
  { player: text("player").notNull(), mode: text("mode").notNull(), kind: text("kind").notNull(), count: integer("count").notNull() },
  (table) => [
    primaryKey({
      columns: [table.player, table.mode, table.kind],
    }),
  ],
)

/** The runs of a player, by mode of play: how many, how many won, and the best wave reached. */
export const runs = pgTable(
  "runs",
  {
    player: text("player").notNull(),
    mode: text("mode").notNull(),
    runs: integer("runs").notNull(),
    victories: integer("victories").notNull(),
    // A file born before the wave of a run was counted: its runs reached none.
    wave: integer("wave").notNull().default(0),
  },
  (table) => [
    primaryKey({
      columns: [table.player, table.mode],
    }),
  ],
)

export const killDetails = pgTable(
  "kill_details",
  {
    day: text("day").notNull(),
    player: text("player").notNull(),
    kind: text("kind").notNull(),
    weapon: text("weapon").notNull(),
    zone: text("zone").notNull(),
    critical: integer("critical").notNull(),
    count: integer("count").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.day, table.player, table.kind, table.weapon, table.zone, table.critical],
    }),
  ],
)

export const meta = pgTable("meta", { name: text("name").primaryKey(), value: text("value").notNull() })

/** The outfit worn by a player, as the line of eight pieces the game encodes. */
export const wornLook = pgTable("worn_look", { player: text("player").primaryKey(), look: text("look").notNull() })

/** The portrait of a player as their browser drew it, a PNG as a data URL. */
export const portraits = pgTable("portraits", { player: text("player").primaryKey(), portrait: text("portrait").notNull(), at: instant("at").notNull() })
