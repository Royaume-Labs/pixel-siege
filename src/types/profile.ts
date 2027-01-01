import type { SkinKey } from "@/types/shop"

export interface Standing {
  level: number
  prestige: number
  into: number
  needed: number
  ready: boolean
}

export type BoostId = "xp-30" | "xp-60" | "xp-180"

export interface BoostDefinition {
  id: BoostId
  name: string
  short: string
  minutes: 30 | 60 | 180
  price: number
  multiplier: 2
}

export interface BoostStock {
  id: BoostId
  count: number
}

export interface BoostRunning {
  id: BoostId
  endsAt: number
}

export interface PlayerProfile {
  id: string
  name: string
  avatarUrl?: string
  title: string
  standing: Standing
  /** The ROY the player holds; `null` while the balance cannot be read, and the server then decides each sale. */
  roy: number | null
  royCap: number
  xpToday: { earned: number; softCap: number }
  boosts: { stock: readonly BoostStock[]; running: BoostRunning | null }
  collection: { skins: number; pieces: number; finishes: number }
}

/** What the player holds of the shop, as the server writes it down. */
export interface Owned {
  /** The pieces of the wardrobe, by their id. */
  pieces: readonly string[]
  /** The skins of the weapons: `*:id` for one bought for every weapon, `weapon:id` for one made for a weapon. */
  skins: readonly SkinKey[]
  /** The finishes of shot, by their id. */
  finishes: readonly string[]
  /** The attachments bought, by their id: once for every weapon they are made for. */
  attachments: readonly string[]
}

export interface Notification {
  id: string
  kind: "release" | "gift" | "level-up" | "quest" | "boost"
  title: string
  detail: string
  at: number
  read: boolean
  link?: string
}

export interface RunPlayer {
  name: string
  level: number
  host: boolean
}

export interface RunInProgress {
  id: string
  mode: string
  difficulty: "easy" | "normal" | "hard" | "nightmare"
  wave: number
  waveCount: number
  score: number
  kills: number
  startedAt: number
  players: readonly RunPlayer[]
}
