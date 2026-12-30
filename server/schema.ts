/*
 * What the server keeps in PostgreSQL, as Drizzle declares it: the tables that
 * `postgres-schema.ts` creates at the first start and that `postgres-store.ts`
 * reads and writes.
 */
import { sql } from "drizzle-orm"
import { bigint, check, integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core"

/** A moment in milliseconds: `pg` answers a `bigint` as text, so it comes back as a number. */
const instant = (name: string) => bigint(name, { mode: "number" })

/** A saved game. `player` is null for a game saved before the server knew whose it was: whoever holds the id plays it. */
export const games = pgTable("games", {
  id: text("id").primaryKey(),
  data: text("data").notNull(),
  usedAt: instant("used_at").notNull(),
  player: text("player"),
  /** The id as the browser holds it, sealed with the key of the installation: to tell a player which save they hold. */ token: text("token"),
})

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

/** The progression of a player: the XP since their last prestige, what the UTC day gave, and the class chosen for the next run. */
export const playersProgress = pgTable("players_progress", {
  player: text("player").primaryKey(),
  xp: integer("xp").notNull(),
  prestiges: integer("prestiges").notNull(),
  xpTodayDay: text("xp_today_day").notNull(),
  xpToday: integer("xp_today").notNull(),
  converted: integer("converted").notNull(),
  classSlot: integer("class_slot").notNull().default(1),
  /** The least wave not cleared yet: a wave below it was cleared before, and is a replay. */
  reached: integer("reached").notNull().default(0),
})

/** The XP boosts a player holds, to start when they want. */
export const playerBoosts = pgTable(
  "player_boosts",
  { player: text("player").notNull(), boost: text("boost").notNull(), count: integer("count").notNull() },
  (table) => [
    primaryKey({
      columns: [table.player, table.boost],
    }),
  ],
)

/** The boost a player started, one at a time. */
export const playerBoostRunning = pgTable("player_boost_running", {
  player: text("player").primaryKey(),
  boost: text("boost").notNull(),
  endsAt: instant("ends_at").notNull(),
})

/** A finish of shot bought or won: `owned` once it is the player's. */
export const finishes = pgTable(
  "finishes",
  {
    player: text("player").notNull(),
    currency: text("currency").notNull(),
    finish: text("finish").notNull(),
    price: integer("price").notNull(),
    transaction: text("tx").notNull(),
    owned: integer("owned").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.player, table.currency, table.finish],
    }),
  ],
)

export const wornFinishes = pgTable("worn_finishes", { player: text("player").primaryKey(), finish: text("finish").notNull() })

/** An attachment bought for ROY: `owned` once it is the player's, for every weapon it fits. */
export const attachments = pgTable(
  "attachments",
  {
    player: text("player").notNull(),
    currency: text("currency").notNull(),
    attachment: text("attachment").notNull(),
    price: integer("price").notNull(),
    transaction: text("tx").notNull(),
    owned: integer("owned").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.player, table.currency, table.attachment],
    }),
  ],
)

/** A class of a player: the weapons its two slots hold, with their rarity, their levels of workbench and their attachments. */
export const playerClasses = pgTable(
  "player_classes",
  {
    player: text("player").notNull(),
    slot: integer("slot").notNull(),
    name: text("name").notNull(),
    main: text("main").notNull(),
    mainRarity: integer("main_rarity").notNull(),
    /** `{ stat: level }`, as `Tunes` of `stations.ts`. */
    mainTunes: text("main_tunes").notNull(),
    /** `{ mount: id }`, as `AttachmentLoadout` of `weapons/attachments.ts`. */
    mainAttachments: text("main_attachments").notNull(),
    side: text("side").notNull(),
    sideRarity: integer("side_rarity").notNull(),
    sideTunes: text("side_tunes").notNull(),
    sideAttachments: text("side_attachments").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.player, table.slot],
    }),
  ],
)

/** How many times a player came back to a wave: its XP shrinks with it. */
export const waveReplays = pgTable(
  "wave_replays",
  { player: text("player").notNull(), wave: integer("wave").notNull(), replays: integer("replays").notNull() },
  (table) => [
    primaryKey({
      columns: [table.player, table.wave],
    }),
  ],
)

/** A quest drawn to a player: what it asks, how far it went, when it was done, said and claimed; 0 while never. */
export const questDraws = pgTable(
  "quest_draws",
  {
    player: text("player").notNull(),
    series: integer("series").notNull(),
    quest: text("quest").notNull(),
    tier: text("tier").notNull(),
    goal: integer("goal").notNull(),
    progress: integer("progress").notNull(),
    drawnAt: instant("drawn_at").notNull(),
    doneAt: instant("done_at").notNull(),
    saidAt: instant("said_at").notNull(),
    claimedAt: instant("claimed_at").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.player, table.series, table.quest],
    }),
  ],
)

/** The kills of the wave under way, by family and by weapon, as the reports carry them: what the quests of waves count their share on. */
export const questTally = pgTable("quest_tally", { player: text("player").primaryKey(), tally: text("tally").notNull() })

/** The shop order of a player whose answer is missing, kept to be paid once. */
export const shopOrders = pgTable("shop_orders", { player: text("player").primaryKey(), key: text("key").notNull(), transaction: text("tx").notNull() })
