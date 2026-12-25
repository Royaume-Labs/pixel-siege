/*
 * Saved games in SQLite, so that they outlive the server. Those left alone too
 * long are deleted.
 */
import { randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

/** Refuse new games past this, against someone filling the disk. */
export const MAX_GAMES = 20_000
const DAY = 24 * 60 * 60 * 1000

export interface GameStore {
  /** @returns The id of the new game, or `null` when the store is full. */
  create(data: string): string | null
  /** Reading a game counts as using it. */
  read(id: string): string | null
  /** @returns False for a game that is not there. */
  update(id: string, data: string): boolean
  remove(id: string): void
  /** Delete the games unused for more than `days`. */
  purge(days: number): number
  close(): void
}

/** @param path A file, or `:memory:`. */
export function openGameStore(path: string, now = Date.now): GameStore {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const database = new DatabaseSync(path)
  database.exec(
    'CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, data TEXT NOT NULL, used_at INTEGER NOT NULL)',
  )
  const count = database.prepare('SELECT COUNT(*) AS total FROM games')
  const insert = database.prepare('INSERT INTO games VALUES (?, ?, ?)')
  const select = database.prepare('SELECT data FROM games WHERE id = ?')
  const touch = database.prepare('UPDATE games SET used_at = ? WHERE id = ?')
  const write = database.prepare(
    'UPDATE games SET data = ?, used_at = ? WHERE id = ?',
  )
  const drop = database.prepare('DELETE FROM games WHERE id = ?')
  const expire = database.prepare('DELETE FROM games WHERE used_at < ?')

  return {
    create(data) {
      if (Number(count.get()!.total) >= MAX_GAMES) return null
      // Unguessable: knowing it is what gives access to the game.
      const id = randomBytes(16).toString('hex')
      insert.run(id, data, now())
      return id
    },
    read(id) {
      const row = select.get(id)
      if (!row) return null
      touch.run(now(), id)
      return String(row.data)
    },
    update: (id, data) => Number(write.run(data, now(), id).changes) > 0,
    remove: (id) => void drop.run(id),
    purge: (days) => Number(expire.run(now() - days * DAY).changes),
    close: () => database.close(),
  }
}
