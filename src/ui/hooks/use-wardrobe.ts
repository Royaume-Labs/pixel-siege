import { useMemo, useSyncExternalStore } from 'react'

const KEY = 'pixel-siege:wardrobe'
const listeners = new Set<() => void>()

export type Look = Readonly<Record<string, string>>

export interface LookPreset {
  name: string
  look: Look
}

export interface SavedWardrobe {
  look: Look
  presets: LookPreset[]
}

/** Stored as text so that the snapshot stays stable between renders. */
function read() {
  try {
    return window.localStorage.getItem(KEY) ?? '{}'
  } catch {
    // Storage can be refused by the browser: the base soldier then.
    return '{}'
  }
}

function parseLook(value: unknown): Look {
  if (!value || typeof value !== 'object') return {}
  return Object.fromEntries(
    Object.entries(value).filter(([, option]) => typeof option === 'string'),
  ) as Look
}

export function parseWardrobe(text: string): SavedWardrobe {
  let saved = null as { look?: unknown; presets?: unknown } | null
  try {
    saved = JSON.parse(text) as typeof saved
  } catch {
    // Unreadable: start over.
  }
  const presets = Array.isArray(saved?.presets) ? saved.presets : []
  return {
    look: parseLook(saved?.look),
    presets: (presets as Partial<LookPreset>[])
      .filter((preset) => typeof preset?.name === 'string')
      .map(({ name, look }) => ({ name: name!, look: parseLook(look) })),
  }
}

export function saveWardrobe(wardrobe: SavedWardrobe) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(wardrobe))
  } catch {
    return
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The look of the soldier and the presets kept in this browser. */
export function useWardrobe(): SavedWardrobe {
  const text = useSyncExternalStore(subscribe, read)
  return useMemo(() => parseWardrobe(text), [text])
}
