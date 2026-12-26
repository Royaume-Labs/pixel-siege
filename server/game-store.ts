/*
 * Saved games in SQLite, so that they outlive the server. Those left alone too
 * long are deleted.
 */
import { createHmac, randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { ChapterStats } from '../src/shared/types/stats.ts'

/** Refuse new rooms past this. */
export const MAX_ROOMS = 2_000
/** Refuse new games past this, against someone filling the disk. */
export const MAX_GAMES = 20_000
/** Count no new player past this. */
export const MAX_PLAYERS = 200_000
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
  /** Online runs, kept under the code that joins them. */
  saveRoom(code: string, data: string): void
  loadRoom(code: string): string | null
  removeRoom(code: string): void
  /** Delete the rooms nobody played in for more than `days`. */
  purgeRooms(days: number): number
  /** Keep the best a player ever did in a chapter; never purged. */
  recordProgress(
    chapter: string,
    player: string,
    wave: number,
    completed: boolean,
  ): void
  chapterStats(chapter: string): ChapterStats
  close(): void
}

export interface GameStoreOptions {
  now?: () => number
  /** Keys the hash that stands for each id on disk. */
  secret?: string
}

/** @param path A file, or `:memory:`. */
export function openGameStore(
  path: string,
  { now = Date.now, secret = '' }: GameStoreOptions = {},
): GameStore {
  // The file alone does not give the ids that open the games.
  const key = (id: string) =>
    createHmac('sha256', secret).update(id).digest('hex')
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const database = new DatabaseSync(path)
  database.exec(
    'CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, data TEXT NOT NULL, used_at INTEGER NOT NULL)',
  )
  database.exec(
    'CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, used_at INTEGER NOT NULL)',
  )
  database.exec(
    'CREATE TABLE IF NOT EXISTS progress (chapter TEXT NOT NULL, player TEXT NOT NULL, wave INTEGER NOT NULL, completed INTEGER NOT NULL, PRIMARY KEY (chapter, player))',
  )
  const progressCount = database.prepare(
    'SELECT COUNT(*) AS total FROM progress',
  )
  const progressSelect = database.prepare(
    'SELECT 1 FROM progress WHERE chapter = ? AND player = ?',
  )
  const progressWrite = database.prepare(
    'INSERT INTO progress VALUES (?, ?, ?, ?) ON CONFLICT(chapter, player) DO UPDATE SET wave = MAX(wave, excluded.wave), completed = MAX(completed, excluded.completed)',
  )
  const progressWaves = database.prepare(
    'SELECT wave, COUNT(*) AS players, SUM(completed) AS completed FROM progress WHERE chapter = ? GROUP BY wave ORDER BY wave',
  )
  const roomCount = database.prepare('SELECT COUNT(*) AS total FROM rooms')
  const roomSelect = database.prepare('SELECT data FROM rooms WHERE code = ?')
  const roomWrite = database.prepare(
    'INSERT INTO rooms VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET data = excluded.data, used_at = excluded.used_at',
  )
  const roomDrop = database.prepare('DELETE FROM rooms WHERE code = ?')
  const roomExpire = database.prepare('DELETE FROM rooms WHERE used_at < ?')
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
      insert.run(key(id), data, now())
      return id
    },
    read(id) {
      const row = select.get(key(id))
      if (!row) return null
      touch.run(now(), key(id))
      return String(row.data)
    },
    update: (id, data) => Number(write.run(data, now(), key(id)).changes) > 0,
    remove: (id) => void drop.run(key(id)),
    purge: (days) => Number(expire.run(now() - days * DAY).changes),
    saveRoom(code, data) {
      const full = Number(roomCount.get()!.total) >= MAX_ROOMS
      if (full && !roomSelect.get(key(code))) return
      roomWrite.run(key(code), data, now())
    },
    loadRoom(code) {
      const row = roomSelect.get(key(code))
      return row ? String(row.data) : null
    },
    removeRoom: (code) => void roomDrop.run(key(code)),
    purgeRooms: (days) => Number(roomExpire.run(now() - days * DAY).changes),
    recordProgress(chapter, player, wave, completed) {
      const full = Number(progressCount.get()!.total) >= MAX_PLAYERS
      if (full && !progressSelect.get(chapter, key(player))) return
      progressWrite.run(chapter, key(player), wave, Number(completed))
    },
    chapterStats(chapter) {
      const stats: ChapterStats = { players: 0, completed: 0, waves: [] }
      for (const row of progressWaves.all(chapter)) {
        stats.players += Number(row.players)
        stats.completed += Number(row.completed)
        stats.waves.push([Number(row.wave), Number(row.players)])
      }
      return stats
    },
    close: () => database.close(),
  }
}
