import { createContext, useContext } from "react"
import type { AttachmentLoadout } from "@/types/loadout"
import type { SkinRarity } from "@/types/shop"

/** How a model turns: by the pointer only; always, as on a turntable; or while looked at, coming back after. */
export type Turntable = "still" | "always" | "hover"

/** What a preview of the game lets the interface do with it: the contract of its Three.js showcases. */
export interface PreviewHandle {
  dispose: () => void
  update?: (subject: unknown) => void | Promise<void>
  focus?: (slot: string | null) => void
  turntable?: (mode: Turntable) => void
  hover?: (over: boolean) => void
  /** Lowers the model in its frame by a share of the height framed: the top of the stage stays free for a title. */
  lower?: (share: number) => void
}

export interface CharacterPreview extends PreviewHandle {
  show: (look: unknown) => Promise<void>
  turn?: (angle: number) => void
}

/** What a weapon preview is asked: the model of the arm, the skin laid over it when one is worn, the attachments mounted on it, the room left around it. */
export interface WeaponSubject {
  model: string
  skin?: { id: string; glow?: boolean; anim?: readonly number[] }
  attachments?: AttachmentLoadout
  margin?: number
}

export interface WeaponPreview extends PreviewHandle {
  show: (subject: WeaponSubject) => Promise<void>
  turn?: (angle: number) => void
}

/** What a model preview is asked: the file of the model, the room left around it. */
export interface ModelSubject {
  path: string
  margin?: number
}

export interface ModelPreview extends PreviewHandle {
  show: (path: string, margin?: number) => Promise<void>
  turn?: (angle: number) => void
}

export type PreviewKind = "character" | "weapon" | "model"
export type PreviewOf<K extends PreviewKind> = K extends "character" ? CharacterPreview : K extends "weapon" ? WeaponPreview : ModelPreview

export interface PreviewRenderer {
  mount: (kind: PreviewKind, canvas: HTMLCanvasElement, subject: unknown, signal: AbortSignal) => PreviewHandle | Promise<PreviewHandle>
}

/** A card of the ring of an opening: what the crate can give, as it is said and drawn. */
export interface CrateCard {
  key: string
  name: string
  kind: string
  rarity: SkinRarity
  picture?: string
  /** A piece of the wardrobe: the pictures of its layers over the bare soldier. */
  layers?: readonly string[]
  /** A drop of the server: its card turns red once the ring stopped on it. */
  won?: boolean
}

/** Where a card goes when it leaves the ring of an opening: the place it takes in the list, as the camera of the room frames it (screen axes from -1 to 1). */
export interface CardPlace {
  x: number
  y: number
  height: number
}

/** The room of an opening of a crate: the crate falls and waits, opens on a beam of light, the lights flash when a bonus item is coming, and a ring of cards turns around the crate. */
export interface CrateRoom {
  /** The crate has landed and stands still. */
  settled: () => Promise<void>
  /** The opening: the crate shakes, then its lid turns and the light leaves the seam. Resolves when the lid is up, as the cards come into the room. */
  open: () => Promise<void>
  /** The lights of the room strike: the sign that a bonus item is coming. Resolves when the flash is over. */
  bonus: () => Promise<void>
  /** What the ring shows from now on, by place on the strip: `null` an empty place. */
  cards: (strip: readonly (CrateCard | null)[]) => void
  /** Turns the ring to the place `to`, in cards from the start of the strip. Resolves once it stands there. */
  spin: (to: number) => Promise<void>
  /** The card in front leaves the ring for its place in the list of the interface. Resolves once it got there. */
  take: (place: CardPlace) => Promise<void>
  dispose: () => void
}

export interface EnginePort {
  previews?: PreviewRenderer
  /** Draws the room of an opening on the canvas given; absent where the game draws nothing. */
  crateRoom?: (canvas: HTMLCanvasElement, crate: string, signal: AbortSignal) => Promise<CrateRoom>
  playSound?: (id: "ui-hover" | "ui-click" | "ui-change" | "ui-back" | string) => void
  /** The game starts a run in a mode of the catalogue, at a difficulty; absent where the game draws nothing. */
  startRun?: (difficulty: string, mode: string) => void
  resumeRun?: (id: string) => void
  /** Leaves the run under way, or waiting at its pause: back to the menu, its save forgotten. */
  abandonRun?: () => void
  /** The game asks the interface for its pause: it pauses itself when the pointer is lost or on Escape, unless the second chance stands; `open` is called then. What is given back ends the listening. */
  onPauseRequested?: (open: () => void) => () => void
  /** Freezes the run under the pause, or lets it go on: the pointer is released on the way in and asked back on the way out. */
  setPaused?: (paused: boolean) => void
  /** Buys the second wind on offer, or gives the chance up as the game does for a player down without one. */
  secondChance?: (accept: boolean) => void
  /** The run under way as the game holds it, from its first second and before any save; `null` out of a run. */
  runInProgress?: () => LiveRun | null
  openCrate?: (crate: string, drops: readonly unknown[]) => Promise<void>
}

/** A run under way, as the game holds it: what the screens outside the run say of it before its first save. */
export interface LiveRun {
  wave: number
  waveCount: number
  score: number
  /** Zombies the whole squad killed. */
  kills: number
  difficulty: string
  startedAt: number
  /** The players of the session, the local one first. */
  players: readonly { seat: number; name: string | null }[]
}

export const EngineContext = createContext<EnginePort>({})

export const useEngine = () => useContext(EngineContext)
