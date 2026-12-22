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

/**
 * Paths of the assets that are present in the repository, relative to the
 * asset base path. They are registered on the `AssetManager` by the
 * composition root (`registerKnownAssets`), never hardcoded in gameplay code.
 */
export const ASSET_PATHS = Object.freeze({
  [ASSET_IDS.CHARACTER_BASE]: 'models/character/character-base.glb',
})

/**
 * Model of each body of `data/character-bodies.js`. The female model is not
 * made yet, so that body shows the shared one: when it lands, add its asset id
 * and path above and point `female` to it here.
 */
export const CHARACTER_BODY_MODELS = Object.freeze({
  male: ASSET_IDS.CHARACTER_BASE,
  female: ASSET_IDS.CHARACTER_BASE,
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
      assetManager.register(id, path)
    }
  }
  return assetManager
}
