import { useSyncExternalStore } from "react"

const KEY = "pixel-siege:bestiary"
const listeners = new Set<() => void>()

export interface BestiaryRecord {
  /** Zombies met, with how many of each were killed. */
  kills: Record<string, number>
  /** Highest wave a zombie was met in. */
  bestWave: number
}

/** Stored as text so that the snapshot stays stable between renders. */
const read = () => {
  try {
    return window.localStorage.getItem(KEY) ?? "{}"
  } catch {
    // Storage can be refused by the browser: nothing is remembered then.
    return "{}"
  }
}

export const parseBestiary = (text: string): BestiaryRecord => {
  try {
    const saved = JSON.parse(text) as Partial<BestiaryRecord> | null
    return {
      kills: Object.fromEntries(Object.entries(saved?.kills ?? {}).filter(([, count]) => Number.isFinite(count))),
      bestWave: Number(saved?.bestWave) || 1,
    }
  } catch {
    return {
      kills: {},
      bestWave: 1,
    }
  }
}

const write = (record: BestiaryRecord) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(record))
  } catch {
    return
  }

  for (const listener of listeners) listener()
}

/** Records a zombie met. `true` the very first time only. */
export const saveZombieSeen = (kind: string, wave: number) => {
  const record = parseBestiary(read())
  const discovery = !(kind in record.kills)

  if (!discovery && wave <= record.bestWave) return false

  record.kills[kind] ??= 0
  record.bestWave = Math.max(record.bestWave, wave)
  write(record)
  return discovery
}

export const saveZombieKill = (kind: string) => {
  const record = parseBestiary(read())
  record.kills[kind] = (record.kills[kind] ?? 0) + 1
  write(record)
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useBestiary = () => {
  return parseBestiary(useSyncExternalStore(subscribe, read))
}

/** Forgets the zombies met: this browser's progression is erased. */
export const forgetBestiary = () =>
  write({
    kills: {},
    bestWave: 1,
  })
