/* What the players of a session tell each other, above the replicated tables. */
import type { Tunes } from "@/game/data/stations"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import type { Rejoin } from "@/game/systems/multiplayer/checkpoint"
import type { BodyZone, WoundHit } from "@/game/entities/enemy/wounds"
import type { ChestContent } from "@/game/systems/progression/loot-rolls"
import type { ProjectileInput } from "@/game/systems/combat/projectile-system"
import type { Storm } from "@/game/systems/progression/progression-system"
import type { BeamFx, ParticleFx } from "@/game/weapons/types"
import type { Row } from "@/game/net/world-delta"
import type { DropMirror } from "@/game/systems/drop/drop-system"

export type Point = {
  x: number
  y: number
  z: number
}

/** Changes of the scenery, played by every player. */
export type SceneAction =
  | {
      type: "gunfire"
      weapon: string
      /** What the weapon carries: its shot sounds as its attachments make it. */
      attachments?: Record<string, string>
      aim: Point
      beams: readonly BeamFx[]
      particles: readonly ParticleFx[]
    }
  | {
      type: "round"
      round: ProjectileInput
    }
  | {
      type: "blast"
      x: number
      y: number
      z: number
      radius: number
    }
  | ({
      type: "weapon-added"
      weapon: string
      rarity: number
      tunes: Tunes
      attachments: AttachmentLoadout
      tags: Record<string, number | string>
    } & Point)
  | ({
      type: "weapon-removed"
      weapon: string
    } & Point)

/** A player opens or leaves their pause menu. */
export type PauseAction = {
  type: "pause"
  paused: boolean
}

/** The vote of a player for the mod of the wave to come. */
export type VoteAction = {
  type: "vote"
  mod: string
}

/** A player asks the host for the next wave, from the beacon they stand at. */
export type CallAction = {
  type: "call"
  at: Point
}

/** Player to host. */
export type GuestMessage =
  | { type: "ready" }
  | PauseAction
  | VoteAction
  | CallAction
  | {
      type: "pose"
      row: Row
    }
  | {
      type: "hit"
      enemy: number
      damage: number
    }
  | {
      type: "wound"
      enemy: number
      hit: WoundHit & { zone: BodyZone }
      damage: number
      shot: number
    }
  | {
      type: "open"
      chest: number
    }
  | {
      type: "take"
      pickup: number
    }
  /** What the player asks of the arrival: only the host decides. */
  | {
      type: "drop"
      action: "stand" | "jump" | "skip"
    }
  /** The door or the lever within the player's reach: the host decides of it. */
  | { type: "use" }
  | SceneAction

/** Host to players, sent with the snapshots. */
export type HostEvent =
  | {
      type: "hurt"
      to: number
      damage: number
    }
  | {
      type: "shove"
      to: number
      x: number
      z: number
      launch: number
    }
  | {
      type: "reward"
      to: number
      source: "pickup" | "chest"
      content: ChestContent
    }
  | ({
      type: "restore"
      to: number
    } & Rejoin)
  | {
      type: "end"
      victory: boolean
    }
  | {
      type: "drop"
      state: DropMirror
      skipped: boolean
    }
  /** The beacon called the wave: every machine draws its light and lightning. */
  | ({ type: "storm" } & Storm)
  | (PauseAction & { from: number })
  | (SceneAction & { from: number })
