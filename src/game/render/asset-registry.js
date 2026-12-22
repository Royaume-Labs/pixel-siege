import { CHARACTER_BODIES } from '../data/character-bodies.js'
import { DEFAULT_HAIR_DYE, HAIR_DYES } from '../data/hair-dyes.js'

/**
 * Asset identifiers used by the rendering layer.
 *
 * Identifiers are stable names, never file paths: the path of each asset is
 * registered on the `AssetManager` separately so gameplay definitions and
 * external files stay decoupled. The actual paths are supplied by the project
 * owner together with the assets.
 */
export const ASSET_IDS = Object.freeze({
  PLAYER_MODEL: 'PLAYER_MODEL',
  CHARACTER_BASE: 'CHARACTER_BASE',
  CHARACTER_BASE_FEMALE: 'CHARACTER_BASE_FEMALE',
  ENEMY_GRUNT: 'ENEMY_GRUNT',
  ENEMY_DRONE: 'ENEMY_DRONE',
  WEAPON_PISTOL: 'WEAPON_PISTOL',
  WEAPON_ROCKET: 'WEAPON_ROCKET',
  ENVIRONMENT_CRATE: 'ENVIRONMENT_CRATE',
  ENVIRONMENT_BARREL: 'ENVIRONMENT_BARREL',
})

/**
 * Kinds of external assets the rendering layer can load.
 */
export const ASSET_TYPES = Object.freeze({
  MODEL: 'model',
  TEXTURE: 'texture',
})

/**
 * Default public directory where external assets are served from.
 */
export const DEFAULT_ASSET_BASE_PATH = '/assets/'

const HAIR_TEXTURE_FOLDERS = Object.freeze({
  male: 'textures/character/character-base',
  female: 'textures/character/character-base-female',
})

/**
 * Hair bitmap asset of each dyed body, `HAIR_DYE_TEXTURES[body][dye]`. The
 * default dye has none: it is embedded in the model.
 */
export const HAIR_DYE_TEXTURES = Object.freeze(
  Object.fromEntries(
    Object.keys(CHARACTER_BODIES).map((body) => [
      body,
      Object.freeze(
        Object.fromEntries(
          Object.keys(HAIR_DYES)
            .filter((dye) => dye !== DEFAULT_HAIR_DYE)
            .map((dye) => [dye, `HAIR_${body}_${dye}`.toUpperCase()]),
        ),
      ),
    ]),
  ),
)

const HAIR_DYE_PATHS = Object.entries(HAIR_DYE_TEXTURES).flatMap(
  ([body, textures]) =>
    Object.entries(textures).map(([dye, id]) => [
      id,
      `${HAIR_TEXTURE_FOLDERS[body]}/hair-${dye}.png`,
    ]),
)

/**
 * Paths of the assets that are present in the repository, relative to the
 * asset base path. They are registered on the `AssetManager` by the
 * composition root (`registerKnownAssets`), never hardcoded in gameplay code.
 */
export const ASSET_PATHS = Object.freeze({
  [ASSET_IDS.CHARACTER_BASE]: 'models/character/character-base.glb',
  [ASSET_IDS.CHARACTER_BASE_FEMALE]:
    'models/character/character-base-female.glb',
  ...Object.fromEntries(HAIR_DYE_PATHS),
})

/** Model of each body of `data/character-bodies.js`. */
export const CHARACTER_BODY_MODELS = Object.freeze({
  male: ASSET_IDS.CHARACTER_BASE,
  female: ASSET_IDS.CHARACTER_BASE_FEMALE,
})

/**
 * Register every known asset path on an asset manager.
 *
 * @param {{ register: (id: string, path: string) => string }} assetManager
 * @returns The asset manager.
 */
export function registerKnownAssets(assetManager) {
  for (const [id, path] of Object.entries(ASSET_PATHS)) {
    if (!assetManager.has(id)) {
      const type = path.endsWith('.png')
        ? ASSET_TYPES.TEXTURE
        : ASSET_TYPES.MODEL
      assetManager.register(id, path, { type })
    }
  }
  return assetManager
}
