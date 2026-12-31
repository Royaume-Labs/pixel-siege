/** What the browser kept, `null` where it refuses to keep anything. */
export const kept = (storage: Storage, key: string): string | null => {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

export const keep = (storage: Storage, key: string, value: string) => {
  try {
    storage.setItem(key, value)
  } catch {
    // Nothing kept: the answer lasts the visit.
  }
}
