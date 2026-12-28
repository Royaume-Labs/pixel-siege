/** What the browser kept, `null` where it refuses to keep anything. */
export function kept(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

export function keep(storage: Storage, key: string, value: string) {
  try {
    storage.setItem(key, value)
  } catch {
    // Nothing kept: the answer lasts the visit.
  }
}
