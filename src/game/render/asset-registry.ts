import { KINGDOM_ARMS } from '../data/kingdom-arms.ts'
import { CHARACTER_BODIES } from '../data/character-bodies.ts'
import { CHARACTER_EQUIPMENT } from '../data/character-equipment.ts'
import { WARDROBE_COLLECTIONS } from '../data/wardrobe.ts'
import { DEFAULT_HAIR_DYE, HAIR_DYES } from '../data/hair-dyes.ts'

/** Asset of the pieces of one collection of the wardrobe. */
export const wardrobeAssetId = (file: string) => `WARDROBE_${file}`

/** Models of the arms of the kingdom: the arms, the clips and each weapon. */
const ARMS_PATHS = [
  ['ARMS_FPS', 'fps-arms'],
  ['ARMS_SOLDIER_CLIPS', 'soldier-clips'],
  ...Object.values(KINGDOM_ARMS).map(({ model }) => [
    `ARMS_${model.toUpperCase()}`,
    model,
  ]),
].map(([id, file]) => [id!, `models/arms/${file}.glb`] as const)

/**
 * Asset identifiers used by the rendering layer.
 *
 * Identifiers are stable names, never file paths: the path of each asset is
 * registered on the `AssetManager` separately so gameplay definitions and
 * external files stay decoupled. The actual paths are supplied by the project
 * owner together with the assets.
 */
export const ASSET_IDS = Object.freeze({
  ...Object.fromEntries(CHARACTER_EQUIPMENT.map((e) => [e.assetId, e.assetId])),
  ...Object.fromEntries(
    CHARACTER_EQUIPMENT.filter((e) => e.femaleModel).map((e) => [
      `${e.assetId}_FEMALE`,
      `${e.assetId}_FEMALE`,
    ]),
  ),
  ARMS_FPS: 'ARMS_FPS',
  ARMS_SOLDIER_CLIPS: 'ARMS_SOLDIER_CLIPS',
  ...Object.fromEntries(ARMS_PATHS.map(([id]) => [id, id])),
  DROP_HELICOPTER_INTERIOR: 'DROP_HELICOPTER_INTERIOR',
  DROP_HELICOPTER_EXTERIOR: 'DROP_HELICOPTER_EXTERIOR',
  DROP_CARGO_INTERIOR: 'DROP_CARGO_INTERIOR',
  DROP_CARGO_EXTERIOR: 'DROP_CARGO_EXTERIOR',
  DROP_PARACHUTE: 'DROP_PARACHUTE',
  DROP_PARACHUTE_PACK: 'DROP_PARACHUTE_PACK',
  DROP_NIGHT_VISION_GOGGLES: 'DROP_NIGHT_VISION_GOGGLES',
  DROP_FLARE: 'DROP_FLARE',
  PLAYER_MODEL: 'PLAYER_MODEL',
  PLAYER_SOLDIER: 'PLAYER_SOLDIER',
  CHARACTER_BASE: 'CHARACTER_BASE',
  CHARACTER_BASE_FEMALE: 'CHARACTER_BASE_FEMALE',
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
  WEAPON_TOILET_PAPER_LAUNCHER: 'WEAPON_TOILET_PAPER_LAUNCHER',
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
      `${HAIR_TEXTURE_FOLDERS[body as keyof typeof HAIR_TEXTURE_FOLDERS]}/hair-${dye}.png`,
    ]),
)

/** Camouflage bitmaps of the equipment that has texture variants. */
const CAMO_PATHS = CHARACTER_EQUIPMENT.flatMap(({ id, variants }) =>
  variants.map((variant) => [
    `CAMO_${id}_${variant.id}`,
    `textures/character/${id}/${Object.values(variant.textures)[0]}`,
  ]),
)

/**
 * Paths of the assets that are present in the repository, relative to the
 * asset base path. They are registered on the `AssetManager` by the
 * composition root (`registerKnownAssets`), never hardcoded in gameplay code.
 */
export const ASSET_PATHS = Object.freeze({
  ...Object.fromEntries(CHARACTER_EQUIPMENT.map((e) => [e.assetId, e.model])),
  ...Object.fromEntries(
    CHARACTER_EQUIPMENT.filter((e) => e.femaleModel).map((e) => [
      `${e.assetId}_FEMALE`,
      e.femaleModel,
    ]),
  ),
  [ASSET_IDS.PLAYER_SOLDIER]: 'models/character/player-soldier.glb',
  ...Object.fromEntries(ARMS_PATHS),
  ...Object.fromEntries(
    WARDROBE_COLLECTIONS.map(({ file }) => [
      wardrobeAssetId(file),
      `models/wardrobe/${file}.glb`,
    ]),
  ),
  [ASSET_IDS.DROP_HELICOPTER_INTERIOR]:
    'models/cinematic/helicopter-interior.glb',
  [ASSET_IDS.DROP_HELICOPTER_EXTERIOR]:
    'models/cinematic/helicopter-exterior.glb',
  [ASSET_IDS.DROP_CARGO_INTERIOR]: 'models/cinematic/cargo-interior.glb',
  [ASSET_IDS.DROP_CARGO_EXTERIOR]: 'models/cinematic/cargo-exterior.glb',
  [ASSET_IDS.DROP_PARACHUTE]: 'models/cinematic/parachute.glb',
  [ASSET_IDS.DROP_PARACHUTE_PACK]: 'models/cinematic/parachute-pack.glb',
  [ASSET_IDS.DROP_NIGHT_VISION_GOGGLES]:
    'models/cinematic/night-vision-goggles.glb',
  [ASSET_IDS.DROP_FLARE]: 'models/cinematic/flare.glb',
  [ASSET_IDS.CHARACTER_BASE]: 'models/character/character-base.glb',
  [ASSET_IDS.CHARACTER_BASE_FEMALE]:
    'models/character/character-base-female.glb',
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
  [ASSET_IDS.WEAPON_TOILET_PAPER_LAUNCHER]:
    'models/weapons/toilet-paper-launcher.glb',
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
  ...Object.fromEntries(HAIR_DYE_PATHS),
  ...Object.fromEntries(CAMO_PATHS),
})

/** Model of each body of `data/character-bodies.ts`. */
export const CHARACTER_BODY_MODELS = Object.freeze({
  male: ASSET_IDS.CHARACTER_BASE,
  female: ASSET_IDS.CHARACTER_BASE_FEMALE,
})

/** The part of `AssetManager` the registration needs. */
export interface AssetRegistry {
  has(id: string): boolean
  register(id: string, path: string, options?: { type?: string }): string
}

/**
 * Register every known asset path on an asset manager.
 *
 * @returns The asset manager.
 */
export function registerKnownAssets<Registry extends AssetRegistry>(
  assetManager: Registry,
) {
  for (const [id, path] of Object.entries(
    ASSET_PATHS as Record<string, string>,
  )) {
    if (!assetManager.has(id)) {
      const type = path.endsWith('.png')
        ? ASSET_TYPES.TEXTURE
        : ASSET_TYPES.MODEL
      assetManager.register(id, path, { type })
    }
  }
  return assetManager
}
