/**
 * Recursively freezes an object or array and returns it.
 * Plain objects and arrays are frozen in place, nested values first, so a
 * definition table cannot be mutated at any depth.
 */
export function deepFreeze(value) {
  if (value === null || typeof value !== 'object') {
    return value
  }

  for (const key of Object.keys(value)) {
    deepFreeze(value[key])
  }

  return Object.freeze(value)
}
