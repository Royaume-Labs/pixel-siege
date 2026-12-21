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
  ENEMY_GRUNT: 'ENEMY_GRUNT',
  ENEMY_DRONE: 'ENEMY_DRONE',
  WEAPON_PISTOL: 'WEAPON_PISTOL',
  WEAPON_ROCKET: 'WEAPON_ROCKET',
  WEAPON_ASSAULT_RIFLE: 'WEAPON_ASSAULT_RIFLE',
  WEAPON_HEAVY_ASSAULT_RIFLE: 'WEAPON_HEAVY_ASSAULT_RIFLE',
  WEAPON_BURST_RIFLE: 'WEAPON_BURST_RIFLE',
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
