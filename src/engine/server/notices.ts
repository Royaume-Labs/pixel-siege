import { useMemo, useSyncExternalStore } from "react"

/*
 * What this browser keeps of what it said to the player: the notices read,
 * and the levels passed, kept from one visit to the next. The server knows a
 * level; whether its announcement was read is nobody's but this browser.
 */

const KEY = "pixel-siege:notices"

export interface NoticesRecord {
  /** Ids of the notices read. */
  read: readonly string[]
  /** A level passed, as the server counted it, and whether its announcement was read. */
  levels: readonly {
    level: number
    at: number
    read: boolean
  }[]
}

const listeners = new Set<() => void>()

const kept = () => {
  try {
    return window.localStorage.getItem(KEY) ?? ""
  } catch {
    // Storage can be refused by the browser: nothing is remembered then.
    return ""
  }
}

const strings = (value: unknown) => (Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [])

export const parseNotices = (text: string): NoticesRecord => {
  let saved: Partial<NoticesRecord> = {}

  try {
    saved = (JSON.parse(text) as Partial<NoticesRecord> | null) ?? {}
  } catch {
    // Nothing kept yet, or unreadable: nothing was read.
  }

  return {
    read: strings(saved.read),
    levels: Array.isArray(saved.levels)
      ? saved.levels.flatMap((entry) =>
          entry && typeof entry === "object" && Number.isFinite(entry.level)
            ? [{ level: entry.level, at: Number(entry.at) || 0, read: entry.read === true }]
            : [],
        )
      : [],
  }
}

const write = (record: NoticesRecord) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(record))
  } catch {
    return
  }

  for (const listener of listeners) listener()
}

const change = (to: (record: NoticesRecord) => NoticesRecord) => write(to(parseNotices(kept())))

/** A level passed, kept for the bell; the same level is kept once. */
export const saveLevelPassed = (level: number) =>
  change((record) =>
    record.levels.some((entry) => entry.level === level) ? record : { ...record, levels: [...record.levels, { level, at: Date.now(), read: false }] },
  )

/** Puts a notice among those read. */
export const saveReadNotice = (id: string) => change((record) => (record.read.includes(id) ? record : { ...record, read: [...record.read, id] }))

/** Forgets the levels passed: this browser's progression is erased. */
export const forgetLevels = () =>
  change((record) => ({
    ...record,
    levels: [],
  }))

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The notices this browser read, and the levels it kept: the same object from one render to the next while nothing changes. */
export const useNotices = () => {
  const source = useSyncExternalStore(subscribe, kept)

  return useMemo(() => parseNotices(source), [source])
}
