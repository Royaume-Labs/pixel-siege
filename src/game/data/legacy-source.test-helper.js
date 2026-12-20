import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect } from 'vitest'

const LEGACY_URL = new URL(
  '../../../legacy/pixel-siege-3d.html',
  import.meta.url,
)

/** Reads the read-only legacy reference file. */
export function readLegacySource() {
  return readFileSync(fileURLToPath(LEGACY_URL), 'utf8')
}

/**
 * Extracts a plain JS literal from the legacy source, starting right after
 * `declaration` (for example `const WEAPONS=`), and evaluates it.
 * Strings and comments are skipped while matching brackets so a bracket inside
 * a string cannot end the literal early.
 */
export function extractLegacyLiteral(source, declaration) {
  const declarationIndex = source.indexOf(declaration)

  if (declarationIndex === -1) {
    throw new Error(`Legacy declaration not found: ${declaration}`)
  }

  const start = declarationIndex + declaration.length
  const opening = source[start]

  if (opening !== '[' && opening !== '{') {
    throw new Error(`Expected an array or object literal after: ${declaration}`)
  }

  let depth = 0
  let quote = null
  let end = -1

  for (let index = start; index < source.length; index += 1) {
    const char = source[index]

    if (quote) {
      if (char === '\\') {
        index += 1
      } else if (char === quote) {
        quote = null
      }
      continue
    }

    if (char === "'" || char === '"' || char === '`') {
      quote = char
    } else if (char === '/' && source[index + 1] === '/') {
      index = source.indexOf('\n', index)
      if (index === -1) break
    } else if (char === '/' && source[index + 1] === '*') {
      index = source.indexOf('*/', index) + 1
    } else if (char === '[' || char === '{') {
      depth += 1
    } else if (char === ']' || char === '}') {
      depth -= 1
      if (depth === 0) {
        end = index
        break
      }
    }
  }

  if (end === -1) {
    throw new Error(`Unterminated legacy literal: ${declaration}`)
  }

  const literal = source.slice(start, end + 1)
  // The literal only contains numbers, strings, booleans, arrays and objects.
  return new Function(`return (${literal})`)()
}

/** Collapses every whitespace run so code comparisons ignore legacy formatting. */
export function compact(source) {
  return source.replace(/\s+/g, '')
}

/** Asserts that a code fragment exists in the legacy source, ignoring formatting. */
export function expectLegacySnippet(source, snippet) {
  expect(compact(source)).toContain(compact(snippet))
}

/** Asserts that a value, and everything it contains, is frozen. */
export function expectDeeplyFrozen(value, seen = new Set()) {
  if (value === null || typeof value !== 'object' || seen.has(value)) {
    return
  }

  seen.add(value)
  expect(Object.isFrozen(value)).toBe(true)

  for (const key of Object.keys(value)) {
    expectDeeplyFrozen(value[key], seen)
  }
}
