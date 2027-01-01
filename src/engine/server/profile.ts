/*
 * The shapes of the profile of a player, as the server answers them: their
 * standing, what it opens, their classes, their boosts, and what the routes
 * that change them answer. Nothing here is computed: the server alone says.
 */
import type { BoostId } from "@/game/data/boosts"
import type { Standing, Unlocks } from "@/game/data/progression"
import type { Tunes } from "@/game/data/stations"
import type { AttachmentLoadout, AttachmentMount } from "@/game/weapons/attachments"
import type { ShopRefusal } from "@/engine/server/refusals"

/** A weapon in a class: its rarity, the levels of workbench it holds and what is mounted on it. */
export interface ClassWeapon {
  id: string
  rarity: number
  tunes: Tunes
  /** What is mounted on it, by mount; nothing when absent. */
  attachments?: AttachmentLoadout
}

export interface ProfileClass {
  slot: number
  name: string
  main: ClassWeapon
  side: ClassWeapon
}

export interface Profile {
  standing: Standing
  xpToday: {
    day: string
    earned: number
    softCap: number
  }
  roy: {
    cap: number
    share: number
    earnedToday: number
  }
  unlocks: Unlocks
  /** The three slots; an empty one is `null`. */
  classes: (ProfileClass | null)[]
  classSlot: number
  boosts: {
    stock: {
      id: BoostId
      count: number
    }[]
    running: {
      id: BoostId
      endsAt: number
    } | null
  }
  finishes: {
    owned: string[]
    worn: string | null
  }
  /** The attachments bought with ROY; those a level opens are read off the catalogue. Absent from a profile of before them. */
  attachments?: { owned: string[] }
}

/** What the XP of a cleared wave gave, as the server counted it. */
export interface XpGain {
  gained: number
  standing: Standing
  /** The levels passed by this report, in order. */
  levelUps: number[]
  /** The server counted the run the king's fall ended: the game does not count it again. */
  counted?: true
}

/** The change of a class asked of `POST /api/profile/classes`: which slot, and the weapons and the name it takes. */
export interface ClassChange {
  slot: number
  main?: {
    id: string
    rarity: number
  }
  side?: {
    id: string
    rarity: number
  }
  name?: string
}

/** A weapon to put in the class at the end of a run. */
export interface ClassOffer {
  /** French name of the weapon. */
  weapon: string
  /** Name of the class it would enter. */
  className: string
}

/** What the casier is told of the classes of a player, and the ways to change them. */
export interface ClassBlockProps {
  /** Level of the player, which opens the slots. */
  level: number
  /** The last level is reached: the player may go prestigious. */
  ready?: boolean
  /** The three slots; an empty one is `null`. */
  classes: (ProfileClass | null)[]
  classSlot: number
  /** The weapons the level opens. */
  unlocked: readonly string[]
  onChooseSlot: (slot: number) => void
  onChangeWeapons: (change: ClassChange) => void
  onPrestige: () => void
  /** Why the last change was refused, as the player reads it. */
  error?: string
}

/** The kit of a saved game, as a class is adopted from it. */
export interface AdoptedClass {
  main: {
    id: string
    rarity: number
  }
  side: {
    id: string
    rarity: number
  }
  tunes: Record<string, Tunes>
}

/** A route that changes the profile answers the profile, or why it did not. */
export type ProfileAnswer = Profile | "locked" | "empty" | null

/** What starting a boost answered. */
export type BoostStart = "started" | "running" | "empty" | "failed"

/** What is asked of `POST /api/shop/tunes`: a class, which of its weapons, and the characteristic. */
export interface TuneOrder {
  slot: number
  weapon: "main" | "side"
  stat: string
}

/** What the server answered of a tune: paid, or why not. */
export type TunePurchase = "paid" | ShopRefusal | "maxed" | "locked"

/** What is asked of `POST /api/profile/attachments`: a class, which of its weapons, the mount, and the attachment or none. */
export interface AttachmentOrder {
  slot: number
  weapon: "main" | "side"
  mount: AttachmentMount
  attachment: string | null
}

/** What the server answered of an attachment bought: paid, or why not; `owned` when it is already the player's. */
export type AttachmentPurchase = "paid" | ShopRefusal | "owned"
