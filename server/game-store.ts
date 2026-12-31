/*
 * What the server keeps between two runs, one interface per domain: the
 * progression of a player, their skins, their wardrobe, their quests, the
 * saved games and the rooms, the ROY accounting, the pending orders, the
 * counters of the game. PostgreSQL serves it (`postgres-store.ts`), every
 * call answers a promise, and `GameStore` is all the domains at once, as the
 * server opens them: each API takes only the domains it reads.
 */
import type { BoostId } from "@/game/data/boosts"
import type { Tunes } from "@/game/data/stations"
import type { ChapterStats } from "@/shared/types/stats"
import type { KillDetail, PlayMode } from "@/shared/types/telemetry"
import type { QuestTier } from "@/shared/types/quests"
import type { AttachmentLoadout } from "@/game/weapons/attachments"

/** Refuse new rooms past this. */
export const MAX_ROOMS = 2_000
/** Past this many games, the least recently used one gives way: a store full of a year of runs never refuses a save. */
export const MAX_GAMES = 20_000
/** Count no new player past this. */
export const MAX_PLAYERS = 200_000
/** A day, for the purges. */
export const DAY = 24 * 60 * 60 * 1000
/** Keep the kill details that long: a quest lasts a day, a week covers a dispute. */
export const KILL_DETAIL_DAYS = 7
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

/** The progression of a player, as it is kept. */
export interface ProgressRow {
  /** Earned since the last prestige. */
  xp: number
  prestiges: number
  /** The UTC day `xpToday` was earned on. */
  xpTodayDay: string
  xpToday: number
  /** Whether the counters of before the progression were turned into XP already. */
  converted: boolean
  /** The class chosen for the next run, 1 to 3. */
  classSlot: number
  /** The least wave never cleared by a report: a wave strictly below it is a replay. */
  reached: number
}

/** A boost of the stock of a player: which one, and how many. */
export interface BoostStock {
  id: BoostId
  count: number
}

export interface FinishRow {
  finish: string
  price: number
  /** The payment sent to the bank, kept to be sent again if unanswered. */
  transaction: string
  owned: boolean
}

/** An attachment bought, as a class may mount it on any weapon it fits. */
export interface AttachmentRow {
  attachment: string
  price: number
  /** The payment the bank took. */
  transaction: string
  owned: boolean
}

/** A weapon as a class holds it. */
export interface ClassWeapon {
  id: string
  /** Index in `RARITIES`. */
  rarity: number
  tunes: Tunes
  /** What is mounted on it, by mount; what the game draws and counts. */
  attachments: AttachmentLoadout
}

export interface ClassRow {
  /** 1 to 3. */
  slot: number
  name: string
  main: ClassWeapon
  side: ClassWeapon
}

/** A quest drawn to a player, as it is kept. A time of 0 never came. */
export interface QuestDrawRow {
  series: number
  quest: string
  tier: QuestTier
  goal: number
  progress: number
  drawnAt: number
  doneAt: number
  /** When the notice of the quest done was sent to the game. */
  saidAt: number
  claimedAt: number
}

/** The kills of the wave under way, by family and by weapon. */
export interface QuestTally {
  total: number
  families: Record<string, number>
  weapons: Record<string, number>
}

/** The XP ledger of a player, and what they own outside the shops of a bank: boosts, classes, finishes, attachments. */
export interface ProfileStore {
  /** The progression of a player, `null` until it is written. */
  progress(player: string): Promise<ProgressRow | null>
  /** Keeps the progression of a player; one row per player. */
  saveProgress(player: string, row: ProgressRow): Promise<void>
  /** The boosts a player holds, by id. */
  boosts(player: string): Promise<BoostStock[]>
  /** Adds `count` boosts to the stock; one at zero is forgotten. */
  addBoost(player: string, boost: BoostId, count: number): Promise<void>
  /** The boost a player started, `null` until one is. */
  boostRunning(player: string): Promise<{
    boost: BoostId
    endsAt: number
  } | null>
  startBoost(player: string, boost: BoostId, endsAt: number): Promise<void>
  endBoost(player: string): Promise<void>
  /** Bought and pending finishes of a player, never purged. */
  finishes(player: string, currency: string): Promise<FinishRow[]>
  /** @returns False when the store is full. */
  saveFinish(player: string, currency: string, row: FinishRow): Promise<boolean>
  /** The finish worn by a player, `null` until one is. */
  wornFinish(player: string): Promise<string | null>
  /** `null` wears none. */
  wearFinish(player: string, finish: string | null): Promise<void>
  /** The attachments a player bought, never purged. */
  attachments(player: string, currency: string): Promise<AttachmentRow[]>
  /** Keeps an attachment as bought; one bought already stays as it is. @returns False when the store is full. */
  ownAttachment(player: string, currency: string, row: AttachmentRow): Promise<boolean>
  /** The classes of a player, by slot; a slot with no class is left out. */
  classes(player: string): Promise<ClassRow[]>
  saveClass(player: string, row: ClassRow): Promise<void>
  /** Counts one more return to a wave. @returns How many that makes. */
  replayWave(player: string, wave: number): Promise<number>
}

