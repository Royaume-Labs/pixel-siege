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
  CHARACTER_BALACLAVA: 'CHARACTER_BALACLAVA',
  CHARACTER_FACE_MASK: 'CHARACTER_FACE_MASK',
  CHARACTER_TACTICAL_GOGGLES: 'CHARACTER_TACTICAL_GOGGLES',
  CHARACTER_TACTICAL_HEADSET: 'CHARACTER_TACTICAL_HEADSET',
  CHARACTER_SHEMAGH: 'CHARACTER_SHEMAGH',
  CHARACTER_NIGHT_VISION_GOGGLES: 'CHARACTER_NIGHT_VISION_GOGGLES',
  CHARACTER_GAS_MASK: 'CHARACTER_GAS_MASK',
  CHARACTER_MILITARY_HELMET: 'CHARACTER_MILITARY_HELMET',
  CHARACTER_TACTICAL_HELMET: 'CHARACTER_TACTICAL_HELMET',
  CHARACTER_MILITARY_CAP: 'CHARACTER_MILITARY_CAP',
  CHARACTER_BEANIE: 'CHARACTER_BEANIE',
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
  [ASSET_IDS.CHARACTER_BALACLAVA]: 'models/character/balaclava.glb',
  [ASSET_IDS.CHARACTER_FACE_MASK]: 'models/character/face-mask.glb',
  [ASSET_IDS.CHARACTER_TACTICAL_GOGGLES]:
    'models/character/tactical-goggles.glb',
  [ASSET_IDS.CHARACTER_TACTICAL_HEADSET]:
    'models/character/tactical-headset.glb',
  [ASSET_IDS.CHARACTER_SHEMAGH]: 'models/character/shemagh.glb',
  [ASSET_IDS.CHARACTER_NIGHT_VISION_GOGGLES]:
    'models/character/night-vision-goggles.glb',
  [ASSET_IDS.CHARACTER_GAS_MASK]: 'models/character/gas-mask.glb',
  [ASSET_IDS.CHARACTER_MILITARY_HELMET]: 'models/character/military-helmet.glb',
  [ASSET_IDS.CHARACTER_TACTICAL_HELMET]: 'models/character/tactical-helmet.glb',
  [ASSET_IDS.CHARACTER_MILITARY_CAP]: 'models/character/military-cap.glb',
  [ASSET_IDS.CHARACTER_BEANIE]: 'models/character/beanie.glb',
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
