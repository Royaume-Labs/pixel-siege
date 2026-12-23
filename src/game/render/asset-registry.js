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
  WEAPON_SMG: 'WEAPON_SMG',
  WEAPON_RIFLE: 'WEAPON_RIFLE',
  WEAPON_SNIPER: 'WEAPON_SNIPER',
  WEAPON_RAILGUN: 'WEAPON_RAILGUN',
  WEAPON_ROCKET: 'WEAPON_ROCKET',
  WEAPON_FLAMER: 'WEAPON_FLAMER',
  WEAPON_TESLA: 'WEAPON_TESLA',
  WEAPON_AXE: 'WEAPON_AXE',
  WEAPON_DUALS: 'WEAPON_DUALS',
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
  WEAPON_HEAVY_SNIPER_RIFLE: 'WEAPON_HEAVY_SNIPER_RIFLE',
  WEAPON_HIGH_RATE_MACHINE_GUN: 'WEAPON_HIGH_RATE_MACHINE_GUN',
  WEAPON_BELT_FED_MACHINE_GUN: 'WEAPON_BELT_FED_MACHINE_GUN',
  WEAPON_HEAVY_MACHINE_GUN: 'WEAPON_HEAVY_MACHINE_GUN',
  WEAPON_SEMI_AUTOMATIC_PISTOL: 'WEAPON_SEMI_AUTOMATIC_PISTOL',
  WEAPON_COMPACT_PISTOL: 'WEAPON_COMPACT_PISTOL',
  WEAPON_DOUBLE_PISTOL: 'WEAPON_DOUBLE_PISTOL',
  WEAPON_MAGNUM_REVOLVER: 'WEAPON_MAGNUM_REVOLVER',
  WEAPON_ROCKET_LAUNCHER: 'WEAPON_ROCKET_LAUNCHER',
  WEAPON_FLAMETHROWER: 'WEAPON_FLAMETHROWER',
  WEAPON_ENERGY_WEAPON: 'WEAPON_ENERGY_WEAPON',
  WEAPON_MINIGUN: 'WEAPON_MINIGUN',
  WEAPON_KNIFE: 'WEAPON_KNIFE',
  WEAPON_BASEBALL_BAT: 'WEAPON_BASEBALL_BAT',
  WEAPON_EXPLOSIVE_GRENADE_LAUNCHER: 'WEAPON_EXPLOSIVE_GRENADE_LAUNCHER',
  WEAPON_SMOKE_GRENADE: 'WEAPON_SMOKE_GRENADE',
  WEAPON_FLASHBANG: 'WEAPON_FLASHBANG',
  WEAPON_STICKY_BOMB: 'WEAPON_STICKY_BOMB',
  WEAPON_REMOTE_EXPLOSIVE: 'WEAPON_REMOTE_EXPLOSIVE',
  WEAPON_TOILET_PAPER_ROLLER: 'WEAPON_TOILET_PAPER_ROLLER',
  WEAPON_ROTARY_GRENADE_LAUNCHER: 'WEAPON_ROTARY_GRENADE_LAUNCHER',
  WEAPON_MOLOTOV_COCKTAIL: 'WEAPON_MOLOTOV_COCKTAIL',
  WEAPON_SHURIKEN: 'WEAPON_SHURIKEN',
  WEAPON_PLUNGER_LAUNCHER: 'WEAPON_PLUNGER_LAUNCHER',
  WEAPON_WATER_BALLOON_LAUNCHER: 'WEAPON_WATER_BALLOON_LAUNCHER',
  WEAPON_MAGIC_WAND: 'WEAPON_MAGIC_WAND',
  WEAPON_BANANA_LAUNCHER: 'WEAPON_BANANA_LAUNCHER',
  WEAPON_DRAIN_UNCLOGGER_CANNON: 'WEAPON_DRAIN_UNCLOGGER_CANNON',
  WEAPON_KETCHUP_LAUNCHER: 'WEAPON_KETCHUP_LAUNCHER',
  WEAPON_SAUCE_LAUNCHER: 'WEAPON_SAUCE_LAUNCHER',
  WEAPON_CONFETTI_CANNON: 'WEAPON_CONFETTI_CANNON',
  WEAPON_FART_CANNON: 'WEAPON_FART_CANNON',
  WEAPON_SHRINK_RAY_CANNON: 'WEAPON_SHRINK_RAY_CANNON',
  WEAPON_DUCK_LAUNCHER: 'WEAPON_DUCK_LAUNCHER',
  WEAPON_PROPULSION_CANNON: 'WEAPON_PROPULSION_CANNON',
  WEAPON_DISCO_RAY: 'WEAPON_DISCO_RAY',
  WEAPON_SNOWBALL_LAUNCHER: 'WEAPON_SNOWBALL_LAUNCHER',
  WEAPON_FLY_SWATTER: 'WEAPON_FLY_SWATTER',
  WEAPON_BUBBLE_GUN: 'WEAPON_BUBBLE_GUN',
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
  [ASSET_IDS.WEAPON_MAGNUM_REVOLVER]: 'models/weapons/magnum-revolver.glb',
  [ASSET_IDS.WEAPON_PISTOL]: 'models/weapons/pistol.glb',
  [ASSET_IDS.WEAPON_ASSAULT_RIFLE]: 'models/weapons/assault-rifle.glb',
  [ASSET_IDS.WEAPON_HEAVY_ASSAULT_RIFLE]:
    'models/weapons/heavy-assault-rifle.glb',
  [ASSET_IDS.WEAPON_BURST_RIFLE]: 'models/weapons/burst-rifle.glb',
  [ASSET_IDS.WEAPON_BATTLE_RIFLE]: 'models/weapons/battle-rifle.glb',
  [ASSET_IDS.WEAPON_TACTICAL_CARBINE]: 'models/weapons/tactical-carbine.glb',
  [ASSET_IDS.WEAPON_COMPACT_MACHINE_GUN]:
    'models/weapons/compact-machine-gun.glb',
  [ASSET_IDS.WEAPON_HIGH_CAPACITY_MACHINE_GUN]:
    'models/weapons/high-capacity-machine-gun.glb',
  [ASSET_IDS.WEAPON_HIGH_RATE_MACHINE_GUN]:
    'models/weapons/high-rate-machine-gun.glb',
  [ASSET_IDS.WEAPON_BELT_FED_MACHINE_GUN]:
    'models/weapons/belt-fed-machine-gun.glb',
  [ASSET_IDS.WEAPON_HEAVY_MACHINE_GUN]: 'models/weapons/heavy-machine-gun.glb',
  [ASSET_IDS.WEAPON_SUPPRESSED_MACHINE_GUN]:
    'models/weapons/suppressed-machine-gun.glb',
  [ASSET_IDS.WEAPON_SHOTGUN]: 'models/weapons/shotgun.glb',
  [ASSET_IDS.WEAPON_DOUBLE_BARREL_SHOTGUN]:
    'models/weapons/double-barrel-shotgun.glb',
  [ASSET_IDS.WEAPON_SEMI_AUTOMATIC_SHOTGUN]:
    'models/weapons/semi-automatic-shotgun.glb',
  [ASSET_IDS.WEAPON_AUTOMATIC_SHOTGUN]: 'models/weapons/automatic-shotgun.glb',
  [ASSET_IDS.WEAPON_SEMI_AUTOMATIC_SNIPER_RIFLE]:
    'models/weapons/semi-automatic-sniper-rifle.glb',
  [ASSET_IDS.WEAPON_BOLT_ACTION_RIFLE]: 'models/weapons/bolt-action-rifle.glb',
  [ASSET_IDS.WEAPON_ANTI_MATERIEL_RIFLE]:
    'models/weapons/anti-materiel-rifle.glb',
  [ASSET_IDS.WEAPON_HEAVY_SNIPER_RIFLE]:
    'models/weapons/heavy-sniper-rifle.glb',
  [ASSET_IDS.WEAPON_SEMI_AUTOMATIC_PISTOL]:
    'models/weapons/semi-automatic-pistol.glb',
  [ASSET_IDS.WEAPON_COMPACT_PISTOL]: 'models/weapons/compact-pistol.glb',
  [ASSET_IDS.WEAPON_DOUBLE_PISTOL]: 'models/weapons/double-pistol.glb',
  [ASSET_IDS.WEAPON_ROCKET_LAUNCHER]: 'models/weapons/rocket-launcher.glb',
  [ASSET_IDS.WEAPON_FLAMETHROWER]: 'models/weapons/flamethrower.glb',
  [ASSET_IDS.WEAPON_ENERGY_WEAPON]: 'models/weapons/energy-weapon.glb',
  [ASSET_IDS.WEAPON_MINIGUN]: 'models/weapons/minigun.glb',
  [ASSET_IDS.WEAPON_KNIFE]: 'models/weapons/knife.glb',
  [ASSET_IDS.WEAPON_BASEBALL_BAT]: 'models/weapons/baseball-bat.glb',
  [ASSET_IDS.WEAPON_EXPLOSIVE_GRENADE_LAUNCHER]:
    'models/weapons/explosive-grenade-launcher.glb',
  [ASSET_IDS.WEAPON_SMOKE_GRENADE]: 'models/weapons/smoke-grenade.glb',
  [ASSET_IDS.WEAPON_FLASHBANG]: 'models/weapons/flashbang.glb',
  [ASSET_IDS.WEAPON_STICKY_BOMB]: 'models/weapons/sticky-bomb.glb',
  [ASSET_IDS.WEAPON_REMOTE_EXPLOSIVE]: 'models/weapons/remote-explosive.glb',
  [ASSET_IDS.WEAPON_TOILET_PAPER_ROLLER]:
    'models/weapons/toilet-paper-roller.glb',
  [ASSET_IDS.WEAPON_ROTARY_GRENADE_LAUNCHER]:
    'models/weapons/rotary-grenade-launcher.glb',
  [ASSET_IDS.WEAPON_MOLOTOV_COCKTAIL]: 'models/weapons/molotov-cocktail.glb',
  [ASSET_IDS.WEAPON_SHURIKEN]: 'models/weapons/shuriken.glb',
  [ASSET_IDS.WEAPON_PLUNGER_LAUNCHER]: 'models/weapons/plunger-launcher.glb',
  [ASSET_IDS.WEAPON_WATER_BALLOON_LAUNCHER]:
    'models/weapons/water-balloon-launcher.glb',
  [ASSET_IDS.WEAPON_MAGIC_WAND]: 'models/weapons/magic-wand.glb',
  [ASSET_IDS.WEAPON_BANANA_LAUNCHER]: 'models/weapons/banana-launcher.glb',
  [ASSET_IDS.WEAPON_DRAIN_UNCLOGGER_CANNON]:
    'models/weapons/drain-unclogger-cannon.glb',
  [ASSET_IDS.WEAPON_KETCHUP_LAUNCHER]: 'models/weapons/ketchup-launcher.glb',
  [ASSET_IDS.WEAPON_SAUCE_LAUNCHER]: 'models/weapons/sauce-launcher.glb',
  [ASSET_IDS.WEAPON_CONFETTI_CANNON]: 'models/weapons/confetti-cannon.glb',
  [ASSET_IDS.WEAPON_FART_CANNON]: 'models/weapons/fart-cannon.glb',
  [ASSET_IDS.WEAPON_SHRINK_RAY_CANNON]: 'models/weapons/shrink-ray-cannon.glb',
  [ASSET_IDS.WEAPON_DUCK_LAUNCHER]: 'models/weapons/duck-launcher.glb',
  [ASSET_IDS.WEAPON_PROPULSION_CANNON]: 'models/weapons/propulsion-cannon.glb',
  [ASSET_IDS.WEAPON_DISCO_RAY]: 'models/weapons/disco-ray.glb',
  [ASSET_IDS.WEAPON_SNOWBALL_LAUNCHER]: 'models/weapons/snowball-launcher.glb',
  [ASSET_IDS.WEAPON_FLY_SWATTER]: 'models/weapons/fly-swatter.glb',
  [ASSET_IDS.WEAPON_BUBBLE_GUN]: 'models/weapons/bubble-gun.glb',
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
