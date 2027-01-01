import { useMemo, useSyncExternalStore } from "react"
import type { SoldierLook } from "@/game/data/wardrobe"

const KEY = "pixel-siege:wardrobe"
const listeners = new Set<() => void>()

export interface SavedWardrobe {
  look: SoldierLook
}

/** Stored as text so that the snapshot stays stable between renders. */
const read = () => {
  try {
    return window.localStorage.getItem(KEY) ?? "{}"
  } catch {
    // Storage can be refused by the browser: the base soldier then.
    return "{}"
  }
}

const parseLook = (value: unknown): SoldierLook => {
  if (!value || typeof value !== "object") return {}

  return Object.fromEntries(Object.entries(value).filter(([, option]) => typeof option === "string")) as SoldierLook
}

export const parseWardrobe = (text: string): SavedWardrobe => {
  try {
    const saved = JSON.parse(text) as { look?: unknown } | null
    return {
      look: parseLook(saved?.look),
    }
  } catch {
    // Unreadable: start over.
    return {
      look: {},
    }
  }
}

export const saveWardrobe = (wardrobe: SavedWardrobe) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(wardrobe))
  } catch {
    return
  }

  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The look of the soldier kept in this browser. */
export const useWardrobe = (): SavedWardrobe => {
  const text = useSyncExternalStore(subscribe, read)
  return useMemo(() => parseWardrobe(text), [text])
}
