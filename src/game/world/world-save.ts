import {
  assertNonEmptyString,
  assertPlainObject,
  readBoundedNumber,
} from './structures/structure-config.ts'
import { verifyDefinitionVersion } from './structures/structure-definition.ts'
import { StructureRegistry } from './structures/structure-registry.ts'
import { WORLD_GENERATOR_VERSION, drawPoolFor } from './world-generator.ts'
import { World } from './world.ts'

/**
 * Format number of a world save. Bump it only when the shape of the saved
 * record itself changes, never for a definition change (the definition
 * versions already catch that).
 */
export const WORLD_SAVE_FORMAT = 3

/** Fields a save record may carry. */
const SAVE_FIELDS = Object.freeze([
  'format',
  'seedStr',
  'themeId',
  'generatorVersion',
  'buildingCount',
  'buildingCountSpread',
  'definitionVersions',
  'definitionPool',
])

/** Fields a saved pool entry may carry. */
const POOL_ENTRY_FIELDS = Object.freeze(['id', 'version'])

/**
 * A save is only the description of the generated world, not its runtime
 * state: generation is deterministic, so the seed, the theme, the generator
 * version and settings, the exact versions of the definitions used to build
 * the world and the pool the generator drew from are enough to rebuild the
 * same world (same structures, same ids, same colliders). Runtime state
 * (destroyed structures, collected chests) is not persisted yet.
 *
 * A world save is plain JSON-safe data: `format`, `seedStr`, `themeId`,
 * `generatorVersion`, `buildingCount`, `buildingCountSpread`,
 * `definitionVersions` and `definitionPool`.
 *
 * - `definitionVersions` is the `{ [definitionId]: version }` snapshot of the
 *   definitions the world actually uses (the `definitionId` of its structures).
 *   A definition the world never instantiated is not stored, so changing it
 *   cannot refuse a save that does not depend on it.
 * - `definitionPool` is the ordered draw pool of the saved theme: the
 *   `[{ id, version }]` list of every definition the generator could pick for
 *   that theme, in registration (draw) order (`drawPoolFor()`). The weighted
 *   pick walks that pool in order, so an eligible definition added, removed,
 *   reordered or modified changes the structures a seed produces even when the
 *   saved world never instantiated it. The pool is therefore recorded and
 *   verified as a whole, not just the used definitions.
 * - `generatorVersion` is `WORLD_GENERATOR_VERSION`: the generation algorithm
 *   itself changes what a seed produces, so a save written by another version
 *   is refused.
 * - `buildingCount` and `buildingCountSpread` are the generator settings that
 *   drive the building target (`WorldGenerator.buildingCount` and
 *   `buildingCountSpread`); a world is only rebuilt with the same settings.
 *
 * The rule covers props too: since generator version 4 the pool holds the
 * theme-eligible building and prop definitions (registration order, positive
 * weight), so muting, reordering, adding, removing or modifying a prop
 * definition refuses the save exactly like a building one.
 *
 * Not wired into a game save flow yet: the game has no persistence layer
 * (no storage backend, and `Game` does not own a `World` yet). This module is
 * the save bridge exposed for the persistence task that will plug it in.
 */
