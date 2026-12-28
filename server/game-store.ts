/*
 * What the server keeps between two runs: saved games, rooms, skins, ROY,
 * statistics. PostgreSQL serves it (`postgres-store.ts`), and every call
 * answers a promise.
 */
import type { ChapterStats } from "@/shared/types/stats"
import type { KillDetail, PlayMode } from "@/shared/types/telemetry"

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
  /** The outfit worn by a player, as the line of `encodeLook`; `null` until it is written. */
  wornLook(player: string): Promise<string | null>
  /** Keeps the line of the eight pieces worn: what the profile of the player shows. */
  wearLook(player: string, look: string): Promise<void>
  /** The portrait of a player as their browser drew it, `null` until they send one. */
  portrait(player: string): Promise<{
    portrait: string
    at: number
  } | null>
  /** Keeps the portrait of a player; one row per player. */
  savePortrait(player: string, portrait: string): Promise<void>
  /** Bought and pending wardrobe pieces of a player, never purged. */
  wardrobe(player: string, currency: string): Promise<WardrobeRow[]>
  /** @returns False when the store is full. */
  saveWardrobePiece(player: string, currency: string, row: WardrobeRow): Promise<boolean>
  /** Forget a payment the bank refused; a bought piece stays. */
  dropWardrobePiece(player: string, currency: string, piece: string): Promise<void>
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
  savePurchase(purchase: Omit<PurchaseRow, "refundedAt">): Promise<void>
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
  close(): Promise<void>
}

export interface GameStoreOptions {
  now?: () => number
  /** Keys the hash that stands for each id on disk. */
  secret?: string
}
