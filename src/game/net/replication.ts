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

export function replicationHost(session: Session) {
  let sent = emptyState()
  let full = true
  const inputs = new Map<number, unknown>()
  const stop = session.receive((message) => {
    // A newcomer knows nothing yet.
    if (message.type === 'peer-joined') full = true
    else if (message.type === 'peer-left') inputs.delete(message.id)
    else if (message.type === 'input') inputs.set(message.from, message.data)
  })
  return {
    /** Latest input of each player, by id. */
    inputs: inputs as ReadonlyMap<number, unknown>,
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