/** The skins of a player, and what they wear of them. */
export interface SkinsStore {
  /** Bought and pending skins of a player, never purged. */
  skins(player: string, currency: string): Promise<SkinRow[]>
  /** @returns False when the store is full. */
  saveSkin(player: string, currency: string, row: SkinRow): Promise<boolean>
  /** Forget a payment the bank refused; a bought skin stays. */
  dropSkin(player: string, currency: string, weapon: string, skin: string): Promise<void>
  wornSkins(player: string): Promise<Record<string, string>>
  /** `null` goes back to the common skin. */
  wearSkin(player: string, weapon: string, skin: string | null): Promise<void>
}

/** The wardrobe pieces of a player, the skins given to them, and the look they wear. */
export interface WardrobeStore {
  /** Bought and pending wardrobe pieces of a player, never purged. */
  wardrobe(player: string, currency: string): Promise<WardrobeRow[]>
  /** @returns False when the store is full. */
  saveWardrobePiece(player: string, currency: string, row: WardrobeRow): Promise<boolean>
  /** Forget a payment the bank refused; a bought piece stays. */
  dropWardrobePiece(player: string, currency: string, piece: string): Promise<void>
  /** The outfit worn by a player, as the line of `encodeLook`; `null` until it is written. */
  wornLook(player: string): Promise<string | null>
  /** Keeps the line of the eight pieces worn: what the profile of the player shows. */
  wearLook(player: string, look: string): Promise<void>
  /** Skins given to a player and not taken yet, each as `collection:number`. */
  wardrobeGifts(player: string, currency: string): Promise<string[]>
  /** Among those, the ones not said on the home yet. */
  wardrobeGiftsUnsaid(player: string, currency: string): Promise<string[]>
  /** A gift is written down, `taken` when the player holds what it gives already; one already there stays as it is. */
  saveWardrobeGift(player: string, currency: string, gift: string, taken?: boolean): Promise<void>
  /** The gift taken: kept as taken from then on, so that a restart never offers it again. */
  takeWardrobeGift(player: string, currency: string, gift: string): Promise<void>
  /** The gift was said on the home: it is not said again, taken or not. */
  sayWardrobeGift(player: string, currency: string, gift: string): Promise<void>
}

/** The portrait of a player, as their browser drew it. */
export interface PortraitStore {
  /** `null` until they send one. */
  portrait(player: string): Promise<{
    portrait: string
    at: number
  } | null>
  /** Keeps the portrait of a player; one row per player. */
  savePortrait(player: string, portrait: string): Promise<void>
}

/** The quests drawn to a player, and the kills of the wave under way that they count on. */
export interface QuestStore {
  /** Every quest drawn to a player, the oldest first. */
  questDraws(player: string): Promise<QuestDrawRow[]>
  /** Draws the quests of a series; one row per quest, nothing done yet. */
  addQuestDraws(player: string, rows: Omit<QuestDrawRow, "progress" | "doneAt" | "saidAt" | "claimedAt">[]): Promise<void>
  /** Keeps a drawn quest as it stands. */
  saveQuestDraw(player: string, row: QuestDrawRow): Promise<void>
  /** Delete the quests drawn before `before`. @returns How many went. */
  forgetQuestDraws(before: number): Promise<number>
  /** The kills of the wave under way, `null` until one is reported. */
  questTally(player: string): Promise<QuestTally | null>
  saveQuestTally(player: string, tally: QuestTally): Promise<void>
  /** The kinds of zombies a player ever killed, with how many, every mode together. */
  killedKinds(player: string): Promise<Record<string, number>>
}

/** The saved games, and the online rooms they are played in. */
export interface GamesStore {
  /**
   * Keeps a new game. A player holds one save at a time: @returns `null` when
   * `player` holds one already. When the store is full, the least recently
   * used game gives way.
   */
  create(data: string, player?: string | null): Promise<string | null>
  /** The save a player holds, the latest used, as the browser lists it, its id readable by the browser; `null` when they hold none. */
  heldGame(player: string): Promise<{
    id: string
    difficulty: string
    wave: number
    score: number
  } | null>
  /**
   * Reading a game counts as using it. @returns `null` for a game that is not
   * there, and for one held by another player: `player` left out reads any.
   */
  read(id: string, player?: string | null): Promise<string | null>
  /** @returns False for a game that is not there or held by another player. */
  update(id: string, data: string, player?: string | null): Promise<boolean>
  /** @returns False for a game that is not there or held by another player. */
  remove(id: string, player?: string | null): Promise<boolean>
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
}

