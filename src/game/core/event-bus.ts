import type { GameEventName } from '../../shared/types/events.ts'

/**
 * Minimal synchronous event emitter used to decouple the game layers.
 *
 * Event names are English kebab-case strings. Listeners receive a single
 * payload argument and must treat it as read-only.
 */
type Listener = (payload: unknown) => void

interface ListenerRecord {
  listener: Listener
  once: boolean
}

/** The publishing side of the bus, all an emitter needs. */
export interface EventEmitter<Name extends string = GameEventName> {
  emit(eventName: Name, payload?: unknown): void
}

export class EventBus<
  Name extends string = GameEventName,
> implements EventEmitter<Name> {
  #listeners = new Map<Name, Set<ListenerRecord>>()

  /**
   * Subscribe to an event for every emission.
   *
   * @returns Unsubscribe function for this subscription.
   */
  on<P = unknown>(eventName: Name, listener: (payload: P) => void): () => void {
    return this.#subscribe(eventName, listener as Listener, false)
  }

  /**
   * Subscribe to the next emission of an event only.
   *
   * @returns Unsubscribe function for this subscription.
   */
  once<P = unknown>(
    eventName: Name,
    listener: (payload: P) => void,
  ): () => void {
    return this.#subscribe(eventName, listener as Listener, true)
  }

  /**
   * Remove a listener registered for an event.
   *
   * @returns Whether a subscription was removed.
   */
  off<P = unknown>(eventName: Name, listener: (payload: P) => void): boolean {
    const records = this.#listeners.get(eventName)
    if (!records) return false

    for (const record of records) {
      if (record.listener === listener) {
        this.#removeRecord(eventName, record)
        return true
      }
    }

    return false
  }

  /**
   * Synchronously call every listener registered for an event.
   *
   * The listener list is snapshotted so subscriptions added during emission
   * only start on the next emission, and removed subscriptions are skipped.
   */
  emit(eventName: Name, payload?: unknown) {
    const records = this.#listeners.get(eventName)
    if (!records) return

    for (const record of [...records]) {
      // The event was cleared or its listener list was replaced mid-emission.
      if (this.#listeners.get(eventName) !== records) break
      // The subscription was removed by a listener called before it.
      if (!records.has(record)) continue

      if (record.once) this.#removeRecord(eventName, record)
      record.listener(payload)
    }
  }

  /**
   * Remove every listener for every event.
   */
  clear() {
    this.#listeners.clear()
  }

  #subscribe(eventName: Name, listener: Listener, once: boolean) {
    if (typeof eventName !== 'string' || eventName.length === 0) {
      throw new TypeError('Event name must be a non-empty string')
    }
    if (typeof listener !== 'function') {
      throw new TypeError('Event listener must be a function')
    }

    const records = this.#listeners.get(eventName)

    if (records) {
      for (const record of records) {
        if (record.listener === listener) {
          return () => this.#removeRecord(eventName, record)
        }
      }
    }

    const record = { listener, once }
    const eventRecords = records ?? new Set<ListenerRecord>()
    eventRecords.add(record)
    if (!records) this.#listeners.set(eventName, eventRecords)

    return () => this.#removeRecord(eventName, record)
  }

  #removeRecord(eventName: Name, record: ListenerRecord) {
    const records = this.#listeners.get(eventName)
    if (!records || !records.delete(record)) return
    if (records.size === 0) this.#listeners.delete(eventName)
  }
}
