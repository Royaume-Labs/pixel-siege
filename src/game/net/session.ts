/**
 * One interface for solo and online play. The host is authoritative: a player
 * sends messages to the session and applies only what the session hands back.
 */

/** Sent by the host to every player, itself included. */
export type StartRunMessage = {
  type: 'start-run'
  seed: string
  difficulty: string
}

/** Sent by the host to the other players. */
export type SnapshotMessage = { type: 'snapshot'; data: unknown }

/** Sent by a player to the host. */
export type InputMessage = { type: 'input'; data: unknown }

export type PlayerMessage = StartRunMessage | SnapshotMessage | InputMessage

export type SessionMessage =
  | StartRunMessage
  | SnapshotMessage
  | (InputMessage & { from: number })
  | { type: 'peer-joined'; id: number }
  | { type: 'peer-left'; id: number }
  /** The connection is gone; the session is over. */
  | { type: 'closed' }

export interface Session {
  /** Code others join with; `null` outside a session. */
  readonly code: string | null
  /** This player within the session; the host is `0`. */
  readonly id: number
  host(): Promise<string>
  join(code: string): Promise<void>
  send(message: PlayerMessage): void
  /** Returns the function that stops receiving. */
  receive(listener: (message: SessionMessage) => void): () => void
  leave(): void
}