/** The ROY accounting: the caps of the day, the runs counted against farming, the purchases kept for refunds. */
export interface RoyStore {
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
  /** Keep a purchase paid; the oldest gives way when the store is full. */
  savePurchase(purchase: Omit<PurchaseRow, "refundedAt">): Promise<void>
  purchase(transaction: string): Promise<PurchaseRow | null>
  /** Mark the purchase paid back at `at`, or not paid back with `null`. @returns False when it is not there. */
  setPurchaseRefunded(transaction: string, at: number | null): Promise<boolean>
}

/** The pending orders of the purchases whose payment's answer is missing. */
export interface OrdersStore {
  pendingOrder(player: string): Promise<{
    key: string
    transaction: string
  } | null>
  rememberOrder(player: string, key: string, transaction: string): Promise<void>
  forgetOrder(player: string): Promise<void>
}

/** The counters of the game: what the players did, alone and in squads, and how far the chapters went. */
export interface CountersStore {
  /** Zombies killed by a player in a mode of play, one row per kind. */
  recordKills(player: string, mode: PlayMode, kind: string, count: number): Promise<void>
  /** A finished run, won or lost, and the wave it reached. */
  recordRun(player: string, mode: PlayMode, wave: number, victory: boolean): Promise<void>
  /** The wave a run stands on, said as it goes: the best ever is kept before the run ends. */
  reachWave(player: string, mode: PlayMode, wave: number): Promise<void>
  /** Kills of a UTC day, told apart by the weapon, the quarter and the critical blow: what the quests count on. */
  recordKillDetails(day: string, player: string, details: readonly KillDetail[]): Promise<void>
  killDetails(day: string, player: string): Promise<KillDetail[]>
  /** Delete the kill details of the days older than `days`. */
  purgeKillDetails(days: number): Promise<number>
  /** The public counters of the whole game, every mode together. */
  telemetryTotals(): Promise<{
    players: number
    runs: number
    victories: number
    kills: number
  }>
  /** The Discord players with the most zombies killed in a mode: an anonymous one is nobody to name. */
  topKills(
    players: number,
    mode: PlayMode,
  ): Promise<
    {
      player: string
      kills: number
    }[]
  >
  /** The Discord players who went furthest in the waves of a mode. */
  topWaves(
    players: number,
    mode: PlayMode,
  ): Promise<
    {
      player: string
      wave: number
    }[]
  >
  /** The Discord players with the most victories in a mode. */
  topVictories(
    players: number,
    mode: PlayMode,
  ): Promise<
    {
      player: string
      victories: number
    }[]
  >
  /** The public counters of one player in a mode. */
  playerCounters(
    player: string,
    mode: PlayMode,
  ): Promise<{
    kills: number
    runs: number
    victories: number
    bestWave: number
  }>
  /** Where a player stands in a mode among the Discord players: 1 is the first, 0 is nowhere yet. */
  playerRanks(
    player: string,
    mode: PlayMode,
  ): Promise<{
    kills: number
    wave: number
    victories: number
  }>
  /** Keep the best a player ever did in a chapter; never purged. */
  recordProgress(chapter: string, player: string, wave: number, completed: boolean): Promise<void>
  chapterStats(chapter: string): Promise<ChapterStats>
}

/** What the server keeps of itself between two runs: its switches and its named values. */
export interface MetaStore {
  /** Whether the game is closed by an administrator. */
  maintenance(): Promise<boolean>
  setMaintenance(enabled: boolean): Promise<void>
  /** A value kept under a name between two runs, `null` until it is written. */
  meta(name: string): Promise<string | null>
  /** Keeps `value` under `name` unless one is there already. @returns What is kept, whoever came first. */
  remember(name: string, value: string): Promise<string>
}

/** Every domain at once, as the server opens the store. */
export interface GameStore
  extends ProfileStore, SkinsStore, WardrobeStore, PortraitStore, QuestStore, GamesStore, RoyStore, OrdersStore, CountersStore, MetaStore {
  close(): Promise<void>
}

export interface GameStoreOptions {
  now?: () => number
  /** Keys the hash that stands for each id on disk. */
  secret?: string
}
