import type { Session, SessionMessage } from './session.ts'

/** Solo play: one player, and every message comes straight back. */
export class LocalSession implements Session {
  code: string | null = null
  #listeners = new Set<(message: SessionMessage) => void>()

  host() {
    this.code = 'LOCAL'
    return this.code
  }

  join(code: string) {
    this.code = code
  }

  send(message: SessionMessage) {
    if (this.code === null) throw new Error('Not in a session')
    for (const listener of this.#listeners) listener(message)
  }

  receive(listener: (message: SessionMessage) => void) {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }

  leave() {
    this.code = null
  }
}
