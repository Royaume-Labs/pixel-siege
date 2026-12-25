import { useSyncExternalStore } from 'react'
import {
  parseSavedGame,
  type SavedGame,
} from '../../shared/types/saved-game.ts'

const KEY = 'pixel-siege:saved-games'
const MAX_LISTED = 8
const listeners = new Set<() => void>()

/** What this browser remembers of a game; the server keeps the rest. */
export interface SaveEntry {
  id: string
  difficulty: string
  wave: number
  score: number
  savedAt: number
}

/** Stored as text so that the snapshot stays stable between renders. */
function read() {
  try {
    return window.localStorage.getItem(KEY) ?? '[]'
  } catch {
    // Storage can be refused by the browser: nothing to resume then.
    return '[]'
  }
}

export function parseSaveEntries(text: string): SaveEntry[] {
  try {
    const list: unknown = JSON.parse(text)
    if (!Array.isArray(list)) return []
    return (list as SaveEntry[]).filter(
      (entry) =>
        typeof entry?.id === 'string' && Number.isFinite(entry.savedAt),
    )
  } catch {
    return []
  }
}

function write(entries: SaveEntry[]) {
  try {
    window.localStorage.setItem(
      KEY,
      JSON.stringify(entries.slice(0, MAX_LISTED)),
    )
  } catch {
    return
  }
  for (const listener of listeners) listener()
}

const others = (id: string) =>
  parseSaveEntries(read()).filter((entry) => entry.id !== id)

/** Save over the game `id`, or as a new one. @returns Its id. */
export async function saveGame(id: string | null, game: SavedGame) {
  const body = JSON.stringify(game)
  let saved = id
  if (id) {
    const response = await fetch(`/api/games/${id}`, { method: 'PUT', body })
    // Expired on the server: start a new one.
    if (response.status === 404) saved = null
    else if (!response.ok) throw new Error(`Save failed: ${response.status}`)
  }
  if (!saved) {
    const response = await fetch('/api/games', { method: 'POST', body })
    if (!response.ok) throw new Error(`Save failed: ${response.status}`)
    saved = ((await response.json()) as { id: string }).id
  }
  const { difficulty, wave, score } = game
  const entry = { id: saved, difficulty, wave, score, savedAt: Date.now() }
  write([entry, ...others(saved)])
  return saved
}

/** @returns `null`, and forgets the entry, when the server has it no more. */
export async function loadGame(id: string) {
  const response = await fetch(`/api/games/${id}`)
  if (response.status === 404) {
    write(others(id))
    return null
  }
  if (!response.ok) throw new Error(`Load failed: ${response.status}`)
  return parseSavedGame(await response.json())
}

export async function deleteGame(id: string) {
  write(others(id))
  await fetch(`/api/games/${id}`, { method: 'DELETE' })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The games this browser can resume, the latest first. */
export function useSavedGames() {
  return parseSaveEntries(useSyncExternalStore(subscribe, read))
}
