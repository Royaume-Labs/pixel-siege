/*
 * Checks of what a browser sends: each says whether a value has the shape the
 * game expects, so that nothing else is kept nor trusted.
 */

export type Check = (value: unknown) => boolean

/** A finite number, negative or not. */
export const isNumber: Check = (value) => typeof value === 'number' && Number.isFinite(value)

/** A whole number, positive or zero: a count, an index, the state of a stream. */
export const isCount: Check = (value) => typeof value === 'number' && Number.isInteger(value) && value >= 0

/** A finite number, positive or zero: a duration, a health, a distance from zero. */
export const isAmount: Check = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0

export const isBoolean: Check = (value) => typeof value === 'boolean'

/** A text of at most `max` characters; not empty unless `empty` says so. */
export const isText =
  (max: number, empty = true): Check =>
  (value) =>
    typeof value === 'string' && value.length <= max && (empty || value.length > 0)

/** One of these texts. */
export const isOneOf =
  (...texts: readonly string[]): Check =>
  (value) =>
    texts.includes(value as string)

/** `null`, or what `check` accepts. */
export const nullable =
  (check: Check): Check =>
  (value) =>
    value === null || check(value)

/** A list of at most `max` entries, each as `entry` says. */
export const isList =
  (max: number, entry: Check): Check =>
  (value) =>
    Array.isArray(value) && value.length <= max && value.every(entry)

/** An object of at most `max` keys, none longer than `keyMax`, whose values are all as `check` says. */
export const isRecord =
  (max: number, keyMax: number, check: Check): Check =>
  (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false

    const entries = Object.entries(value)
    return entries.length <= max && entries.every(([key, entry]) => key.length <= keyMax && check(entry))
  }

/**
 * An object with every field of `checks`; those of `optional` may be absent.
 * A field that is there is checked all the same.
 */
export const isShape =
  (checks: Readonly<Record<string, Check>>, optional: readonly string[] = []): Check =>
  (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false

    const object = value as Record<string, unknown>
    return Object.entries(checks).every(([key, check]) => (optional.includes(key) && object[key] === undefined) || check(object[key]))
  }
