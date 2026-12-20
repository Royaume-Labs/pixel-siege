import {
  assertNonEmptyString,
  assertPlainObject,
} from './structures/structure-config.js'

/**
 * Format number of a world save. Bump it only when the shape of the saved
 * record itself changes, never for a definition change (the definition
 * versions already catch that).
 */
export const WORLD_SAVE_FORMAT = 1

/** Fields a save record may carry. */
const SAVE_FIELDS = Object.freeze([
  'format',
  'seedStr',
  'themeId',
  'definitionVersions',
])

/**
 * A save is only the description of the generated world, not its runtime
 * state: generation is deterministic, so the seed, the theme and the exact
 * versions of the definitions used to build the world are enough to rebuild
 * the same world (same structures, same ids, same colliders). Runtime state
 * (destroyed structures, collected chests) is not persisted yet.
 *
 * A world save is plain JSON-safe data: `format`, `seedStr`, `themeId` and
 * `definitionVersions`, the `{ [definitionId]: version }` snapshot returned by
 * `registry.versions()` at write time.
 */
function assertSaveRegistry(registry, label) {
  if (
    registry === null ||
    typeof registry !== 'object' ||
    typeof registry.versions !== 'function' ||
    typeof registry.verifyVersions !== 'function'
  ) {
    throw new TypeError(
      `${label} requires a structure registry exposing versions() and verifyVersions()`,
    )
  }
  return registry
}

function assertKnownSaveFields(save) {
  for (const key of Object.keys(save)) {
    if (!SAVE_FIELDS.includes(key)) {
      throw new TypeError(`World save has an unknown field "${key}"`)
    }
  }
}

function readSavedVersions(value) {
  assertPlainObject(value, 'World save definitionVersions')
  const versions = {}
  for (const [definitionId, version] of Object.entries(value)) {
    assertNonEmptyString(definitionId, 'World save definition id')
    versions[definitionId] = assertNonEmptyString(
      version,
      `World save definition version of "${definitionId}"`,
    )
  }
  return Object.freeze(versions)
}

/**
 * Write the save of a generated world: its normalized seed, the id of its
 * theme and the snapshot of every registered definition version. Storing the
 * versions is what lets a load detect that a definition drifted or vanished
 * since the save was written.
 *
 * @param {import('./world.js').World} world Generated world to save.
 * @param {import('./structures/structure-registry.js').StructureRegistry} registry
 *   Registry the world was generated with.
 * @returns {Readonly<object>} Frozen, JSON-safe save record.
 * @throws {Error} When the world was not generated or was disposed.
 */
export function createWorldSave(world, registry) {
  if (world === null || typeof world !== 'object') {
    throw new TypeError('World save requires a World instance')
  }
  if (world.isDisposed) {
    throw new Error('Cannot save a disposed world')
  }
  if (world.isGenerated !== true) {
    throw new Error('Cannot save a world that was never generated')
  }
  assertSaveRegistry(registry, 'World save')

  return Object.freeze({
    format: WORLD_SAVE_FORMAT,
    seedStr: world.seedStr,
    themeId: world.theme.id,
    definitionVersions: registry.versions(),
  })
}

/**
 * Read and validate a save against a registry: the format, the seed, the
 * theme id and every saved definition version are checked. The load is
 * refused as soon as a recorded definition changed or is not registered
 * anymore, so a world is never regenerated with drifted content.
 *
 * @param {unknown} save Save record produced by `createWorldSave()`.
 * @param {import('./structures/structure-registry.js').StructureRegistry} registry
 *   Registry the world will be regenerated with.
 * @returns {Readonly<{seedStr: string, themeId: string, definitionVersions: Readonly<Record<string, string>>}>}
 *   Frozen descriptor ready for `world.regenerate()`.
 * @throws {RangeError} On an unsupported format or a definition not registered anymore.
 * @throws {Error} When a definition changed since the save.
 */
export function readWorldSave(save, registry) {
  assertPlainObject(save, 'World save')
  assertKnownSaveFields(save)
  assertSaveRegistry(registry, 'World save')

  if (save.format !== WORLD_SAVE_FORMAT) {
    throw new RangeError(
      `Unsupported world save format: expected ${WORLD_SAVE_FORMAT}, got ${String(save.format)}`,
    )
  }
  const seedStr = assertNonEmptyString(save.seedStr, 'World save seedStr')
  const themeId = assertNonEmptyString(save.themeId, 'World save themeId')
  const definitionVersions = readSavedVersions(save.definitionVersions)

  registry.verifyVersions(definitionVersions)

  return Object.freeze({ seedStr, themeId, definitionVersions })
}

/**
 * Load a save into a world: validate it and check the definition versions
 * against the registry, then regenerate the world from the saved seed and
 * theme. A refused save leaves the world untouched, because nothing is
 * regenerated before the versions passed.
 *
 * @param {unknown} save Save record produced by `createWorldSave()`.
 * @param {import('./structures/structure-registry.js').StructureRegistry} registry
 *   Registry the world is regenerated with.
 * @param {import('./world.js').World} world World to regenerate.
 * @returns {import('./world.js').World} The regenerated world, for chaining.
 */
export function restoreWorldFromSave(save, registry, world) {
  if (world === null || typeof world !== 'object') {
    throw new TypeError('World save restore requires a World instance')
  }
  const { seedStr, themeId } = readWorldSave(save, registry)
  return world.regenerate(seedStr, { theme: themeId })
}
