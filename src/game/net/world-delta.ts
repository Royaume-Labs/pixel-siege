/*
 * The replicated world as tables of flat rows, and what changed between two of
 * them. Pure data: the host fills it, the other players apply it.
 */

export const TABLES = [
  'players',
  'enemies',
  'projectiles',
  'containers',
  'destroyed',
] as const

export type TableName = (typeof TABLES)[number]
export type Row = Readonly<Record<string, string | number | boolean>>
export type Table = Readonly<Record<string, Row>>
export type WorldState = Readonly<Record<TableName, Table>>

export interface TableDelta {
  /** New rows whole, known rows with their changed fields only. */
  set: Record<string, Row>
  remove: string[]
}

export type WorldDelta = Partial<Record<TableName, TableDelta>>

export function emptyState(): WorldState {
  return {
    players: {},
    enemies: {},
    projectiles: {},
    containers: {},
    destroyed: {},
  }
}

/** A row never loses a field, so changed fields are enough. */
export function diffState(from: WorldState, to: WorldState): WorldDelta {
  const delta: WorldDelta = {}
  for (const name of TABLES) {
    const set: Record<string, Row> = {}
    for (const [id, row] of Object.entries(to[name])) {
      const known = from[name][id]
      const changed = Object.entries(row).filter(
        ([key, value]) => known?.[key] !== value,
      )
      if (!known) set[id] = row
      else if (changed.length) set[id] = Object.fromEntries(changed)
    }
    const remove = Object.keys(from[name]).filter((id) => !(id in to[name]))
    if (remove.length || Object.keys(set).length) delta[name] = { set, remove }
  }
  return delta
}

export function applyDelta(state: WorldState, delta: WorldDelta): WorldState {
  const next = { ...state }
  for (const name of TABLES) {
    const change = delta[name]
    if (!change) continue
    const table: Record<string, Row> = { ...state[name] }
    for (const [id, row] of Object.entries(change.set)) {
      table[id] = { ...table[id], ...row }
    }
    for (const id of change.remove) delete table[id]
    next[name] = table
  }
  return next
}
