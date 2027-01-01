import { useSyncExternalStore } from "react"

export interface Store<T> {
  get: () => T
  set: (recipe: T | ((current: T) => T)) => void
  subscribe: (listener: () => void) => () => void
  use: () => T
}

const canStore = () => typeof window !== "undefined" && typeof window.localStorage !== "undefined"

export const readJson = <T>(key: string, fallback: T): T => {
  if (!canStore()) return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export const writeJson = (key: string, value: unknown) => {
  if (!canStore()) return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // A full or refused storage keeps the session in memory.
  }
}

export interface StoreOptions {
  key?: string
}

/** A small store outside React: one value, recipes to change it, an optional copy in the browser storage. */
export const createStore = <T>(initial: T, { key }: StoreOptions = {}): Store<T> => {
  let current = key ? readJson<T>(key, initial) : initial
  const listeners = new Set<() => void>()
  const get = () => current
  const set = (recipe: T | ((current: T) => T)) => {
    const next = typeof recipe === "function" ? (recipe as (current: T) => T)(current) : recipe
    if (Object.is(next, current)) return
    current = next
    if (key) writeJson(key, next)
    listeners.forEach((listener) => listener())
  }
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }
  const use = () => useSyncExternalStore(subscribe, get, get)
  return { get, set, subscribe, use }
}
