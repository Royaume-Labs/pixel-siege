import { useSyncExternalStore } from "react"
import { parseSavedGame, type SavedGame } from "@/shared/types/saved-game"

const KEY = "pixel-siege:saved-games"
const listeners = new Set<() => void>()

/** What this browser remembers of a game; the server keeps the rest. */
export interface SaveEntry {
  id: string
  difficulty: string
  wave: number
  score: number
  /** Zombies killed in the run; absent from an entry of before, or one the server listed. */
  kills?: number
  savedAt: number
}

/** Stored as text so that the snapshot stays stable between renders. */
const read = () => {
  try {
    return window.localStorage.getItem(KEY) ?? "[]"
  } catch {
    // Storage can be refused by the browser: nothing to resume then.
    return "[]"
  }
}

const isEntry = (value: unknown): value is SaveEntry =>
  typeof value === "object" && value !== null && "id" in value && typeof value.id === "string" && "savedAt" in value && Number.isFinite(value.savedAt)

/** The save the player holds, alone: a storage of before kept several, the latest first, and its first is the one held. */
export const parseSaveEntries = (text: string): SaveEntry[] => {
  try {
    const list: unknown = JSON.parse(text)

    if (!Array.isArray(list)) return []

    const entry: unknown = list[0]
    return isEntry(entry) ? [entry] : []
  } catch {
    return []
  }
}

/** The one entry the browser keeps, or none: what is written takes the place of what was. */
const write = (entry: SaveEntry | null) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(entry ? [entry] : []))
  } catch {
    return
  }

  for (const listener of listeners) listener()
}

/** The server keeps one save per player: it refuses another and says which one the player holds. */
export class SaveHeld extends Error {
  constructor(readonly held: SaveEntry) {
    super("A save is held already")
  }
}

/** Write the game over the one `id`, or as a new one. @returns Its id. */
const send = async (id: string | null, game: SavedGame) => {
  const body = JSON.stringify(game)
  let saved = id

  if (id) {
    const response = await fetch(`/api/games/${id}`, { method: "PUT", body })
    // Expired on the server: start a new one.
    if (response.status === 404) saved = null
    else if (!response.ok) throw new Error(`Save failed: ${response.status}`)
  }

  if (!saved) {
    const response = await fetch("/api/games", { method: "POST", body })

    if (response.status === 409) {
      // The save the player holds is the entry from here on: the home offers to resume it.
      const held = ((await response.json()) as { game?: Omit<SaveEntry, "savedAt"> }).game

      if (held && typeof held.id === "string") {
        const entry = { ...held, savedAt: Date.now() }

        write(entry)
        throw new SaveHeld(entry)
      }
    }

    if (!response.ok) throw new Error(`Save failed: ${response.status}`)

    saved = ((await response.json()) as { id: string }).id
  }

  return saved
}

/** A player holds one run: the last save written is the entry, in place of the one before it. */
export const saveGame = async (id: string | null, game: SavedGame) => {
  const saved = await send(id, game)

  const { difficulty, wave, score, kills } = game
  write({ id: saved, difficulty, wave, score, ...(kills === undefined ? {} : { kills }), savedAt: Date.now() })
  return saved
}

/** The last state of a run as its page goes: the request outlives the page, and nothing more is written here. */
export const leaveGame = async (id: string, game: SavedGame) => {
  await fetch(`/api/games/${id}`, { method: "PUT", body: JSON.stringify(game), keepalive: true }).catch(() => undefined)
}

/** @returns `null`, and empties the entry, when the server has it no more. */
export const loadGame = async (id: string) => {
  const response = await fetch(`/api/games/${id}`)

  if (response.status === 404) {
    write(null)
    return null
  }
  if (!response.ok) throw new Error(`Load failed: ${response.status}`)

  return parseSavedGame(await response.json())
}

export const deleteGame = async (id: string) => {
  write(null)
  await fetch(`/api/games/${id}`, { method: "DELETE" })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The save this browser can resume: the one the player holds, alone in its list. */
export const useSavedGames = () => {
  return parseSaveEntries(useSyncExternalStore(subscribe, read))
}
