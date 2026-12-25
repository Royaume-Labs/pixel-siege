import { useSyncExternalStore } from 'react'

const KEY = 'pixel-siege:weapon-kills'
const listeners = new Set<() => void>()

/** Stored as text so that the snapshot stays stable between renders. */
function read() {
  try {
    return window.localStorage.getItem(KEY) ?? '{}'
  } catch {
    // Storage can be refused by the browser: no trophies then.
    return '{}'
  }
}

export function parseWeaponKills(text: string): Record<string, number> {
  try {
    const kills: unknown = JSON.parse(text)
    if (!kills || typeof kills !== 'object') return {}
    return Object.fromEntries(
      Object.entries(kills).filter(([, count]) => Number.isFinite(count)),
    ) as Record<string, number>
  } catch {
    return {}
  }
}

export function saveWeaponKill(weaponId: string) {
  const kills = parseWeaponKills(read())
  kills[weaponId] = (kills[weaponId] ?? 0) + 1
  try {
    window.localStorage.setItem(KEY, JSON.stringify(kills))
  } catch {
    return
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Kills made with each weapon, over every run played in this browser. */
export function useWeaponKills() {
  return parseWeaponKills(useSyncExternalStore(subscribe, read))
}
