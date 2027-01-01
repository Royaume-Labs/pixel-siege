/*
 * The replicated world as tables of flat rows, and what changed between two of
 * them. Pure data: the host fills it, the other players apply it.
 */

export const TABLES = ["players", "enemies", "chests", "pickups", "run"] as const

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

export const emptyState = (): WorldState => {
  return {
    players: {},
    enemies: {},
    chests: {},
    pickups: {},
    run: {},
  }
}

/** A row never loses a field, so changed fields are enough. */
export const diffState = (from: WorldState, to: WorldState): WorldDelta => {
  const delta: WorldDelta = {}

  for (const name of TABLES) {
    const before = from[name]
    const after = to[name]
    let set: Record<string, Row> | null = null
    let remove: string[] | null = null

    for (const id in after) {
      const row = after[id]!
      const known = before[id]

      if (known === undefined) {
        set ??= {}
        set[id] = row
        continue
      }

      let changed: Record<string, string | number | boolean> | null = null

      for (const key in row) {
        if (known[key] !== row[key]) {
          changed ??= {}
          changed[key] = row[key]!
        }
      }

      if (changed) {
        set ??= {}
        set[id] = changed
      }
    }

    for (const id in before) {
      if (!(id in after)) {
        remove ??= []
        remove.push(id)
      }
    }

    if (set || remove) delta[name] = { set: set ?? {}, remove: remove ?? [] }
  }

  return delta
}

export const applyDelta = (state: WorldState, delta: WorldDelta): WorldState => {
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
