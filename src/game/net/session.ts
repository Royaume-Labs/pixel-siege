/**
 * One interface for solo and online play. The host is authoritative: a player
 * sends messages to the session and applies only what the session hands back.
 */

import type { SkinLoadout } from "@/game/data/skins"

/** Sent by the host to every player, itself included. */
export type StartRunMessage = {
  type: "start-run"
  seed: string
  difficulty: string
}

/** Sent by the host to the other players. */
export type SnapshotMessage = {
  type: "snapshot"
  data: unknown
}

/** Sent by a player to the host. */
export type InputMessage = {
  type: "input"
  data: unknown
}

/** Sent by a player to everyone, itself included. */
export type ChatMessage = {
  type: "chat"
  text: string
}

/** Sent by the host to the server alone; `null` once the run is over. */
export type CheckpointMessage = {
  type: "checkpoint"
  data: unknown
}

/** Voice connection setup, to one other player or to all of them. */
export type SignalMessage = {
  type: "signal"
  to?: number
  data: unknown
}

export type PlayerMessage = StartRunMessage | SnapshotMessage | InputMessage | ChatMessage | SignalMessage | CheckpointMessage

export type SessionMessage =
  | StartRunMessage
  | SnapshotMessage
  | (InputMessage & { from: number })
  | (ChatMessage & { from: number })
  | {
      type: "signal"
      from: number
      data: unknown
    }
  | {
      type: "peer-joined"
      id: number
      /** Their name as the sign-in knows them; absent for one who is not signed in. */
      name?: string
    }
  | {
      type: "peer-left"
      id: number
    }
  /** The host left and this player takes over; `present` are still there. */
  | {
      type: "promoted"
      present: number[]
    }
  /** The connection is gone; the session is over. */
  | { type: "closed" }

export interface Session {
  /** Skins the server says the player of this seat wears. */
  skinsOf(seat: number): SkinLoadout
  /** The name of the player of a seat, as the sign-in knows them; `null` for one who is not signed in. */
  nameOf(seat: number): string | null
  /** Code others join with; `null` outside a session. */
  readonly code: string | null
  /** The seat of this player within the session. */
  readonly id: number
  /** The host runs the simulation for everyone. */
  readonly isHost: boolean
  /** Whether the run joined was already under way, answered once. */
  takeUnderway(): boolean
  /** The run to go on with as host, handed once. */
  takeCheckpoint(): unknown
  host(): Promise<string>
  join(code: string): Promise<void>
  send(message: PlayerMessage): void
  /** Returns the function that stops receiving. */
  receive(listener: (message: SessionMessage) => void): () => void
  leave(): void
}
