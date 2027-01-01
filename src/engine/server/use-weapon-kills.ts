import { useSyncExternalStore } from "react"

const KEY = "pixel-siege:weapon-kills"
const listeners = new Set<() => void>()

/** Stored as text so that the snapshot stays stable between renders. */
const read = () => {
  try {
    return window.localStorage.getItem(KEY) ?? "{}"
  } catch {
    // Storage can be refused by the browser: no trophies then.
    return "{}"
  }
}

export const parseWeaponKills = (text: string): Record<string, number> => {
  try {
    const kills: unknown = JSON.parse(text)

    if (!kills || typeof kills !== "object") return {}

    return Object.fromEntries(Object.entries(kills).filter(([, count]) => Number.isFinite(count))) as Record<string, number>
  } catch {
    return {}
  }
}

export const saveWeaponKill = (weaponId: string) => {
  const kills = parseWeaponKills(read())
  kills[weaponId] = (kills[weaponId] ?? 0) + 1

  try {
    window.localStorage.setItem(KEY, JSON.stringify(kills))
  } catch {
    return
  }

  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Kills made with each weapon, over every run played in this browser. */
export const useWeaponKills = () => {
  return parseWeaponKills(useSyncExternalStore(subscribe, read))
}

/** Forgets the kills made: this browser's progression is erased. */
export const forgetWeaponKills = () => {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    return
  }

  for (const listener of listeners) listener()
}
