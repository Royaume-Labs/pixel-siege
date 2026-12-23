import { deepFreeze } from '../../../shared/utils/deep-freeze.ts'
import { Collider } from '../collision/collider.ts'

/**
 * Validation and normalization helpers shared by the structure classes.
 *
 * They keep structure configs strict: a malformed config throws an explicit
 * error at construction instead of producing a half-valid instance. Every
 * value copied out of a config is cloned per instance, then frozen when it is
 * read-only data, so two instances built from the same config never share a
 * mutable object.
 */

function isPlainObject(value: null) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

/** Validate a non-empty string and return it. */
export function assertNonEmptyString(value: unknown, label: string) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`${label} must be a non-empty string`)
  }
  return value
}

/** Validate a plain object (literals and null-prototype records only). */
export function assertPlainObject(value: unknown, label: string) {
  if (!isPlainObject(value)) {
    throw new TypeError(`${label} must be a plain object`)
  }
  return value
}

/** Refuse any key of `value` that is not part of the allowed field list. */
export function assertKnownFields(value: { solid?: undefined; kind?: undefined; map?: undefined; min?: any; max?: any; chance?: any; start?: any; length?: any; spacing?: any; edge?: undefined; stop?: undefined; offsetX?: any; offsetZ?: any; size?: any; margin?: any; road?: any; pattern?: any; order?: any; minRadius?: any; count?: any; alongXChance?: undefined; variant?: undefined; scale?: undefined; companion?: undefined; rerollCount?: any; rows?: any; line?: { from: any; to: any; step: any }; placements?: any[]; radius?: any; startAngle?: any; angleStep?: any; source?: any; from?: any; to?: any; step?: any; x?: any; z?: any; width?: undefined; depth?: undefined; inset?: undefined; centerGap?: undefined; theme?: string | undefined }, allowed: string | readonly string[], label: string) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) {
      throw new TypeError(`${label} has an unknown field "${key}"`)
    }
  }
}

/** Validate a finite number and return it. */
export function assertFiniteNumber(value: unknown, label: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label} must be a finite number`)
  }
  return value
}

/** Validate a strictly positive finite number and return it. */
export function assertPositiveNumber(value: number, label: string) {
  assertFiniteNumber(value, label)
  if (value <= 0) {
    throw new RangeError(`${label} must be greater than 0`)
  }
  return value
}

/** Validate a finite number greater than or equal to zero and return it. */
export function assertNonNegativeNumber(value: number, label: string) {
  assertFiniteNumber(value, label)
  if (value < 0) {
    throw new RangeError(`${label} must be greater than or equal to 0`)
  }
  return value
}

/**
 * Validate a bounded finite number: integer-only and optional bounds, the
 * lower bound being inclusive unless `exclusiveMinimum` is set.
 */
export function readBoundedNumber(
  value: unknown,
  label: string,
  { integer = false, minimum = 0, exclusiveMinimum = false } = {},
) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label} must be a finite number`)
  }
  if (integer && !Number.isInteger(value)) {
    throw new TypeError(`${label} must be an integer`)
  }
  const tooSmall = exclusiveMinimum ? value <= minimum : value < minimum
  if (tooSmall) {
    throw new RangeError(
      `${label} must be ${exclusiveMinimum ? 'greater than' : 'at least'} ${minimum}`,
    )
  }
  return value
}

/** Deep clone plain data (primitives, arrays and plain objects). */
export function clonePlainData(value: unknown, label: string) {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'function' || typeof value === 'symbol') {
      throw new TypeError(`${label} must contain plain data only`)
    }
    return value
  }
  if (Array.isArray(value)) {
    return value.map((entry, index) =>
      clonePlainData(entry, `${label}[${index}]`),
    )
  }
  if (!isPlainObject(value)) {
    throw new TypeError(`${label} must contain plain data only`)
  }
  const clone = {}
  for (const [key, entry] of Object.entries(value)) {
    clone[key] = clonePlainData(entry, `${label}.${key}`)
  }
  return clone
}

/** Clone plain data into a deeply frozen read-only value. */
export function readPlainData(value: any, label: string) {
  return deepFreeze(clonePlainData(value, label))
}

/** Read a read-only data record, empty by default. */
export function readRecord(value: object | null | undefined, label: string) {
  if (value === undefined || value === null) return deepFreeze({})
  assertPlainObject(value, label)
  return readPlainData(value, label)
}

/** Read an optional read-only data record, null by default. */
export function readOptionalRecord(value: null | undefined, label: string) {
  if (value === undefined || value === null) return null
  assertPlainObject(value, label)
  return readPlainData(value, label)
}

/** Read a world position `{ x, y, z }`; `y` defaults to 0. */
export function readPosition(value: { x: any; y: any; z: any }, label: string) {
  assertPlainObject(value, label)
  if (!Number.isFinite(value.x) || !Number.isFinite(value.z)) {
    throw new TypeError(`${label} must expose finite x and z coordinates`)
  }
  const y =
    value.y === undefined ? 0 : assertFiniteNumber(value.y, `${label}.y`)
  return Object.freeze({ x: value.x, y, z: value.z })
}

/** Read a rotation around the vertical axis, in radians. */
export function readRotation(value: number | null | undefined, label: string) {
  if (value === undefined || value === null) return 0
  return assertFiniteNumber(value, label)
}

/** Read structure dimensions `{ width, height, depth }`, all positive. */
export function readDimensions(value: { width: any; height: any; depth: any }, label: string) {
  assertPlainObject(value, label)
  return Object.freeze({
    width: assertPositiveNumber(value.width, `${label}.width`),
    height: assertPositiveNumber(value.height, `${label}.height`),
    depth: assertPositiveNumber(value.depth, `${label}.depth`),
  })
}

/** Read a ground footprint `{ width, depth }`, defaulting to dimensions. */
export function readFootprint(value: { width: number; depth: number } | null | undefined, label: string, dimensions: Readonly<{ width: any; height: any; depth: any }>) {
  if (value === undefined || value === null) {
    return Object.freeze({
      width: dimensions.width,
      depth: dimensions.depth,
    })
  }
  assertPlainObject(value, label)
  return Object.freeze({
    width: assertPositiveNumber(value.width, `${label}.width`),
    depth: assertPositiveNumber(value.depth, `${label}.depth`),
  })
}

/** Read an optional visual asset id: a non-empty string, or null. */
export function readAssetId(value: string | null | undefined, label: string) {
  if (value === undefined || value === null) return null
  return assertNonEmptyString(value, label)
}

/** Validate a single collider object and return it. */
export function assertColliderObject(value: object | null, label: string) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`)
  }
  return value
}

/**
 * Read a config collider list into fresh per-instance collider objects. The
 * descriptor is cloned so two instances built from the same config never own
 * the same mutable collider: a plain descriptor becomes a plain clone, and a
 * `Collider` instance becomes an independent `Collider` instance.
 */
export function readConfigColliders(value: any[] | null | undefined, label: string) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) {
    throw new TypeError(`${label} must be an array of colliders`)
  }
  const seen = new Set()
  return value.map((collider, index) => {
    assertColliderObject(collider, `${label}[${index}]`)
    if (seen.has(collider)) {
      throw new Error(`${label} must not contain duplicates`)
    }
    seen.add(collider)
    if (collider instanceof Collider) return collider.clone()
    return clonePlainData(collider, `${label}[${index}]`)
  })
}
