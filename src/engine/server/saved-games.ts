import { useSyncExternalStore } from "react"
import { parseSavedGame, type SavedGame } from "@/shared/types/saved-game"

const KEY = "pixel-siege:saved-games"
const MAX_LISTED = 8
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

export const parseSaveEntries = (text: string): SaveEntry[] => {
  try {
    const list: unknown = JSON.parse(text)

    if (!Array.isArray(list)) return []

    return (list as SaveEntry[]).filter((entry) => typeof entry?.id === "string" && Number.isFinite(entry.savedAt))
  } catch {
    return []
  }
}

const write = (entries: SaveEntry[]) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX_LISTED)))
  } catch {
    return
  }

  for (const listener of listeners) listener()
}

const others = (id: string) => parseSaveEntries(read()).filter((entry) => entry.id !== id)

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
      // The save the player holds is listed here and now: the home offers to resume it.
      const held = ((await response.json()) as { game?: Omit<SaveEntry, "savedAt"> }).game

      if (held && typeof held.id === "string") {
        const entry = { ...held, savedAt: Date.now() }

        write([entry, ...others(entry.id)])
        throw new SaveHeld(entry)
      }
    }

    if (!response.ok) throw new Error(`Save failed: ${response.status}`)

    saved = ((await response.json()) as { id: string }).id
  }

  return saved
}

export const saveGame = async (id: string | null, game: SavedGame) => {
  const saved = await send(id, game)

  const { difficulty, wave, score, kills } = game
  write([{ id: saved, difficulty, wave, score, ...(kills === undefined ? {} : { kills }), savedAt: Date.now() }, ...others(saved)])
  return saved
}

/** The last state of a run as its page goes: the request outlives the page, and nothing more is written here. */
export const leaveGame = async (id: string, game: SavedGame) => {
  await fetch(`/api/games/${id}`, { method: "PUT", body: JSON.stringify(game), keepalive: true }).catch(() => undefined)
}

/** @returns `null`, and forgets the entry, when the server has it no more. */
export const loadGame = async (id: string) => {
  const response = await fetch(`/api/games/${id}`)

  if (response.status === 404) {
    write(others(id))
    return null
  }
  if (!response.ok) throw new Error(`Load failed: ${response.status}`)

  return parseSavedGame(await response.json())
}

export const deleteGame = async (id: string) => {
  write(others(id))
  await fetch(`/api/games/${id}`, { method: "DELETE" })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The games this browser can resume, the latest first. */
export const useSavedGames = () => {
  return parseSaveEntries(useSyncExternalStore(subscribe, read))
}
