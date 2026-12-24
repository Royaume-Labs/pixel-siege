/*
 * Host-authoritative replication over a `Session`. The host publishes the
 * world; a player sends what it wants and mirrors what comes back.
 */
import type { Session } from './session.ts'
import {
  applyDelta,
  diffState,
  emptyState,
  type WorldDelta,
  type WorldState,
} from './world-delta.ts'

interface Snapshot {
  /** A full snapshot replaces the state, the others change it. */
  full: boolean
  delta: WorldDelta
  /** One-shot facts, such as a shot fired. */
  events: unknown[]
}

export function replicationHost(
  session: Session,
  onInput: (from: number, data: unknown) => void,
  onLeft: (id: number) => void = () => {},
) {
  let sent = emptyState()
  let full = true
  const stop = session.receive((message) => {
    // A newcomer knows nothing yet.
    if (message.type === 'peer-joined') full = true
    else if (message.type === 'peer-left') onLeft(message.id)
    else if (message.type === 'input') onInput(message.from, message.data)
  })
  return {
    /** The next snapshot is a full one, for a player who is now listening. */
    resync() {
      full = true
    },
    publish(state: WorldState, events: unknown[] = []) {
      const delta = diffState(full ? emptyState() : sent, state)
      if (!full && !events.length && !Object.keys(delta).length) return
      const data: Snapshot = { full, delta, events }
      session.send({ type: 'snapshot', data })
      sent = state
      full = false
    },
    dispose: stop,
  }
}

export function replicationClient(
  session: Session,
  onEvent: (event: unknown) => void = () => {},
) {
  let state = emptyState()
  let synced = false
  const stop = session.receive((message) => {
    if (message.type !== 'snapshot') return
    // The relay forwards it from the host, which alone may send one.
    const { full, delta, events } = message.data as Snapshot
    if (!full && !synced) return
    state = applyDelta(full ? emptyState() : state, delta)
    synced = true
    events.forEach(onEvent)
  })
  return {
    get state() {
      return state
    },
    sendInput(data: unknown) {
      session.send({ type: 'input', data })
    },
    dispose: stop,
  }
}