function assertSaveRegistry(registry: StructureRegistry | null, label: string) {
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

/**
 * Generator settings recorded by a save. Only a `WorldGenerator` exposes them,
 * and they are part of what determines the generated structures.
 */
function readGeneratorSettings(generator: { buildingCount: any; buildingCountSpread: any } | null | undefined) {
  if (
    generator === null ||
    generator === undefined ||
    typeof generator !== 'object' ||
    typeof generator.buildingCount !== 'number' ||
    typeof generator.buildingCountSpread !== 'number'
  ) {
    throw new TypeError(
      'World save requires a world generator exposing buildingCount and buildingCountSpread',
    )
  }
  return Object.freeze({
    buildingCount: generator.buildingCount,
    buildingCountSpread: generator.buildingCountSpread,
  })
}

function assertKnownSaveFields(save: unknown) {
  for (const key of Object.keys(save)) {
    if (!SAVE_FIELDS.includes(key)) {
      throw new TypeError(`World save has an unknown field "${key}"`)
    }
  }
}

function readSavedVersions(value: { [s: string]: unknown } | ArrayLike<unknown>) {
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
 * Validate the saved draw pool: an ordered list of `{ id, version }` entries
 * with no duplicate id.
 */
function readSavedPool(value: any[]) {
  if (!Array.isArray(value)) {
    throw new TypeError('World save definitionPool must be an array')
  }
  const seen = new Set()
  const entries = value.map((entry, index) => {
    const label = `World save definitionPool[${index}]`
    assertPlainObject(entry, label)
    for (const key of Object.keys(entry)) {
      if (!POOL_ENTRY_FIELDS.includes(key)) {
        throw new TypeError(`${label} has an unknown field "${key}"`)
      }
    }
    const id = assertNonEmptyString(entry.id, `${label} id`)
    const version = assertNonEmptyString(entry.version, `${label} version`)
    if (seen.has(id)) {
      throw new Error(`World save definitionPool lists "${id}" twice`)
    }
    seen.add(id)
    return Object.freeze({ id, version })
  })
  return Object.freeze(entries)
}

/**
 * Collect the definition ids the world actually uses, in order of first
 * appearance among its structures.
 */
function collectUsedDefinitionIds(world: { structures: any }) {
  const used = []
  const seen = new Set()
  for (const structure of world.structures) {
    if (seen.has(structure.definitionId)) continue
    seen.add(structure.definitionId)
    used.push(structure.definitionId)
  }
  return used
}

/**
 * Snapshot the version of every definition the world used. A definition the
 * world contains but the registry does not know is a programming error: the
 * world and the registry passed to the save must be the same pair.
 */
function collectUsedVersions(world: World, registry: StructureRegistry) {
  const versions = registry.versions()
  const usedVersions = {}
  for (const definitionId of collectUsedDefinitionIds(world)) {
    if (!Object.hasOwn(versions, definitionId)) {
      throw new RangeError(
        `World structure definition "${definitionId}" is not registered`,
      )
    }
    usedVersions[definitionId] = versions[definitionId]
  }
  return Object.freeze(usedVersions)
}

/**
 * Snapshot the draw pool of a theme: id + version of every definition the
 * generator can pick, in registration (draw) order.
 */
function collectPoolVersions(registry: StructureRegistry, themeId: string) {
  return Object.freeze(
    drawPoolFor(registry, themeId).map((definition) =>
      Object.freeze({ id: definition.id, version: definition.version }),
    ),
  )
}

/**
 * Write the save of a generated world: its normalized seed, the id of its
 * theme, the version of the definitions the world actually uses and the
 * ordered draw pool of the theme. Those versions are what lets a load detect
 * that a definition the world depends on drifted or vanished since the save
 * was written, and the pool what lets it detect that an eligible definition
 * was added, removed or reordered.
 *
 * @param {import('./world.ts').World} world Generated world to save.
 * @param {import('./structures/structure-registry.ts').StructureRegistry} registry
 *   Registry the world was generated with.
 * @returns {Readonly<object>} Frozen, JSON-safe save record.
 * @throws {Error} When the world was not generated or was disposed.
 */
export function createWorldSave(world: import('./world.ts').World, registry: import('./structures/structure-registry.ts').StructureRegistry): Readonly<object> {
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
  const settings = readGeneratorSettings(world.generator)

  return Object.freeze({
    format: WORLD_SAVE_FORMAT,
    seedStr: world.seedStr,
    themeId: world.theme.id,
    generatorVersion: WORLD_GENERATOR_VERSION,
    buildingCount: settings.buildingCount,
    buildingCountSpread: settings.buildingCountSpread,
    definitionVersions: collectUsedVersions(world, registry),
    definitionPool: collectPoolVersions(registry, world.theme.id),
  })
}

/**
 * Verify the draw pool recorded by a save against the pool the registry
 * offers for the saved theme today. The generator walks that pool in
 * registration order, so the save is refused as soon as an eligible definition
 * was added, removed (or lost its weight), reordered or modified: any of those
 * changes what a seed produces.
 */
function verifyPool(savedPool: any[] | readonly Readonly<{ id: string; version: string }>[], registry: StructureRegistry, themeId: string) {
  const current = drawPoolFor(registry, themeId)
  const currentById = new Map(
    current.map((definition) => [definition.id, definition]),
  )
  const savedIds = savedPool.map((entry: { id: any }) => entry.id)
  const savedSet = new Set(savedIds)

  for (const entry of savedPool) {
    if (currentById.has(entry.id)) continue
    if (registry.get(entry.id) === null) {
      throw new RangeError(
        `Saved pool definition "${entry.id}" is not registered`,
      )
    }
    throw new Error(
      `Definition "${entry.id}" is no longer eligible for theme "${themeId}"`,
    )
  }

  for (const definition of current) {
    if (savedSet.has(definition.id)) continue
    throw new Error(
      `Definition "${definition.id}" is eligible for theme "${themeId}" and was not in the saved pool`,
    )
  }

  const currentIds = current.map((definition) => definition.id)
  if (savedIds.some((id: any, index: string | number) => id !== currentIds[index])) {
    throw new Error(
      `World save pool order changed: save expects [${savedIds.join(', ')}], registry has [${currentIds.join(', ')}]`,
    )
  }

  for (const entry of savedPool) {
    verifyDefinitionVersion(currentById.get(entry.id), entry.version)
  }
  return true
}

/**
 * Read and validate a save against a registry: the format, the seed, the
 * theme id, the generator version, the saved definition versions and the saved
 * draw pool are checked. The load is refused as soon as the save was written
 * by another generator version, as soon as a definition the saved world used
 * changed or is not registered anymore, or as soon as the theme's draw pool
 * differs from the saved one (eligible definition added, removed, reordered or
 * modified), so a world is never regenerated with drifted content or a
 * different draw sequence. Definitions outside the theme's pool are not
 * recorded and therefore never checked.
 *
 * @param {unknown} save Save record produced by `createWorldSave()`.
 * @param {import('./structures/structure-registry.ts').StructureRegistry} registry
 *   Registry the world will be regenerated with.
 * @returns {Readonly<{seedStr: string, themeId: string, definitionVersions: Readonly<Record<string, string>>, definitionPool: readonly {id: string, version: string}[]}>}
 *   Frozen descriptor ready for `world.regenerate()`.
 * @throws {RangeError} On an unsupported format, an unknown theme or a definition not registered anymore.
 * @throws {Error} When a definition changed, or the theme's draw pool changed.
 */
export function readWorldSave(save: unknown, registry: import('./structures/structure-registry.ts').StructureRegistry): Readonly<{ seedStr: string; themeId: string; definitionVersions: Readonly<Record<string, string>>; definitionPool: readonly { id: string; version: string }[] }> {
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
  const generatorVersion = readBoundedNumber(
    save.generatorVersion,
    'World save generatorVersion',
    { integer: true, minimum: 1 },
  )
  if (generatorVersion !== WORLD_GENERATOR_VERSION) {
    throw new RangeError(
      `World save was generated by generator version ${generatorVersion}, current generator is version ${WORLD_GENERATOR_VERSION}`,
    )
  }
  const buildingCount = readBoundedNumber(
    save.buildingCount,
    'World save buildingCount',
    { integer: true, minimum: 0 },
  )
  const buildingCountSpread = readBoundedNumber(
    save.buildingCountSpread,
    'World save buildingCountSpread',
    { integer: true, minimum: 0 },
  )
  const definitionVersions = readSavedVersions(save.definitionVersions)
  const definitionPool = readSavedPool(save.definitionPool)

  registry.verifyVersions(definitionVersions)
  verifyPool(definitionPool, registry, themeId)

  return Object.freeze({
    seedStr,
    themeId,
    generatorVersion,
    buildingCount,
    buildingCountSpread,
    definitionVersions,
    definitionPool,
  })
}

/**
 * The registry passed to a restore is the one the versions are verified
 * against, while the regenerated world is built by the world's own generator.
 * Both have to be the same registry: otherwise a save would be validated with
 * one set of definitions and the world rebuilt with another.
 */
function assertWorldRegistry(world: World, registry: StructureRegistry) {
  const generator = world.generator
  if (
    generator === null ||
    generator === undefined ||
    typeof generator !== 'object' ||
    generator.registry !== registry
  ) {
    throw new Error(
      'World save restore requires the registry the world generator was built with',
    )
  }
}

/**
 * The saved building target settings must match the world generator's own:
 * `buildingCount` and `buildingCountSpread` change the number of buildings a
 * seed produces, so a world is never rebuilt with other settings.
 */
function verifyGeneratorSettings(descriptor: Readonly<{ seedStr: string; themeId: string; definitionVersions: Readonly<Record<string, string>>; definitionPool: readonly { id: string; version: string }[] }>, generator: any) {
  const settings = readGeneratorSettings(generator)
  if (
    descriptor.buildingCount !== settings.buildingCount ||
    descriptor.buildingCountSpread !== settings.buildingCountSpread
  ) {
    throw new Error(
      `World save generator settings changed: save expects buildingCount ${descriptor.buildingCount} / buildingCountSpread ${descriptor.buildingCountSpread}, world generator has buildingCount ${settings.buildingCount} / buildingCountSpread ${settings.buildingCountSpread}`,
    )
  }
  return true
}

/**
 * Load a save into a world: validate it and check the definition versions, the
 * theme's draw pool and the generator settings against the registry and the
 * world's generator, then regenerate the world from the saved seed and theme.
 * The registry must be the one the world's generator was built with, so the
 * definitions verified are the ones used to rebuild the world. A refused save
 * leaves the world untouched, because nothing is regenerated before the checks
 * passed.
 *
 * @param {unknown} save Save record produced by `createWorldSave()`.
 * @param {import('./structures/structure-registry.ts').StructureRegistry} registry
 *   Registry the world is regenerated with.
 * @param {import('./world.ts').World} world World to regenerate.
 * @returns {import('./world.ts').World} The regenerated world, for chaining.
 */
export function restoreWorldFromSave(save: unknown, registry: import('./structures/structure-registry.ts').StructureRegistry, world: import('./world.ts').World): import('./world.ts').World {
  if (world === null || typeof world !== 'object') {
    throw new TypeError('World save restore requires a World instance')
  }
  assertWorldRegistry(world, registry)
  const descriptor = readWorldSave(save, registry)
  verifyGeneratorSettings(descriptor, world.generator)
  return world.regenerate(descriptor.seedStr, { theme: descriptor.themeId })
}
