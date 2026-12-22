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
  WEAPON_ASSAULT_RIFLE: 'WEAPON_ASSAULT_RIFLE',
  WEAPON_HEAVY_ASSAULT_RIFLE: 'WEAPON_HEAVY_ASSAULT_RIFLE',
  WEAPON_BURST_RIFLE: 'WEAPON_BURST_RIFLE',
  WEAPON_BATTLE_RIFLE: 'WEAPON_BATTLE_RIFLE',
  WEAPON_TACTICAL_CARBINE: 'WEAPON_TACTICAL_CARBINE',
  WEAPON_COMPACT_MACHINE_GUN: 'WEAPON_COMPACT_MACHINE_GUN',
  WEAPON_HIGH_CAPACITY_MACHINE_GUN: 'WEAPON_HIGH_CAPACITY_MACHINE_GUN',
  WEAPON_SUPPRESSED_MACHINE_GUN: 'WEAPON_SUPPRESSED_MACHINE_GUN',
  WEAPON_SHOTGUN: 'WEAPON_SHOTGUN',
  WEAPON_DOUBLE_BARREL_SHOTGUN: 'WEAPON_DOUBLE_BARREL_SHOTGUN',
  WEAPON_SEMI_AUTOMATIC_SHOTGUN: 'WEAPON_SEMI_AUTOMATIC_SHOTGUN',
  WEAPON_AUTOMATIC_SHOTGUN: 'WEAPON_AUTOMATIC_SHOTGUN',
  WEAPON_SEMI_AUTOMATIC_SNIPER_RIFLE: 'WEAPON_SEMI_AUTOMATIC_SNIPER_RIFLE',
  WEAPON_BOLT_ACTION_RIFLE: 'WEAPON_BOLT_ACTION_RIFLE',
  WEAPON_ANTI_MATERIEL_RIFLE: 'WEAPON_ANTI_MATERIEL_RIFLE',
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
