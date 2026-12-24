/**
 * One interface for solo and online play. A player sends messages to the
 * session and applies only what the session hands back.
 */
export type SessionMessage = {
  type: 'start-run'
  seed: string
  difficulty: string
}

export interface Session {
  /** Code others join with; `null` outside a session. */
  readonly code: string | null
  host(): string
  join(code: string): void
  send(message: SessionMessage): void
  /** Returns the function that stops receiving. */
  receive(listener: (message: SessionMessage) => void): () => void
  leave(): void
}
