function freeze(value: { [x: string]: any } | null, seen: WeakSet<WeakKey>) {
  if (value === null || typeof value !== 'object' || seen.has(value)) {
    return value
  }

  seen.add(value)

  for (const key of Object.keys(value)) {
    freeze(value[key], seen)
  }

  return Object.freeze(value)
}

/**
 * Recursively freezes an object or array and returns it.
 * Plain objects and arrays are frozen in place, nested values first, so a
 * definition table cannot be mutated at any depth.
 */
export function deepFreeze(value: string | number | any[] | null | undefined) {
  if (value === null || typeof value !== 'object') {
    return value
  }

  return freeze(value, new WeakSet())
}
