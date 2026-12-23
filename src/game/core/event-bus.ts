/**
 * Minimal synchronous event emitter used to decouple the game layers.
 *
 * Event names are English kebab-case strings. Listeners receive a single
 * payload argument and must treat it as read-only.
 */
export class EventBus {
  #listeners = new Map()

  /**
   * Subscribe to an event for every emission.
   *
   * @param {string} eventName
   * @param {(payload: unknown) => void} listener
   * @returns {() => void} Unsubscribe function for this subscription.
   */
  on(eventName: string, listener: (payload: unknown) => void): () => void {
    return this.#subscribe(eventName, listener, false)
  }

  /**
   * Subscribe to the next emission of an event only.
   *
   * @param {string} eventName
   * @param {(payload: unknown) => void} listener
   * @returns {() => void} Unsubscribe function for this subscription.
   */
  once(eventName: string, listener: (payload: unknown) => void): () => void {
    return this.#subscribe(eventName, listener, true)
  }

  /**
   * Remove a listener registered for an event.
   *
   * @param {string} eventName
   * @param {(payload: unknown) => void} listener
   * @returns {boolean} Whether a subscription was removed.
   */
  off(eventName: string, listener: (payload: unknown) => void): boolean {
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
   *
   * @param {string} eventName
   * @param {unknown} [payload]
   */
  emit(eventName: string, payload: unknown) {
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

  #subscribe(eventName: string | any[], listener: any, once: any) {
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
    const eventRecords = records ?? new Set()
    eventRecords.add(record)
    if (!records) this.#listeners.set(eventName, eventRecords)

    return () => this.#removeRecord(eventName, record)
  }

  #removeRecord(eventName: any, record: any) {
    const records = this.#listeners.get(eventName)
    if (!records || !records.delete(record)) return
    if (records.size === 0) this.#listeners.delete(eventName)
  }
}
