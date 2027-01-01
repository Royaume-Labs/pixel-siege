import type { PlayerMessage, Session, SessionMessage } from "@/game/net/session"

/** Solo play: one player, host of itself, and no socket. */
export class LocalSession implements Session {
  code: string | null = null
  readonly id = 0
  readonly isHost = true
  #listeners = new Set<(message: SessionMessage) => void>()

  // Not `async`: the code is set before the promise is even awaited.
  host() {
    this.code = "LOCAL"
    return Promise.resolve(this.code)
  }

  join(code: string) {
    this.code = code
    return Promise.resolve()
  }

  send(message: PlayerMessage) {
    if (this.code === null) throw new Error("Not in a session")
    // Nobody else to connect a voice to.
    if (message.type === "signal" || message.type === "checkpoint") return

    const delivered: SessionMessage = message.type === "input" || message.type === "chat" ? { ...message, from: 0 } : message

    for (const listener of this.#listeners) listener(delivered)
  }

  receive(listener: (message: SessionMessage) => void) {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }

  skinsOf() {
    return {}
  }

  nameOf() {
    return null
  }

  takeUnderway() {
    return false
  }

  takeCheckpoint() {
    return undefined
  }

  leave() {
    this.code = null
  }
}
