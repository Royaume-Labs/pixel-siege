import type { GameEventName } from '../../shared/types/events.ts'
import type * as THREE from 'three'
import type { Enemy } from '../entities/enemy/enemy.ts'
import { ZOMBIES } from '../data/zombies/index.ts'
import { BASE_ZOMBIE } from '../data/zombies/spawn-rules.ts'
import { kitOf, sentKit } from '../systems/multiplayer/kit.ts'
import {
  captureRun,
  parkedPlayer,
  placePlayer,
  restoreRun,
  type Checkpoint,
  type CheckpointRun,
  type Parked,
} from '../systems/multiplayer/checkpoint.ts'
import {
  CORE_EVENTS,
  GAME_STATES,
  HUD_INTERVAL,
  RESPAWN_SECONDS,
} from './constants.ts'
import type { GameState } from './constants.ts'
import type { HudUpdate } from '../../shared/types/hud.ts'
import type { Settings } from '../../shared/types/settings.ts'
import { DEFAULT_SETTINGS } from '../../shared/constants/settings.ts'
import { EventBus } from './event-bus.ts'
import {
  ACTOR_EVENTS,
  type ActorHitEvent,
  type ActorKilledEvent,
} from '../entities/actor.ts'
import { GameLoop } from './game-loop.ts'
import { hashSeed, SeededRandom } from './rng.ts'
import {
  DIFFICULTIES,
  type DifficultyDefinition,
  type DifficultyId,
} from '../data/difficulties.ts'
import { AIM_ZOOM, WEAPON_MODELS } from '../data/weapon-models.ts'
import { isInPlay, KINGDOM_ARMS, type ScopeKind } from '../data/kingdom-arms.ts'
import { reloadSteps, type ArmAnimator } from '../render/arm-clips.ts'
import { WEAPONS } from '../data/weapons.ts'
import { resolveDamageAttacker, type DamageSource } from '../weapons/damage.ts'
import { Player, SECOND_WINDS } from '../entities/player/player.ts'
import { SIDEARMS } from '../data/sidearms.ts'
import { MAIN_SLOT, SIDE_SLOT } from '../components/player/weaponry.ts'
import {
  PLAYER_DIMENSIONS,
  PLAYER_EVENTS,
  PLAYER_VIEWS,
} from '../entities/player/player-state.ts'
import { createWeaponRegistry } from '../weapons/weapon-arsenal.ts'
import { WEAPON_EVENTS } from '../weapons/weapon-events.ts'
import { CameraController } from '../systems/camera/camera-controller.ts'
import type { ControllableCamera } from '../systems/camera/camera-controller.ts'
import { ENEMY_EVENTS, EnemySystem } from '../systems/enemies/enemy-system.ts'
import {
  LOOT_EVENTS,
  LootSystem,
  type Chest,
} from '../systems/progression/loot-system.ts'
import { WAVES } from '../data/waves.ts'
import { MACHINES, VENDING } from '../data/vending.ts'
import {
  MEDKIT_HEAL,
  STATION,
  STATIONS,
  SUPPLIES,
  TUNE_LEVELS,
  TUNES,
  tuneFactor,
  type SupplyKind,
  type Tunes,
  type TuneStat,
} from '../data/stations.ts'
import {
  StationSystem,
  type Station,
} from '../systems/progression/station-system.ts'
import { StationView } from '../render/station-view.ts'
import { GrenadeArcView } from '../render/grenade-arc-view.ts'
import { ExplosionView } from '../render/explosion-view.ts'
import type {
  SavedBlast,
  SavedGame,
  SavedKit,
} from '../../shared/types/saved-game.ts'
import { RubbleView } from '../render/rubble-view.ts'
import { BOXES } from '../render/surfaces.ts'
import { WEAPON_MODES } from '../data/weapon-modes.ts'
import { PlayerTag, TAG_HEIGHT } from '../render/player-tag.ts'
import { ZombieShotsView } from '../render/zombie-shots-view.ts'
import { ProjectileView } from '../render/projectile-view.ts'
import {
  VendingSystem,
  type Machine,
} from '../systems/progression/vending-system.ts'
import type { PaymentResult, Wallet } from '../../shared/types/wallet.ts'
import type { RewardContext } from '../systems/progression/rewards.ts'
import type { SupplyContent } from '../../shared/types/saved-game.ts'
import {
  SupplyOrders,
  type Delivery,
} from '../systems/progression/supply-orders.ts'
import { RARITIES } from '../data/rarities.ts'
import {
  rerollPrice,
  supplyPrice,
  tunePrice,
  upgradePrice,
  waveReward,
  weaponPrice,
} from '../data/pricing.ts'
import { DeliveryView } from '../render/delivery-view.ts'
import { MODS, type ModDefinition } from '../data/mods.ts'
import type {
  HudAnnouncement,
  HudBoss,
  HudProgress,
  HudStation,
  HudTune,
  StationOrder,
} from '../../shared/types/hud.ts'
import { BOSS } from '../data/boss.ts'
import { KingZombie } from '../entities/enemy/zombies/index.ts'
import { MEGA_BOSSES, MEGA_BOSS_TUNING } from '../data/mega-bosses.ts'
import { SPAWN_DURATIONS, spawnStyleOf } from '../data/spawn-styles.ts'
import {
  BOSS_STAGE_CHANGED,
  MegaBoss,
  type BossStageEvent,
} from '../entities/enemy/mega-boss.ts'
import { BossAuraView, type AuraSource } from '../render/boss-aura-view.ts'
import {
  PROGRESSION_EVENTS,
  ProgressionSystem,
  megaBossOf,
} from '../systems/progression/progression-system.ts'
import { CombatSystem } from '../systems/combat/combat-system.ts'
import { GrenadeHand } from '../systems/combat/grenade-hand.ts'
import { ExplosionSystem } from '../systems/combat/explosion-system.ts'
import { ProjectileSystem } from '../systems/combat/projectile-system.ts'
import { StatusEffectSystem } from '../systems/combat/status-effect-system.ts'
import { INPUT_ACTIONS } from '../systems/input/input-bindings.ts'
import { INPUT_EVENTS, InputSystem } from '../systems/input/input-system.ts'
import { PlayerInteractionSystem } from '../systems/player/player-interaction-system.ts'
import { PlayerMovementSystem } from '../systems/player/player-movement-system.ts'
import { PlayerPhysicsSystem } from '../systems/player/player-physics-system.ts'
import {
  DESTRUCTION_EVENTS,
  DestructionSystem,
  directionOf,
} from '../systems/destruction-system.ts'
import { AudioSystem, type Scene } from '../systems/audio/audio-system.ts'
import type { MusicId } from '../data/music.ts'
import {
  groundAt,
  materialOfKind,
  materialUnder,
} from '../systems/audio/surfaces.ts'
import {
  Synth,
  type AudioMix,
  type SoundOutput,
} from '../systems/audio/synth.ts'
import { MissileSystem } from '../systems/missile-system.ts'
import { GroundWeaponSystem } from '../systems/ground-weapon-system.ts'
import { GroundWeaponsView } from '../render/ground-weapons-view.ts'
import { minimapAround, minimapPoints } from '../world/hud-minimap.ts'
import { TrainSystem } from '../systems/train-system.ts'
import { trainState } from '../world/scenario/train.ts'
import { AssetManager } from '../render/asset-manager.ts'
import { ASSET_TYPES, registerKnownAssets } from '../render/asset-registry.ts'
import { CameraManager } from '../render/camera-manager.ts'
import { createTextureLoader } from '../render/character-view.ts'
import { SoldierView } from '../render/soldier-view.ts'
import { DROP_HEAD_TURN, DropView } from '../render/drop-view.ts'
import { PLAYER_LOOK } from '../entities/player/player-state.ts'
import { DropSystem } from '../systems/drop/drop-system.ts'
import { BRIEFING, DROP } from '../data/drop.ts'
import type { SkinLoadout } from '../data/skins.ts'
import { createHandsPreview } from '../render/hands-preview.ts'
import { createWardrobePreview } from '../render/wardrobe-preview.ts'
import { wearableLook, type SoldierLook } from '../data/wardrobe.ts'
import { validateEquipmentList } from '../data/character-equipment.ts'
import { ModelFactory } from '../render/model-factory.ts'
import { ModelLoader, type GltfResource } from '../render/model-loader.ts'
import { Renderer } from '../render/renderer.ts'
import { SceneManager } from '../render/scene-manager.ts'
import { DestructionView } from '../render/destruction-view.ts'
import {
  createModelSource,
  GLOW,
  planModels,
  WIND,
} from '../render/environment-models.ts'
import { LightsView } from '../render/lights-view.ts'
import { createGuestLink } from '../systems/multiplayer/guest-link.ts'
import { createHostLink } from '../systems/multiplayer/host-link.ts'
import type { Link, LinkContext } from '../systems/multiplayer/context.ts'
import type { Session } from '../net/session.ts'
import type { VoiceScene } from '../../shared/types/voice.ts'
import { LootView, type LootViewSource } from '../render/loot-view.ts'
import { PlaceholderView } from '../render/placeholder-view.ts'
import { EnemyView } from '../render/enemy-view.ts'
import type { Vec3 } from '../weapons/types.ts'
import type { Material } from '../data/sounds.ts'
import { DamageNumbersView } from '../render/damage-numbers-view.ts'
import { ShotEffectsView, type Shot } from '../render/shot-effects-view.ts'
import { DEFAULT_SHOT_EFFECTS, SHOT_EFFECTS } from '../data/shot-effects.ts'
import { STRIKE_AT } from '../render/spawn-effects.ts'
import { MissileView } from '../render/missile-view.ts'
import { KINGDOM_SKY, SkyView } from '../render/sky-view.ts'
import { createTextureSource } from '../render/surfaces.ts'
import { KingdomView } from '../render/kingdom-view.ts'
import { Liberation } from '../render/liberation.ts'
import { WorldView } from '../render/world-view.ts'
import type { ViewAssets, ViewWorld } from '../render/world-view.ts'
import { CELL_SIZE } from '../world/scenario/roads.ts'
import { EffectsView } from '../render/effects-view.ts'
import { atmosphereAt } from '../world/environment/atmosphere.ts'
import { PlayerWeaponView } from '../render/weapon-view.ts'
import { World } from '../world/world.ts'
import type { WeaponRuntime } from '../weapons/weapon-runtime.ts'
import { Collider } from '../world/collision/collider.ts'
import type { WeaponRegistry } from '../weapons/weapon-registry.ts'
import { glassPanes } from '../world/glass-panes.ts'
import { DEFAULT_SEED } from '../world/world-constants.ts'

/**
 * Default weapon runtime flags read by the weapon animation resolver. No
 * combat runtime exists yet: the game owns this object so a future weapon
 * system can set `action`, `aiming` and `sprinting` without touching the
 * rendering layer.
 */
function createWeaponState() {
  return { action: null, aiming: false, sprinting: false }
}

/**
 * State machine transitions of the game. Each transition method only runs
 * from its source state, so a stale UI callback cannot jump to an invalid
 * state.
 */
const TRANSITIONS = Object.freeze({
  startRun: Object.freeze({
    from: GAME_STATES.MENU,
    to: GAME_STATES.PLAYING,
  }),
  pause: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.PAUSED,
  }),
  resume: Object.freeze({
    from: GAME_STATES.PAUSED,
    to: GAME_STATES.PLAYING,
  }),
  abandonRun: Object.freeze({
    from: GAME_STATES.PAUSED,
    to: GAME_STATES.MENU,
  }),
  openMods: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.MODS,
  }),
  closeMods: Object.freeze({
    from: GAME_STATES.MODS,
    to: GAME_STATES.PLAYING,
  }),
  endRun: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.END,
  }),
  openTargeting: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.TARGETING,
  }),
  closeTargeting: Object.freeze({
    from: GAME_STATES.TARGETING,
    to: GAME_STATES.PLAYING,
  }),
  openShop: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.SHOP,
  }),
  closeShop: Object.freeze({
    from: GAME_STATES.SHOP,
    to: GAME_STATES.PLAYING,
  }),
  returnToMenu: Object.freeze({
    from: GAME_STATES.END,
    to: GAME_STATES.MENU,
  }),
})

/** Highest pixel ratio of each quality. */
const QUALITY_PIXEL_RATIO = { high: 1.5, medium: 1, low: 0.6 }
/** Point lights of the town at once: each costs on every pixel. */
const QUALITY_LIGHTS = { high: 12, medium: 8, low: 3 }

/** Camera shake of a shoulder charge breaking a door. */
const DOOR_BREACH_SHAKE = 0.35
/** Seconds the title of a new wave stays, its animation included. */
const ANNOUNCEMENT_SECONDS = 3.5
/** Seconds a HUD message stays. */
const NOTICE_SECONDS = 2.5
const PAYMENT_NOTICES: Readonly<Record<PaymentResult, string>> = {
  paid: 'ACHAT EFFECTUÉ',
  insufficient: 'FONDS INSUFFISANTS',
  'unknown-player': 'COMPTE ROY INTROUVABLE : PASSEZ PAR LE CASINO',
  unavailable: 'PAIEMENT INDISPONIBLE',
}
const CHEST_NOTICES: Readonly<Record<string, string>> = {
  weapon: 'ARME TROUVÉE',
  ammo: 'CAISSE DE MUNITIONS',
  health: 'SOINS',
  shield: 'BOUCLIER RECHARGÉ',
  points: 'POINTS BONUS',
  maxhp: '+20 PV MAX',
}
const HURT_SHAKE = 0.35

/** Picture of an offer: the weapon icon of the HUD, or the item. */
function supplyImage({ type, weaponId }: SupplyContent) {
  return type === 'weapon'
    ? `/assets/models/weapons/previews/icons/${WEAPON_MODELS[weaponId!].model}.png`
    : `/assets/models/loot/previews/item-${type}.png`
}

const bestOf = (measure: (weapon: (typeof WEAPONS)[number]) => number) =>
  Math.max(...WEAPONS.map(measure).filter(Number.isFinite))

const WEAPON_MEASURES = (
  [
    ['Dégâts', (w) => w.dmg * Math.max(1, w.pellets)],
    ['Cadence', (w) => 1 / w.cd],
    ['Chargeur', (w) => w.mag],
    ['Recul', (w) => w.recoil],
    ['Dispersion', (w) => w.spread],
    ['Rechargement', (w) => w.reload],
  ] satisfies [string, (weapon: (typeof WEAPONS)[number]) => number][]
).map(([label, measure]) => ({ label, measure, best: bestOf(measure) }))

/** Bars of the inventory: each characteristic against the whole arsenal. */
function weaponStats(id: string) {
  const weapon = WEAPONS.find((entry) => entry.id === id)!
  return WEAPON_MEASURES.map(({ label, measure, best }) => ({
    label,
    value: Math.min(1, measure(weapon) / best || 0),
  }))
}

/** States in which a session keeps the run going behind a menu. */
/** Seconds of a whole day and night in the kingdom, and where a run starts. */
const DAY_SECONDS = 600
const NIGHT_START = 23
/** The knife of the arrival, carried where the big weapon will go. */
const KNIFE_ID = 'axe'
/** Seconds between two bars of the theme of the jump. */

const SESSION_STATES: ReadonlySet<string> = new Set([
  GAME_STATES.PAUSED,
  GAME_STATES.MODS,
  GAME_STATES.TARGETING,
  GAME_STATES.SHOP,
])

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

const isBoss = (enemy: Enemy): enemy is MegaBoss | KingZombie =>
  enemy instanceof MegaBoss ||
  // Nothing is shown of the king before he stands up.
  (enemy instanceof KingZombie && !enemy.dormant)

/** The box a station stops bodies with. */
function stationBox({ kind, x, y, z, yaw }: Station) {
  const { width, depth, height } = STATIONS[kind]
  const cos = Math.abs(Math.cos(yaw))
  const sin = Math.abs(Math.sin(yaw))
  const halfX = (width * cos + depth * sin) / 2
  const halfZ = (width * sin + depth * cos) / 2
  return {
    minx: x - halfX,
    maxx: x + halfX,
    miny: y,
    maxy: y + height,
    minz: z - halfZ,
    maxz: z + halfZ,
  }
}

function weaponIcon(id: string) {
  const model = KINGDOM_ARMS[id]?.model ?? id
  return `/assets/models/weapons/previews/icons/${model}.png`
}

const weaponName = (id: string) =>
  Object.values(WEAPONS).find((weapon) => weapon.id === id)?.name ?? id

const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

/** Each characteristic of a weapon, now and one level up. */
function hudRarity(index: number) {
  const { name, css } = RARITIES[index]!
  return { name, color: css }
}

function hudTunes(
  weapon: WeaponRuntime,
  mods: readonly string[],
  wave: number,
): HudTune[] {
  const value: Record<TuneStat, (tunes: Tunes) => string> = {
    damage: (tunes) =>
      decimal.format(
        weapon.definition.stats.damage *
          weapon.damageMul *
          tuneFactor(tunes, 'damage'),
      ),
    accuracy: (tunes) =>
      `${Math.round(tuneFactor(tunes, 'accuracy') * 100)} % de dispersion`,
    magazine: (tunes) =>
      weapon.magSize === Infinity
        ? '—'
        : `${weapon.magazine(mods, tunes)} balles`,
    rate: (tunes) =>
      `${Math.round(60 / (weapon.definition.stats.cooldown * tuneFactor(tunes, 'rate')))} T/m`,
    reload: (tunes) =>
      `${decimal.format((weapon.definition.stats.reload || 1) * tuneFactor(tunes, 'reload'))} s`,
  }
  return (Object.keys(TUNES) as TuneStat[]).map((stat) => {
    const level = weapon.tunes[stat] ?? 0
    return {
      stat,
      name: TUNES[stat].name,
      level,
      levels: TUNE_LEVELS,
      price: tunePrice(stat, { id: weapon.id, rarity: weapon.rarityIdx }, wave),
      now: value[stat](weapon.tunes),
      next: value[stat]({
        ...weapon.tunes,
        [stat]: Math.min(TUNE_LEVELS, level + 1),
      }),
    }
  })
}

function describeBoss(boss: MegaBoss | KingZombie | undefined): HudBoss | null {
  if (!boss) return null
  return {
    kind: boss.kind,
    name: boss.definition.label,
    health: Math.ceil(boss.hp),
    maxHealth: Math.ceil(boss.maxHp),
    stage: boss.stage + 1,
    stages:
      boss instanceof KingZombie
        ? BOSS.stages.length
        : MEGA_BOSS_TUNING.stages.length,
    guarded: boss.guardT > 0,
  }
}

/** Frozen time of day or weather, for development. */
type ForcedSky = NonNullable<Parameters<typeof atmosphereAt>[3]>

/** Rendering collaborators; `null` in a headless game. */
interface RenderingDependencies {
  renderer: Renderer | null
  sceneManager: SceneManager | null
  cameraManager: CameraManager | null
  assetManager: AssetManager | null
  modelFactory: ModelFactory | null
}

/** Which collaborators the game built itself, and therefore disposes. */
type Owned = Record<
  keyof RenderingDependencies | 'world' | 'weaponRegistry',
  boolean
>

/** Optional overrides of the game collaborators, used by tests. */
export interface GameOptions extends Partial<RenderingDependencies> {
  eventBus?: EventBus
  loop?: Pick<GameLoop, 'start' | 'stop'> &
    Partial<Pick<GameLoop, 'maxFps' | 'fps'>>
  canvas?: HTMLCanvasElement | null
  width?: number
  height?: number
  pixelRatio?: number
  seed?: string
  loadout?: readonly string[]
  world?: World
  overview?: boolean
  /** `weather` comes straight from the developer URL, hence a plain string. */
  sky?: { hour?: number; weather?: string }
  input?: InputSystem
  physics?: PlayerPhysicsSystem
  interaction?: PlayerInteractionSystem
  cameraController?: CameraController
  camera?: ControllableCamera | null
  weaponRegistry?: WeaponRegistry | null
  /** ROY of the player; machines take run credits without it. */
  wallet?: Wallet
  /** Sound output; the browser synth with a canvas, silence without. */
  sound?: SoundOutput | null
}

/** Body and hair colour of the player of a run. */
export interface RunAppearance {
  body?: string
  hairDye?: string
  /** Weapon ids carried by this run, instead of the game loadout. */
  weapons?: readonly string[]
  difficulty?: DifficultyId
  /** Session the run is played in with others. */
  session?: Session | null
  /** Applied through `setEquipment()`, ignored by `startRun()`. */
  equipment?: readonly string[]
  /** Arrive by air; `skippable` once the player has seen it. */
  drop?: { skippable: boolean } | null
}

/**
 * Game orchestrator and state machine.
 *
 * This is the only core file allowed to wire the other game layers. It owns
 * the lifecycle, the event bus, the loop, the state machine and, when a
 * canvas or rendering dependencies are supplied, the rendering stack (scene,
 * camera, WebGL renderer and asset pipeline) together with the run-scoped
 * player stack started by `startRun()`:
 *
 * - `InputSystem` produces input state and actions;
 * - `Player` holds the logical player state;
 * - `PlayerPhysicsSystem` applies gravity, support, jumps, landings and
 *   collision resolution through the `World` collision API;
 * - `PlayerMovementSystem` turns input into look, view, dash, jump and
 *   horizontal movement;
 * - `CombatSystem` turns input into weapon selection, reloads and shots
 *   through the weapon SDK, spawns projectiles and explosions and applies
 *   damage and status effects;
 * - `ProjectileSystem`, `ExplosionSystem` and `StatusEffectSystem` resolve
 *   projectile impacts, area damage and active status effects;
 * - `PlayerInteractionSystem` dispatches the interact action to registered
 *   handlers;
 * - `CameraController` follows the resulting player transform last;
 * - `SoldierView` mirrors the player on the character rig (when the
 *   rendering stack exists).
 *
 * Without a canvas or renderer the game stays headless, which keeps it
 * runnable in a plain Node test environment.
 */
export class Game {
  /** The arrival of the run: under way, then kept until the run ends. */
  drop: DropSystem | null = null
  dropView: DropView | null = null
  nightVision = false
  /** The interface plays a track of the owner: no theme of our own. */
  ownMusic = false
  #dropLook = { yaw: 0, pitch: 0 }
  #dropLookDelta = { x: 0, y: 0 }
  #dropSkips = new Set<number>()
  #dropSeen = { light: '', stage: '', flare: false, low: false, out: false }
  #dropDone = false
  #wavesDue: { save?: SavedGame } | null = null
  declare events: EventBus
  declare loop: NonNullable<GameOptions['loop']>
  declare state: GameState
  declare time: number
  declare disposed: boolean
  declare display: Readonly<Settings['display']>
  declare renderer: Renderer | null
  declare sceneManager: SceneManager | null
  declare cameraManager: CameraManager | null
  declare assetManager: AssetManager | null
  declare modelFactory: ModelFactory | null
  declare owned: Owned
  declare seed: string
  declare startingWeapons: readonly string[]
  declare overview: boolean
  declare world: World
  declare dropReady: Promise<unknown> | undefined
  declare touch: boolean | undefined
  declare worldView: WorldView | KingdomView | null
  declare assets: ViewAssets | null
  declare forcedSky: NonNullable<GameOptions['sky']>
  declare skyView: SkyView | null
  declare lightsView: LightsView | null
  declare destructionSystem: DestructionSystem | null
  declare destructionView: DestructionView | null
  effectsView: EffectsView | null = null
  #effectsOff: (() => void) | null = null
  declare input: InputSystem
  declare physics: PlayerPhysicsSystem
  declare interaction: PlayerInteractionSystem
  declare missileSystem: MissileSystem | null
  declare missileView: MissileView | null
  declare hudTimer: number
  /** Hits taken by the player in the run. */
  declare hurtCount: number
  damageNumbers: DamageNumbersView | null = null
  shotView: ShotEffectsView | null = null
  /** The same effects for the shots of the other players. */
  remoteShotView: ShotEffectsView | null = null
  declare audio: AudioSystem | null
  declare soundScene: Scene | null
  declare waterTimer: number
  declare sky: ReturnType<typeof atmosphereAt> | null
  declare groundWeapons: GroundWeaponSystem | null
  declare groundWeaponsView: GroundWeaponsView | null
  declare runWeapons: readonly string[]
  /** Reach of the shot fired this frame, `null` without one. */
  declare shotReach: number | null
  declare deadTimer: number
  declare cameraController: CameraController | null
  declare weaponRegistry: WeaponRegistry
  declare rng: SeededRandom | null
  declare player: Player | null
  declare movementSystem: PlayerMovementSystem | null
  declare combatSystem: CombatSystem | null
  declare projectileSystem: ProjectileSystem | null
  /** Rounds of the other players, shown without their damage. */
  declare ghostRounds: ProjectileSystem | null
  declare explosionSystem: ExplosionSystem | null
  declare statusEffectSystem: StatusEffectSystem | null
  declare enemySystem: EnemySystem | null
  declare progression: ProgressionSystem | null
  declare loot: LootSystem | null
  vending: VendingSystem | null = null
  orders: SupplyOrders | null = null
  deliveryView: DeliveryView | null = null
  #wallet: Wallet | undefined
  #paying = false
  projectileView: ProjectileView | null = null
  rubbleView: RubbleView | null = null
  declare placeholderView: PlaceholderView | null
  lootView: LootView | null = null
  chestWeaponsView: GroundWeaponsView | null = null
  declare bossAuraView: BossAuraView | null
  declare enemyView: EnemyView | null
  zombieShots: ZombieShotsView | null = null
  readonly stations = new StationSystem()
  stationView: StationView | null = null
  grenadeArcView: GrenadeArcView | null = null
  explosionView: ExplosionView | null = null
  readonly #grenade = new GrenadeHand()
  /** Weapon the grenade was taken out over; switching puts it away. */
  #grenadeOver: unknown = null
  #lastPhase: string | null = null
  /** Choices of weapons paid for again during the current break. */
  #rerolls = { wave: 0, count: 0 }
  #stationWalls: Collider[] = []
  #liberation = new Liberation()
  declare difficulty: DifficultyDefinition
  declare announcement: (HudAnnouncement & { left: number }) | null
  declare notice: { text: string; left: number } | null
  /** Session of the current run, `null` in solo. */
  declare session: Session | null
  declare link: Link | null
  declare otherViews: Map<Player, SoldierView>
  /** Shots and reloads already shown of each of the others. */
  #handled = new WeakMap<Player, { shots: number; reloads: number }>()
  #playerTags = new Map<Player, PlayerTag>()
  /** Mods were offered while a menu was open. */
  declare pendingMods: boolean
  declare trainSystem: TrainSystem | null
  declare characterView: SoldierView | null
  /** Which of the standing players the camera follows. */
  watching = 0
  declare characterReady: Promise<unknown> | null
  #machines: LootViewSource['machines']
  declare characterLoadError: unknown
  declare equipment: readonly string[]
  declare look: SoldierLook
  skins: SkinLoadout = {}
  declare camo: string
  /** Kits of a resumed game that nobody has taken back yet. */
  #waitingKits: SavedKit[] = []
  /** Players who left the session, by seat. */
  #parked = new Map<number, Parked>()
  #stopTakeOver: (() => void) | null = null
  #savedBlasts: SavedBlast[] = []
  declare weaponView: PlayerWeaponView | null
  declare weaponReady: Promise<unknown> | null
  declare weaponLoadError: unknown
  declare weaponState: ReturnType<typeof createWeaponState>

  /**
   * @param [dependencies] Optional overrides used by tests.
   * @param [dependencies.eventBus]
   * @param [dependencies.loop]
   * @param [dependencies.canvas] Browser canvas; when
   *   provided the game builds the scene, camera, renderer and asset pipeline.
   * @param [dependencies.width]
   * @param [dependencies.height]
   * @param [dependencies.pixelRatio]
   * @param [dependencies.renderer]
   * @param [dependencies.sceneManager]
   * @param [dependencies.cameraManager]
   * @param [dependencies.assetManager]
   * @param [dependencies.modelFactory]
   * @param [dependencies.seed] World seed of the next runs.
   * @param [dependencies.loadout] Weapon ids carried at
   *   the start of a run; the normal difficulty loadout by default.
   * @param [dependencies.world] World instance, with the generator that
   *   builds its map; a flat empty world by default.
   * @param [dependencies.overview] Look at the whole map from above
   *   instead of following the player.
   * @param [dependencies.sky] Freezes
   *   the time of day or the weather.
   * @param [dependencies.input]
   * @param [dependencies.physics]
   * @param [dependencies.interaction]
   * @param [dependencies.cameraController]
   * @param [dependencies.camera] Camera object driven by the camera
   *   controller when no `CameraManager` is supplied.
   * @param [dependencies.weaponRegistry]
   *   Weapon registry; a registry with the 12 legacy weapons is created by
   *   default.
   */
  constructor({
    eventBus,
    loop,
    canvas = null,
    width = 1,
    height = 1,
    pixelRatio,
    renderer = null,
    sceneManager = null,
    cameraManager = null,
    assetManager = null,
    modelFactory = null,
    seed = DEFAULT_SEED,
    loadout = DIFFICULTIES.normal.start,
    world,
    overview = false,
    sky = {},
    input,
    physics,
    interaction,
    cameraController,
    camera = null,
    weaponRegistry = null,
    sound,
    wallet,
  }: GameOptions = {}) {
    this.#wallet = wallet
    this.events = eventBus ?? new EventBus()
    this.loop = loop ?? new GameLoop(this)
    this.state = GAME_STATES.MENU
    this.time = 0
    this.disposed = false
    this.display = DEFAULT_SETTINGS.display

    const output = sound === undefined ? (canvas ? new Synth() : null) : sound
    // Its own stream: the gameplay RNG is never consumed by sound.
    const noise = new SeededRandom(hashSeed('audio'))
    this.audio =
      output &&
      new AudioSystem({
        events: this.events,
        output,
        random: () => noise.next(),
      })
    this.soundScene = null
    this.waterTimer = 0
    this.sky = null

    const stack = createRenderingStack({
      canvas,
      width,
      height,
      pixelRatio,
      renderer,
      sceneManager,
      cameraManager,
      assetManager,
      modelFactory,
    })
    this.renderer = stack.renderer
    this.sceneManager = stack.sceneManager
    this.cameraManager = stack.cameraManager
    this.assetManager = stack.assetManager
    this.modelFactory = stack.modelFactory
    this.owned = stack.owned

    this.seed = seed
    this.startingWeapons = loadout
    this.overview = overview
    this.owned.world = !world
    this.world = world ?? new World()
    this.worldView = null
    /** Environment models and textures, loaded in the browser only. */
    this.assets = null
    if (canvas) {
      const model = createModelSource()
      this.assets = { model, texture: createTextureSource() }
      canvas.addEventListener?.('webglcontextrestored', () => {
        model.restore().catch((error: unknown) => console.warn(error))
      })
    }
    this.forcedSky = sky
    this.skyView = null
    this.lightsView = null
    /** Run-scoped breaking of glass and props. */
    this.destructionSystem = null
    this.destructionView = null

    this.input = input ?? new InputSystem({ eventBus: this.events, canvas })
    this.input.attach?.()

    this.physics =
      physics ??
      new PlayerPhysicsSystem({ world: this.world, events: this.events })
    this.interaction =
      interaction ??
      new PlayerInteractionSystem({
        input: this.input,
        events: this.events,
        world: this.world,
      })

    /** Run-scoped missile launcher, `null` on a map without one. */
    this.missileSystem = null
    this.missileView = null
    this.hudTimer = 0
    this.hurtCount = 0
    this.deadTimer = 0
    this.groundWeapons = null
    this.groundWeaponsView = null
    this.runWeapons = loadout
    this.shotReach = null
    this.interaction.register?.('missile-launcher', {
      // Only the host may launch in a session.
      enabled: ({ player }) =>
        this.link?.role !== 'guest' &&
        this.missileSystem?.phase === 'ready' &&
        this.missileSystem.isNear(player.position),
      interact: () => {
        this.openTargeting()
        return true
      },
    })

    this.interaction.register?.('ground-weapon', {
      enabled: ({ player }) =>
        this.groundWeapons?.nearest(player.position, player.yaw),
      interact: ({ player }) => {
        if (!this.groundWeapons?.pickUp(player)) return false
        this.#announceWeapon()
        return true
      },
    })

    this.cameraController =
      cameraController ??
      (this.cameraManager || camera
        ? new CameraController({
            world: this.world,
            cameraManager: this.cameraManager,
            camera,
          })
        : null)

    /** Weapon definitions and capability registry (lives for the game). */
    this.owned.weaponRegistry = !weaponRegistry
    this.weaponRegistry = weaponRegistry ?? createWeaponRegistry()
    /** Seeded gameplay RNG of the current run, `null` outside a run. */
    this.rng = null

    /** Run-scoped player, `null` outside a run. */
    this.player = null
    /** Run-scoped movement system, `null` outside a run. */
    this.movementSystem = null
    /** Run-scoped combat systems, `null` outside a run. */
    this.combatSystem = null
    this.projectileSystem = null
    this.ghostRounds = null
    this.explosionSystem = null
    this.statusEffectSystem = null
    this.enemySystem = null
    /** Waves, score and mods; waves start with `startWaves()`. */
    this.progression = null
    /** Pickups and chests of the run. */
    this.loot = null
    this.placeholderView = null
    this.lootView = null
    this.chestWeaponsView = null
    this.bossAuraView = null
    this.enemyView = null
    this.session = null
    this.link = null
    this.otherViews = new Map()
    this.pendingMods = false
    this.difficulty = DIFFICULTIES.normal
    this.notice = null
    this.announcement = null
    this.trainSystem = null
    this.characterView = null
    this.characterReady = null
    this.characterLoadError = null
    /** Equipment ids the character wears; kept between runs. */
    this.equipment = []
    this.look = {}
    this.camo = ''
    this.weaponView = null
    this.weaponReady = null
    this.weaponLoadError = null
    this.weaponState = createWeaponState()

    // Legacy: losing the pointer lock during a run opens the pause screen.
    this.events.on(INPUT_EVENTS.POINTER_LOCK_LOST, () => {
      if (this.state === GAME_STATES.PLAYING) this.pause()
    })

    this.events.on(
      PLAYER_EVENTS.DOOR_BREACHED,
      ({
        door,
        direction,
      }: {
        door: Collider
        direction: { x: number; z: number }
      }) => {
        this.worldView?.burstDoor(door, direction)
        this.link?.act({
          type: 'breach',
          ...this.player!.position,
          dx: direction.x,
          dz: direction.z,
        })
        this.cameraController?.addShake(DOOR_BREACH_SHAKE)
      },
    )

    this.events.on(PLAYER_EVENTS.SHIELD_BROKEN, () => {
      this.audio?.play('shield-broken')
      this.hudTimer = 0
    })
    this.events.on(ACTOR_EVENTS.HIT, ({ actor }: ActorHitEvent) => {
      if (actor !== this.player) return
      this.hurtCount += 1
      this.hudTimer = 0
    })
    this.events.on(
      ACTOR_EVENTS.KILLED,
      ({ actor, source }: ActorKilledEvent) => {
        if (actor.type === 'player') return
        if (resolveDamageAttacker(source) !== this.player) return
        const weaponId = (source as DamageSource | null)?.weaponId
        if (weaponId) this.events.emit(CORE_EVENTS.WEAPON_KILL, { weaponId })
      },
    )
    this.events.on(ACTOR_EVENTS.HIT, ({ actor, damage }: ActorHitEvent) => {
      if (actor === this.player || actor.type === 'player') return
      const { x, y, z } = actor.position
      this.damageNumbers?.show(x, y + actor.height, z, damage)
    })
    const report = (event: GameEventName, enemy: { kind: string }) => {
      if (!Object.hasOwn(ZOMBIES, enemy.kind)) return
      const wave = this.progression?.wave || 1
      this.events.emit(event, { kind: enemy.kind, wave })
    }
    this.events.on(ENEMY_EVENTS.SPAWNED, ({ enemy }: { enemy: Enemy }) =>
      report(CORE_EVENTS.ZOMBIE_SEEN, enemy),
    )
    this.events.on(ENEMY_EVENTS.KILLED, ({ enemy }: { enemy: Enemy }) =>
      report(CORE_EVENTS.ZOMBIE_KILLED, enemy),
    )
    this.events.on(ENEMY_EVENTS.PLAYER_HURT, () => {
      this.cameraController?.addShake(HURT_SHAKE)
      this.hudTimer = 0
    })
    // The screens that follow read the last HUD publication.
    this.events.on(PROGRESSION_EVENTS.WAVE_CLEARED, () => {
      this.#publishHud()
      if (this.state === GAME_STATES.PLAYING) this.openMods()
      else this.pendingMods = true
    })
    this.events.on(PROGRESSION_EVENTS.RUN_COMPLETED, () => {
      this.#publishHud()
      this.endRun()
    })
    this.events.on(
      PROGRESSION_EVENTS.WAVE_STARTED,
      ({ wave }: { wave: number }) => {
        this.#reviveForWave()
        const boss = megaBossOf(wave)
        const headline =
          wave >= WAVES.total
            ? 'LE ROI VOUS ATTEND DEVANT LE CHÂTEAU'
            : boss
              ? MEGA_BOSSES[boss].label
              : null
        this.announcement = {
          wave,
          total: WAVES.total,
          headline,
          left: ANNOUNCEMENT_SECONDS,
        }
        this.hudTimer = 0
      },
    )
    this.events.on(BOSS_STAGE_CHANGED, ({ stage }: BossStageEvent) => {
      this.#notify(`LE BOSS PASSE AU PALIER ${stage + 1}`)
      this.cameraController?.addShake(HURT_SHAKE)
    })
    this.events.on(LOOT_EVENTS.CHEST_OPENED, ({ chest }: { chest: Chest }) => {
      this.#notify(CHEST_NOTICES[chest.content.type] ?? 'COFFRE OUVERT')
    })
    // Legacy `explode`: a large blast shakes the camera
    // (`G.shake = max(G.shake, clamp(radius / 7, 0.25, 1.1))`).
    this.events.on(
      WEAPON_EVENTS.SWITCHED,
      ({ weaponId }: { weaponId: string | null }) => {
        this.weaponView?.equip(weaponId)
        this.hudTimer = 0
      },
    )
    this.events.on(
      WEAPON_EVENTS.FIRED,
      ({
        weaponId,
        attack,
        fx,
      }: {
        weaponId: string
        attack?: 'stab' | 'slash'
        fx?: Pick<Shot, 'beams' | 'particles'>
      }) => {
        const pump = !!KINGDOM_ARMS[weaponId]?.shells
        if (this.player) this.player.handling.shots++
        // The arms in first person play their own throw of the grenade.
        const throwing = weaponId === 'grenade' && this.#grenade.phase
        for (const arms of throwing ? [] : this.#arms()) {
          if (attack) arms.swing(attack)
          else arms.shoot(pump)
        }
        const row = WEAPONS.find(({ id }) => id === weaponId)
        // A thrown weapon neither flashes nor breaks what is aimed at.
        if (row?.thrown) return
        this.shotReach = row?.melee?.range ?? Infinity
        if (row?.melee) return
        const effects = SHOT_EFFECTS[weaponId] ?? DEFAULT_SHOT_EFFECTS
        const shooter = this.player
        this.weaponView?.kick(
          effects.kick,
          this.weaponState.aiming,
          shooter?.recoilSide,
          shooter?.recoilUp,
        )
        if (!fx || !shooter) return
        const cos = Math.cos(shooter.pitch)
        const aim = {
          x: -Math.sin(shooter.yaw) * cos,
          y: Math.sin(shooter.pitch),
          z: -Math.cos(shooter.yaw) * cos,
        }
        this.shotView?.fire({ effects, aim, ...fx })
        this.link?.act({ type: 'gunfire', weapon: weaponId, aim, ...fx })
      },
    )
    this.events.on(
      WEAPON_EVENTS.RELOAD_STARTED,
      ({ weaponId, duration }: { weaponId: string; duration: number }) => {
        const weapon = this.player?.weaponry.current
        if (!weapon) return
        const rounds = KINGDOM_ARMS[weaponId]?.shells
          ? weapon.magSize - weapon.mag
          : null
        this.player!.handling.reloads++
        this.player!.handling.reloadSeconds = duration
        for (const arms of this.#arms()) {
          arms.act(reloadSteps(duration, rounds))
        }
      },
    )
    this.events.on(
      WEAPON_EVENTS.EXPLOSION,
      ({ x, y, z, radius }: Record<'x' | 'y' | 'z' | 'radius', number>) =>
        this.link?.act({ type: 'blast', x, y, z, radius }),
    )
    // Rockets and explosive rounds break what is fragile, like the missile.
    this.events.on(
      WEAPON_EVENTS.EXPLOSION,
      ({ x, y, z, radius }: Record<'x' | 'y' | 'z' | 'radius', number>) =>
        this.destructionSystem?.blast(x, y, z, radius),
    )
    this.events.on(
      WEAPON_EVENTS.EXPLOSION,
      ({ x, y, z, radius }: Record<'x' | 'y' | 'z' | 'radius', number>) =>
        this.explosionView?.boom(x, y, z, radius),
    )
    this.events.on(WEAPON_EVENTS.EXPLOSION, (payload: { radius: number }) => {
      if (!this.cameraController || payload.radius <= 2.5) return
      this.cameraController.addShake(clamp(payload.radius / 7, 0.25, 1.1))
    })
  }

  /**
   * Start the animation loop. Rendering and updates run from the loop
   * callbacks; the state decides which updates are active.
   */
  start() {
    this.#assertNotDisposed()
    this.loop.start()
  }

  /**
   * Stop the animation loop without releasing the game.
   */
  stop() {
    this.loop.stop()
  }

  /**
   * Stop the loop, release every listener, run object and the resources the
   * game created itself, then make the instance unusable. Safe to call
   * several times.
   */
  dispose() {
    if (this.disposed) return

    this.loop.stop()
    this.#teardownRun()
    this.interaction?.dispose?.()
    this.physics?.dispose?.()
    this.cameraController?.dispose?.()
    if (this.owned.weaponRegistry) this.weaponRegistry?.dispose()
    this.input?.dispose?.()
    this.audio?.dispose()
    if (this.owned.renderer) this.renderer?.dispose()
    if (this.owned.sceneManager) this.sceneManager?.dispose()
    if (this.owned.cameraManager) this.cameraManager?.dispose()
    if (this.owned.modelFactory) this.modelFactory?.dispose()
    if (this.owned.assetManager) this.assetManager?.dispose()
    if (this.owned.world) this.world?.dispose?.()
    this.events.clear()
    this.disposed = true
  }

  /**
   * Advance the active gameplay by `dt` seconds. Nothing is updated outside
   * the playing state, so menus, pause and mod selection freeze gameplay
   * while rendering keeps running.
   *
   * Legacy frame order: input is already tracked, the player moves and lands,
   * interactions consume their edge, then the camera and the character
   * representation follow the resulting player transform on the same frame.
   *
   * @param dt Clamped frame delta in seconds.
   */
  update(dt: number) {
    if (this.disposed) return
    // The pause menu lets the music die down, and keeps its place.
    this.audio?.music(this.#track(), this.state === GAME_STATES.PAUSED)
    const playing = this.state === GAME_STATES.PLAYING
    // In a session the others play on while this player is in a menu.
    if (!playing && !(this.link && SESSION_STATES.has(this.state))) return
    if (playing && this.pendingMods) {
      this.pendingMods = false
      this.openMods()
      return
    }

    if (
      playing &&
      (this.input?.wasPressed?.(INPUT_ACTIONS.PAUSE) ||
        this.input?.wasPressed?.(INPUT_ACTIONS.TOGGLE_PAUSE))
    ) {
      this.pause()
      return
    }

    if (playing && this.input?.wasPressed?.(INPUT_ACTIONS.OPEN_CHAT)) {
      this.events.emit(CORE_EVENTS.CHAT_REQUESTED, {})
    }
    if (playing && this.input?.wasPressed?.(INPUT_ACTIONS.TOGGLE_VOICE)) {
      this.events.emit(CORE_EVENTS.VOICE_TOGGLE_REQUESTED, {})
    }
    if (this.input?.wasPressed?.(INPUT_ACTIONS.TOGGLE_AUDIO)) {
      this.events.emit(CORE_EVENTS.MUTE_TOGGLED, {})
    }

    this.time += dt
    this.destructionSystem?.update()

    if (playing && this.input?.wasPressed?.(INPUT_ACTIONS.NIGHT_VISION)) {
      this.toggleNightVision()
    }
    if (this.player && this.drop && !this.#dropDone) {
      this.#updateDrop(dt)
      this.input?.endFrame?.()
      return
    }

    if (this.player) {
      // The shooter watches the liftoff: no walking, no shooting.
      const filming = this.missileSystem?.phase === 'liftoff'
      this.trainSystem?.update(this.time)
      this.shotReach = null
      if (!filming) {
        if (
          this.input?.wasPressed?.(INPUT_ACTIONS.DROP) &&
          this.player.alive &&
          this.groundWeapons?.drop(this.player)
        ) {
          this.events.emit('weapon-dropped', {})
          this.#announceWeapon()
        }
        this.movementSystem?.update(dt)
        this.orders?.update(dt)
        this.combatSystem?.update(dt)
        this.#useSupplies(this.player, dt)
        this.#updateStations(this.player)
        this.#rewardWave()
        this.interaction?.update?.(dt, this.player)
      }
      this.projectileSystem?.update(dt)
      this.ghostRounds?.update(dt)
      // A guest mirrors the enemies of the host instead of running them.
      if (this.link?.role !== 'guest') this.enemySystem?.update(dt)
      this.loot?.update(dt)
      this.link?.update(dt)
      // The session may have ended the run.
      if (!this.player) return
      this.#updateOthers(dt)
      this.bossAuraView?.update(
        dt,
        this.enemySystem!.enemies.filter(
          // No aura before the lightning has brought the boss.
          (enemy): enemy is MegaBoss =>
            enemy instanceof MegaBoss &&
            enemy.spawnT < enemy.spawnDuration * (1 - STRIKE_AT),
        ) as unknown as AuraSource[],
      )
      this.enemyView?.update(dt, this.enemySystem!.enemies)
      this.zombieShots?.update(dt, this.enemySystem!.enemies)
      this.stationView?.update(dt, this.stations.stations)
      this.explosionView?.update(dt)
      if (this.placeholderView) {
        this.placeholderView.update({ orbs: this.enemySystem!.orbs })
        const at = this.player!.position
        this.lootView!.update(
          dt,
          {
            chests: this.loot!.chests,
            pickups: this.loot!.pickups,
            machines: this.#machineModels,
          },
          at,
        )
        this.chestWeaponsView?.update(dt, this.lootView!.weapons, at)
      }
      this.statusEffectSystem?.update(dt)
      this.damageNumbers?.update(dt)
      if (!filming) this.#updateAim()
      this.missileSystem?.update(dt)
      this.#updateRespawn(dt)
      // The death of the player may have ended the run.
      if (!this.player) return
      if (filming && this.cameraManager) {
        this.missileView?.film(this.cameraManager.camera)
      } else if (!this.overview && this.cameraController) {
        if (this.player.out && this.input?.wasPressed?.(INPUT_ACTIONS.FIRE)) {
          this.watching++
        }
        this.cameraController.update?.(dt, this.#watched())
        this.#breakWhatWasHit()
      }
      this.groundWeaponsView?.update(
        dt,
        this.groundWeapons!.items,
        this.player.position,
      )
      this.destructionView?.update(dt)
      this.rubbleView?.update(dt)
      this.missileView?.update(dt)
      this.deliveryView?.update(this.orders?.deliveries ?? [])
      const liberating = this.#liberate(dt)
      const rounds = [
        ...(this.projectileSystem?.projectiles ?? []),
        ...(this.ghostRounds?.projectiles ?? []),
      ]
      this.projectileView?.update(
        dt,
        rounds,
        this.#shownWeapon.locate('muzzle', this.projectileView.muzzle),
      )
      if (this.characterView) {
        this.characterView.relaxed = this.progression?.phase === 'break'
      }
      this.characterView?.update?.(dt, this.player)
      this.worldView?.update(this.cameraManager?.camera.position)
      this.#updateSky(dt)
      this.#updateAudio(dt)
      if (this.weaponView) {
        this.weaponView.group.visible = !filming && !liberating
      }
      this.weaponView?.update(
        dt,
        this.player,
        this.weaponState,
        this.cameraManager?.camera,
      )
      // The scope goes up and down with the sights, not at the HUD's pace.
      this.player.scoped = Boolean(this.weaponView?.scope)
      const scope = this.weaponView?.scope ?? null
      if (scope !== this.#scope) {
        this.#scope = scope
        this.hudTimer = 0
      }
      this.shotView?.update(dt, this.#shownWeapon, rounds)
      // No held weapon: each shot leaves from where it was fired.
      this.remoteShotView?.update(dt, null)
      this.hudTimer -= dt
      if (this.hudTimer <= 0) {
        this.hudTimer = HUD_INTERVAL
        this.#publishHud()
      }
      if (this.link?.role !== 'guest') this.progression?.update(dt)
      else this.progression!.tickShield(this.player, dt)
      if (this.notice && (this.notice.left -= dt) <= 0) this.notice = null
      if (this.announcement && (this.announcement.left -= dt) <= 0) {
        this.announcement = null
      }
    }
    this.input?.endFrame?.()
  }

  /** Stand up or jump, whichever is offered. */
  dropAction() {
    const drop = this.drop
    if (!drop) return
    const asked = drop.prompt(drop.localId)
    if (!asked) return
    if (this.link?.role === 'guest') {
      this.link.ask?.(asked)
    } else {
      this.#askDrop(drop.localId, asked)
    }
  }

  /** Skip the arrival, or vote to in a session. */
  skipDrop() {
    const drop = this.drop
    if (!drop?.skippable || this.#dropDone) return
    if (this.link?.role === 'guest') this.link.ask?.('skip')
    else this.#askDrop(drop.localId, 'skip')
  }

  toggleNightVision() {
    if (!this.world?.kingdom || !this.player) return
    this.nightVision = !this.nightVision
    this.#publishHud()
  }

  #armDrop(seed: string, drop: RunAppearance['drop']) {
    if (!drop || !this.world?.kingdom || !this.player) return
    const session = this.session
    // Who joins a run already under way starts on the ground.
    if (session?.takeUnderway()) return
    const online = Boolean(session?.code && session.code !== 'LOCAL')
    const { x, z } = this.player.position
    this.drop = new DropSystem({
      mode: online ? 'online' : 'solo',
      seed,
      localId: online ? session!.id : 0,
      skippable: drop.skippable,
      zone: { x, y: this.world.heightAt(x, z), z },
      authoritative: this.link?.role !== 'guest',
    })
    this.#dropSkips.clear()
    this.#dropLook = { yaw: 0, pitch: 0 }
    this.#dropSeen = {
      light: 'red',
      stage: '',
      flare: false,
      low: false,
      out: false,
    }
    if (!this.modelFactory || !this.sceneManager) return
    const world = this.world
    const zombies = this.#enemyModels()
    const view = new DropView({
      modelFactory: this.modelFactory,
      zombie: zombies && (() => zombies(BASE_ZOMBIE)),
      system: this.drop,
      heightAt: (ax, az) => world.heightAt(ax, az),
      freeAt: (x, z) =>
        !world.collideCircle({ x, z }, 0.6, world.heightAt(x, z), 2).hit,
    })
    this.dropView = view
    this.sceneManager.add(view.group)
    this.dropReady = view.load().catch((error) => {
      this.characterLoadError = error
    })
  }

  #askDrop(from: number, action: 'stand' | 'jump' | 'skip') {
    const drop = this.drop
    if (!drop) return
    drop.add(from)
    if (action === 'stand') drop.stand(from)
    else if (action === 'jump') drop.jump(from)
    else {
      this.#dropSkips.add(from)
      const everyone = [...drop.jumpers.keys()]
      if (everyone.every((id) => this.#dropSkips.has(id))) drop.skip()
    }
  }

  /** Aboard and in the air: nobody walks, shoots or is attacked yet. */
  #updateDrop(dt: number) {
    const drop = this.drop!
    const player = this.player!
    // The clock waits for the models, or the first scene would be missed.
    if (this.dropView && !this.dropView.loaded) return
    const others = this.link?.others ?? []
    for (const other of others) drop.add(other.id - 1)
    if (drop.authoritative && this.link) {
      for (const id of drop.jumpers.keys()) {
        if (id !== drop.localId && !others.some((o) => o.id - 1 === id)) {
          drop.remove(id)
        }
      }
    }
    drop.update(dt)

    const input = this.input
    const was = drop.grounded
    if (!was) {
      const delta = input?.consumeLook?.(this.#dropLookDelta)
      if (delta) {
        const look = this.#dropLook
        look.yaw -= delta.x * PLAYER_LOOK.sensitivity
        look.pitch = clamp(
          look.pitch - delta.y * PLAYER_LOOK.sensitivity,
          -1.2,
          1.2,
        )
      }
      if (
        input?.wasPressed?.(INPUT_ACTIONS.JUMP) ||
        (this.touch && input?.wasPressed?.(INPUT_ACTIONS.INTERACT))
      ) {
        this.dropAction()
      } else if (input?.wasPressed?.(INPUT_ACTIONS.INTERACT)) {
        this.skipDrop()
      }
    }

    const { stage } = drop.stage(drop.localId)
    if (stage === 'canopy' || stage === 'landing') {
      // Kept there, or looking back would have to be undone.
      const look = this.#dropLook
      look.yaw = clamp(look.yaw, -DROP_HEAD_TURN, DROP_HEAD_TURN)
    }
    if (stage === 'canopy' && input) {
      const held = (action: string) => (input.isDown?.(action) ? 1 : 0)
      const side = held(INPUT_ACTIONS.RIGHT) - held(INPUT_ACTIONS.LEFT)
      const ahead = held(INPUT_ACTIONS.FORWARD) - held(INPUT_ACTIONS.BACKWARD)
      const yaw = this.#dropLook.yaw
      drop.steerBy(
        side * Math.cos(yaw) - ahead * Math.sin(yaw),
        -side * Math.sin(yaw) - ahead * Math.cos(yaw),
        dt,
      )
    }
    this.#moveAboard()
    this.link?.update(dt)
    if (!this.player || !this.drop) return
    for (const view of this.otherViews.values()) view.group.visible = false

    if (drop.grounded) this.#walkDrop(dt)
    this.dropView?.update(
      dt,
      [
        { id: drop.localId, position: player.position, look: player.look },
        ...others.map((o) => ({
          id: o.id - 1,
          position: o.position,
          look: o.look,
        })),
      ],
      this.#dropLook,
      this.cameraManager!.camera,
    )
    const flying = !drop.grounded
    if (this.characterView) this.characterView.group.visible = !flying
    if (this.weaponView) this.weaponView.group.visible = !flying
    this.worldView?.update(this.cameraManager?.camera.position)
    this.#updateSky(dt)
    // The mist would hide the land from that high.
    if (flying && this.renderer?.fog) this.renderer.fog.density *= 0.3
    this.#updateAudio(dt)
    this.#soundDrop()
    this.#dropLowVision()

    const since = drop.sinceLanded
    if (drop.skipped) this.#endDrop()
    else if (since !== null && drop.grounded && since >= DROP.wavesAfter) {
      this.#endDrop()
    }
    this.hudTimer -= dt
    if (this.hudTimer <= 0 && this.player) {
      this.hudTimer = HUD_INTERVAL
      this.#publishHud()
    }
  }

  /** The goggles come off by themselves near the ground, once. */
  #dropLowVision() {
    const drop = this.drop!
    const player = this.player!
    if (this.#dropSeen.low) return
    const { stage } = drop.stage(drop.localId)
    if (stage !== 'canopy' && stage !== 'landing' && stage !== 'landed') return
    const { x, y, z } = player.position
    if (y - this.world.heightAt(x, z) > DROP.lowAltitude) return
    this.#dropSeen.low = true
    this.nightVision = false
  }

  /** Where the others see the local player, and where they land. */
  #moveAboard() {
    const drop = this.drop!
    const player = this.player!
    if (drop.grounded) return
    const { x, z } = drop.target()
    const air = drop.airPosition(this.world.heightAt(x, z))
    const at = air ?? drop.aircraft()
    player.position.x = at.x
    player.position.y = at.y
    player.position.z = at.z
  }

  /** Down before the others: the player walks while they still fall. */
  #walkDrop(dt: number) {
    const player = this.player!
    if (!this.#dropSeen.stage.startsWith('walk')) {
      this.#dropSeen.stage = 'walk'
      this.#putDown()
    }
    this.movementSystem?.update(dt)
    this.cameraController?.update?.(dt, player)
    this.characterView?.update?.(dt, player)
    this.weaponView?.update(
      dt,
      player,
      this.weaponState,
      this.cameraManager?.camera,
    )
  }

  /** Free ground by the flare, facing it. */
  #putDown() {
    const drop = this.drop!
    const player = this.player!
    const target = drop.target()
    let { x, z } = target
    for (let step = 0; step < 60; step++) {
      const angle = step * 2.4
      const radius = step * 0.8
      x = target.x + Math.cos(angle) * radius
      z = target.z + Math.sin(angle) * radius
      const y = this.world.heightAt(x, z)
      if (!this.world.collideCircle({ x, z }, 0.6, y, 2).hit) break
    }
    player.position.x = x
    player.position.z = z
    player.position.y = this.world.heightAt(x, z)
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    player.yaw = Math.atan2(x - drop.zone.x, z - drop.zone.z)
    player.pitch = 0
  }

  #endDrop() {
    const drop = this.drop!
    // Skipped: nobody walked down, everyone is put there.
    if (!this.#dropSeen.stage.startsWith('walk')) this.#putDown()
    this.#dropDone = true
    // Skipped before the ground: the goggles stay off.
    if (!this.#dropSeen.low) this.nightVision = false
    // The crowd seen from the air near the squad becomes the first zombies.
    const squad = [this.player!, ...(this.link?.others ?? [])]
    const spots = drop.skipped
      ? []
      : (this.dropView?.hordeNear(this.player!.position, 12, 45) ?? [])
          .filter(({ x, z }) =>
            squad.every(
              ({ position }) =>
                Math.hypot(position.x - x, position.z - z) >= 12,
            ),
          )
          .slice(0, 24)
    // Whoever joins from now on starts on the ground.
    drop.skip()
    this.dropView?.clear()
    this.cameraController?.reset?.()
    const due = this.#wavesDue
    this.#wavesDue = null
    if (!due) return
    this.startWaves(due.save)
    this.progression?.surge(spots)
  }

  /** The sounds of the arrival. */
  #soundDrop() {
    const drop = this.drop!
    const { audio } = this
    if (!audio) return
    const seen = this.#dropSeen
    const { stage } = drop.stage(drop.localId)
    const aboard = ['seated', 'standing', 'queued', 'running'].includes(stage)
    const solo = drop.mode === 'solo'
    audio.bed('rotor', solo && aboard ? 0.8 : 0)
    audio.bed('airplane', !solo && aboard ? 0.8 : 0)
    audio.bed(
      'freefall',
      stage === 'freefall' ? 1 : stage === 'canopy' ? 0.3 : 0,
    )
    if (drop.cabinTime < 0) return
    // The frame the player leaves the door, asked or pushed: the music lands on it.
    if (!seen.out && stage === 'exiting') {
      seen.out = true
      this.events.emit('drop-jumped')
    }
    if (drop.light !== seen.light) {
      seen.light = drop.light
      audio.play('drop-light')
      if (drop.light === 'orange') audio.play('drop-door')
      // Eyes are needed from here on.
      if (drop.light !== 'red') this.nightVision = true
    }
    if (!seen.flare && drop.cabinTime >= DROP[drop.mode].flare) {
      seen.flare = true
      audio.play('drop-radio')
    }
    if (!seen.stage.startsWith('walk') && stage !== seen.stage) {
      seen.stage = stage
      if (stage === 'exiting') audio.play('drop-jump')
      if (stage === 'canopy') audio.play('drop-chute')
      if (stage === 'landing') audio.play('drop-land')
    }
  }

  /** The score follows what the player is going through. */
  #track(): MusicId | null {
    const { state, drop } = this
    if (state === GAME_STATES.MENU) return 'menu'
    if (state === GAME_STATES.END) return null
    if (drop && !this.#dropDone) {
      // The briefing stays quiet; a track of the owner replaces the theme.
      const { stage } = drop.stage(drop.localId)
      const loud = drop.cabinTime >= 0 && drop.light !== 'red'
      if (!loud || stage === 'landed') return 'calm'
      return this.ownMusic ? null : 'drop'
    }
    let fighting = false
    for (const enemy of this.enemySystem?.enemies ?? []) {
      if (!enemy.alive) continue
      if (enemy.kind === BOSS.king) return 'boss'
      fighting = true
    }
    return fighting ? 'combat' : 'calm'
  }

  #dropHud(): HudUpdate['drop'] {
    const drop = this.drop
    if (!drop || this.#dropDone) return null
    const { stage } = drop.stage(drop.localId)
    const opening = drop.cabinTime < 0
    return {
      mode: drop.mode,
      stage,
      opening,
      light: drop.light,
      countdown: Math.ceil(drop.countdown),
      prompt: drop.prompt(drop.localId),
      line: opening
        ? (BRIEFING[Math.floor((drop.time / drop.opening) * BRIEFING.length)] ??
          null)
        : null,
      flare:
        drop.cabinTime >= DROP[drop.mode].flare &&
        drop.cabinTime < DROP[drop.mode].flare + 4,
      jumpOrder:
        drop.mode === 'solo' && drop.light === 'green' && stage === 'seated',
      fade: this.dropView?.fade ?? 0,
      skip: drop.skippable
        ? {
            votes: this.#dropSkips.size,
            players: drop.jumpers.size,
          }
        : null,
    }
  }

  /** Sound of a menu: `ui-click`, `ui-hover`, `ui-back` or `ui-change`. */
  playInterfaceSound(id: string) {
    this.audio?.play(id)
  }

  /** Scope over the screen, as last published. */
  #scope: ScopeKind | null = null

  /** What animates the arms: in first person, then on the soldier. */
  #arms(): ArmAnimator[] {
    return [this.weaponView?.animator, this.characterView?.arms].filter(
      (arms) => !!arms,
    )
  }

  /** The weapon on screen, whose barrel the shot effects start from. */
  readonly #shownWeapon = {
    locate: (part: string, out: THREE.Vector3) =>
      this.weaponView?.locate(part, out) ??
      this.characterView?.locate(part, out) ??
      null,
  }

  /**
   * Apply the player's settings, now and in the next runs.
   *
   * @param devicePixelRatio Ratio of the screen, capped by the quality.
   */
  applySettings(
    { controls, display, audio }: Readonly<Settings>,
    devicePixelRatio = 1,
  ) {
    this.#assertNotDisposed()
    const viewChanged = display.view !== this.display.view
    this.display = display
    this.audio?.setMix(audio)
    this.input.setControls?.(controls)
    this.loop.maxFps = display.maxFps
    this.renderer?.setQuality(
      Math.min(devicePixelRatio, QUALITY_PIXEL_RATIO[display.quality]),
      display.quality !== 'low',
    )
    this.lightsView?.setLimit(QUALITY_LIGHTS[display.quality])
    this.#applyCameraSettings()
    if (this.enemyView) this.enemyView.gore.bloody = display.blood
    if (viewChanged) this.#applyView()
  }

  #applyCameraSettings() {
    if (!this.cameraController) return
    this.cameraController.fov = this.display.fov
    this.cameraController.shakeScale = this.display.screenShake / 100
    this.cameraController.headBob = this.display.headBob
  }

  #applyView() {
    const { player } = this
    if (!player) return
    if (
      (player.view === PLAYER_VIEWS.FIRST_PERSON) !==
      (this.display.view === 'first')
    ) {
      player.toggleView()
    }
  }

  /**
   * Wear equipment on the player character, now and in the next runs.
   *
   * @param ids
   * @throws {RangeError} On an unknown id or items that cannot be worn together.
   */
  setEquipment(ids: readonly string[], camo = '') {
    this.#assertNotDisposed()
    const errors = validateEquipmentList(ids)
    if (errors.length > 0) throw new RangeError(errors.join('; '))
    this.equipment = [...ids]
    this.camo = camo
    if (this.player) {
      this.player.outfit = this.equipment
      this.player.camo = camo
    }
  }

  /** What the player's soldier wears in the next runs. */
  setLook(look: SoldierLook) {
    this.#assertNotDisposed()
    this.look = wearableLook(look)
    if (this.player) this.player.look = this.look
  }

  /** Skins of the player, as the server gave them. */
  setSkins(skins: SkinLoadout) {
    this.#assertNotDisposed()
    this.skins = skins
    this.weaponView?.setSkins(skins)
    if (this.characterView) this.characterView.skins = skins
  }

  /** A weapon in the hands of the player, drawn for the locker and the shop. */
  createHandsPreview(canvas: HTMLCanvasElement) {
    if (!this.modelFactory) throw new Error('No models to show')
    return createHandsPreview(canvas, this.modelFactory)
  }

  /** The soldier of the wardrobe, drawn on a canvas of its own. */
  createWardrobePreview(canvas: HTMLCanvasElement) {
    if (!this.modelFactory) {
      return Promise.reject(new Error('No models to show'))
    }
    return createWardrobePreview(canvas, this.modelFactory)
  }

  /**
   * Render the current frame through the camera. Rendering runs in every
   * state; it is a no-op when the game has no renderer or camera.
   */
  render() {
    if (this.disposed) return
    if (!this.renderer || !this.cameraManager) return
    this.renderer.render(this.cameraManager)
  }

  /**
   * Apply a viewport change to the renderer and the camera.
   *
   * @param width Positive viewport width in pixels.
   * @param height Positive viewport height in pixels.
   * @param [pixelRatio]
   */
  resize(width: number, height: number, pixelRatio?: number) {
    this.#assertNotDisposed()
    if (this.renderer) this.renderer.resize(width, height, pixelRatio)
    if (this.cameraManager) this.cameraManager.resize(width, height)
  }

  /**
   * Start a run from the menu: regenerate the world from `seed`, spawn the
   * player at the world spawn, create the player systems and the character
   * representation, reset the run clock and enter the playing state.
   *
   * @param [seed] Seed string; defaults to the current game seed.
   * @param [appearance]
   * @param [appearance.body] Player body, id of a `CHARACTER_BODIES`
   *   entry; the default body when omitted.
   * @param [appearance.hairDye] Id of a `HAIR_DYES` entry; the default
   *   hair colour when omitted.
   */
  startRun(
    seed: string = this.seed,
    {
      body,
      hairDye,
      weapons,
      difficulty = 'normal',
      session = null,
      drop = null,
    }: RunAppearance = {},
  ) {
    this.#assertTransition('startRun')
    this.seed = seed
    this.#teardownRun()
    this.session = session
    this.time = 0
    this.difficulty = DIFFICULTIES[difficulty]
    this.notice = null
    this.announcement = null
    this.runWeapons = weapons ?? this.startingWeapons
    this.#prepareRun(seed, { body, hairDye })
    this.#armDrop(seed, drop)
    if (this.enemyView) this.enemyView.gore.bloody = this.display.blood
    this.#applyCameraSettings()
    this.#applyView()
    this.#applyState(TRANSITIONS.startRun.to)
  }

  /**
   * Pause an active run.
   */
  pause() {
    this.#transition('pause')
  }

  /**
   * Resume a paused run.
   */
  resume() {
    this.#transition('resume')
  }

  /**
   * While a text is typed over the run, the keyboard and mouse leave the
   * character alone and the pointer is free. The run goes on.
   */
  setTyping(typing: boolean) {
    const playing = this.state === GAME_STATES.PLAYING
    this.input?.setActive?.(!typing && playing)
    if (typing) {
      this.input?.release?.()
      this.input?.exitPointerLock?.()
    } else if (playing) {
      this.input?.requestPointerLock?.()
    }
  }

  /** Where the local player hears from, and where the others speak from. */
  voiceScene(): VoiceScene {
    const { player, link } = this
    if (!player || !link) return { listener: null, speakers: [] }
    return {
      listener: { ...player.position, yaw: player.yaw },
      // A remote player is numbered after its place in the session, from 1.
      speakers: link.others.map((other) => ({
        id: other.id - 1,
        ...other.position,
      })),
    }
  }

  /** Switch between the first and third person views. */
  toggleView() {
    this.player?.toggleView()
  }

  /**
   * Give up a paused run: release its objects and go back to the menu.
   */
  abandonRun() {
    this.#transition('abandonRun')
    this.#teardownRun()
  }

  /**
   * Open the mod picker at the end of a wave.
   */
  openMods() {
    this.#transition('openMods')
  }

  /**
   * Start the waves of the current run. Not automatic yet: enemies, pickups
   * and chests have no visuals, and the HUD does not show waves.
   */
  /** @param [save] Saved game to take up again, at its wave. */
  startWaves(save?: SavedGame) {
    this.#assertNotDisposed()
    // The waves of a guest are those of its host.
    if (this.link?.role === 'guest') return
    if (!this.progression || this.progression.phase !== 'idle') return
    // A run everybody had left is taken up where it stood.
    const checkpoint = this.link && this.session?.takeCheckpoint()
    if (checkpoint) return this.#resumeRun(checkpoint as Checkpoint)
    // The first wave waits for the squad to be on the ground.
    if (this.drop && !this.#dropDone) {
      this.#wavesDue = { save }
      return
    }
    this.loot!.placeChests(1 + (this.link?.others.length ?? 0))
    if (save) this.#restore(save)
    this.progression.start(save?.wave)
  }

  /** The run as it stands, to resume it later; `null` when not the host's. */
  snapshotSave(): SavedGame | null {
    const { player, progression } = this
    if (!player || !progression || progression.phase === 'idle') return null
    if (this.link?.role === 'guest') return null
    return {
      seed: this.seed,
      difficulty: this.difficulty.id,
      wave: progression.wave,
      score: progression.score,
      spent: this.vending?.spent ?? 0,
      kills: this.enemySystem?.kills ?? 0,
      orders: this.orders?.save(),
      ...kitOf(player),
      // Those who have not come back yet keep their place.
      guests: [
        ...(this.link?.others.flatMap((other) => sentKit(other) ?? []) ?? []),
        ...this.#waitingKits,
      ],
      blasts: [...(this.destructionSystem?.history ?? [])],
    }
  }

  /** Keep the run on the server now, before leaving an online game. */
  flushCheckpoint() {
    if (this.player) this.link?.checkpoint?.()
  }

  #checkpointRun(): CheckpointRun {
    return {
      progression: this.progression!,
      enemies: this.enemySystem!,
      loot: this.loot!,
      ground: this.groundWeapons,
      destruction: this.destructionSystem,
      weapons: this.weaponRegistry,
    }
  }

  /** The first player back finds the run as it froze. */
  #resumeRun(saved: Checkpoint) {
    this.#savedBlasts = saved.blasts
    this.#replayBlasts(saved.blasts)
    restoreRun(this.#checkpointRun(), saved)
    this.#parked = new Map(saved.players)
    const seat = this.session!.id
    const own = this.#parked.get(seat)
    this.#parked.delete(seat)
    if (own) {
      if (own.kit) this.#restoreKit(own.kit)
      placePlayer(this.player!, own)
    }
    this.progression!.reoffer()
  }

  /** The host left: this machine goes on with the run for everyone. */
  #takeOver(context: LinkContext, present: readonly number[]) {
    const { link, progression, session } = this
    const saved = session?.takeCheckpoint() as Checkpoint | undefined
    if (link?.role !== 'guest' || !progression) return
    link.dispose()
    this.loot!.requests = null
    if (saved) {
      restoreRun(this.#checkpointRun(), saved)
      this.#parked = new Map(
        saved.players.filter(([id]) => !present.includes(id)),
      )
    }
    this.link = createHostLink(context)
    progression.skipChoice()
    // Left before the first wave: the arrival goes on, and then the waves.
    if (this.drop && !this.#dropDone) {
      this.drop.authoritative = true
      this.#wavesDue = {}
    } else if (!saved) this.startWaves()
  }

  /** Give back to the local player what a save says they carried. */
  #restoreKit({ weapons, mods, guard, supplies }: SavedKit) {
    const player = this.player!
    player.supplies = { grenade: 0, medkit: 0, ...supplies }
    for (const id of mods) this.progression!.applyMod(id)
    player.weaponry.reset()
    for (const { id, rarity, mag, ammo, tunes = {} } of weapons) {
      const weapon = this.weaponRegistry.createInstance(id, {
        rarityIdx: rarity,
        mods: player.mods,
      })
      weapon.tunes = tunes
      weapon.magSize = weapon.magazine(player.mods)
      weapon.mag = mag ?? Infinity
      weapon.ammo = ammo ?? Infinity
      player.weaponry.pushStartingWeapon(weapon)
    }
    player.addGuard(guard)
    this.#announceWeapon()
  }

  #replayBlasts(blasts: readonly SavedBlast[]) {
    for (const blast of blasts) this.destructionSystem?.blast(...blast)
  }

  #restore(save: SavedGame) {
    this.#restoreKit(save)
    this.#waitingKits = [...(save.guests ?? [])]
    this.#savedBlasts = save.blasts ?? []
    this.#replayBlasts(this.#savedBlasts)
    this.progression!.score = save.score
    // A save without its kills cannot tell what is left: it starts anew.
    if (this.vending) this.vending.spent = save.kills ? save.spent : 0
    if (this.enemySystem) this.enemySystem.kills = save.kills ?? 0
    if (save.orders) {
      const { position, yaw } = this.player!
      this.orders?.restore(save.orders, position, yaw)
    }
  }

  /** Take an offered mod; the break before the next wave starts. */
  chooseMod(id: string) {
    this.#assertTransition('closeMods')
    if (this.link?.role === 'guest') {
      this.progression!.applyMod(id)
      this.progression!.offer = []
    } else {
      this.progression!.chooseMod(id)
    }
    this.closeMods()
  }

  /**
   * Close the mod picker and return to the run.
   */
  closeMods() {
    this.#transition('closeMods')
  }

  /** The player is at the launcher: freeze the run and free the pointer. */
  openTargeting() {
    this.#transition('openTargeting')
    this.input?.exitPointerLock?.()
  }

  /**
   * Leave the coordinate prompt, launching at `target` when given.
   *
   * @param [target]
   * @returns False when the launcher refused the coordinates; the
   *   prompt then stays open.
   */
  closeTargeting(target?: { x: number; z: number }): boolean {
    this.#assertTransition('closeTargeting')
    if (target && !this.missileSystem?.launch(target.x, target.z)) return false
    this.input?.endFrame?.()
    this.#applyState(TRANSITIONS.closeTargeting.to)
    this.input?.requestPointerLock?.()
    return true
  }

  /**
   * End the current run (victory or defeat) and release the run objects.
   */
  endRun() {
    this.#transition('endRun')
    this.events.emit('run-ended', {
      victory: this.progression?.phase === 'completed',
    })
    this.#teardownRun()
  }

  /**
   * Leave the end screen and go back to the menu.
   */
  returnToMenu() {
    this.#transition('returnToMenu')
  }

  #prepareRun(seed: string, { body, hairDye }: RunAppearance) {
    this.#waitingKits = []
    this.#savedBlasts = []
    this.#parked.clear()
    if (this.world?.generator && typeof this.world.regenerate === 'function') {
      this.world.regenerate(seed)
    }

    const { x = 0, z = 0 } = this.world?.spawn ?? {}
    this.rng = new SeededRandom(hashSeed(`combat:${String(seed)}`))
    const player = new Player({
      id: 1,
      events: this.events,
      position: { x, y: this.world?.heightAt?.(x, z) ?? 0, z },
      body,
      hairDye,
    })
    player.outfit = this.equipment
    player.look = this.look
    player.camo = this.camo
    this.player = player
    this.#giveStartingWeapons()
    this.#scatterWeapons(seed)
    this.trainSystem = this.world?.layout
      ? new TrainSystem({ world: this.world, player })
      : null
    this.movementSystem = new PlayerMovementSystem({
      player,
      input: this.input,
      physics: this.physics,
      events: this.events,
      bodies: () => this.enemySystem?.enemies ?? [],
    })
    this.#createCombatSystems(seed)

    this.cameraController?.reset?.()
    this.cameraController?.setWorld?.(this.world)
    this.cameraController?.setPlayer?.(player)
    this.#showWorld()
    this.#armDestruction()
    this.weaponState = createWeaponState()
    this.#armMissile()
    this.#armProjectiles()
    this.#joinSession()
    this.hudTimer = 0
    this.deadTimer = 0

    if (this.modelFactory && this.sceneManager) {
      const view = new SoldierView({
        modelFactory: this.modelFactory,
        look: player.look,
      })
      view.skins = this.skins
      this.characterView = view
      this.sceneManager.add(view.group)
      this.characterReady = view.load().catch((error) => {
        this.characterLoadError = error
      })
      const { weaponry } = player
      const weaponView = new PlayerWeaponView({
        modelFactory: this.modelFactory,
        weaponId: weaponry.current!.id,
      })
      this.weaponView = weaponView
      weaponView.setSkins(this.skins)
      this.sceneManager.add(weaponView.group)
      this.weaponReady = weaponView.load().catch((error) => {
        this.weaponLoadError = error
      })
    }
  }

  /**
   * Give the starting weapons of the run. Difficulty selection does not exist
   * yet (progression task): `startingWeapons` defaults to the legacy normal
   * loadout (`pistol` only), with its `startAmmo` of 1.0. Mods are owned by the player and applied to the weapon
   * instances and formulas by the combat layer.
   */
  #giveStartingWeapons() {
    const { difficulty } = this
    const player = this.player!
    const weaponry = player.weaponry
    for (const id of this.runWeapons) {
      weaponry.pushStartingWeapon(
        this.weaponRegistry.createInstance(id, {
          rarityIdx: 0,
          ammoFactor: difficulty.startAmmo,
          mods: player.mods,
        }),
      )
    }
    // The kingdom is reached with an assault rifle and a pistol.
    if (this.world?.kingdom && this.runWeapons.join() === KNIFE_ID) {
      weaponry.reset()
      for (const [id, slot] of [
        ['rifle', MAIN_SLOT],
        ['pistol', SIDE_SLOT],
      ] as const) {
        weaponry.pushStartingWeapon(
          this.weaponRegistry.createInstance(id, {
            rarityIdx: 0,
            ammoFactor: difficulty.startAmmo,
            mods: player.mods,
          }),
          slot,
        )
      }
      weaponry.select(MAIN_SLOT, { silent: true })
    }
  }

  /**
   * Weapons on the ground: scattered on a generated map, only those the
   * squad leaves there in the kingdom.
   */
  #scatterWeapons(seed: string) {
    if (!this.world.layout && !this.world.kingdom) return
    this.groundWeapons = new GroundWeaponSystem(this.world)
    if (this.world.layout) {
      this.groundWeapons.scatter(
        seed,
        this.weaponRegistry,
        // Lying around: only the modest ones, the rest comes out of chests.
        WEAPONS.filter(
          ({ id, tier = 0 }) =>
            isInPlay(id) && tier <= 1 && !this.runWeapons.includes(id),
        ).map(({ id }) => id),
      )
    }
    if (!this.modelFactory || !this.sceneManager) return
    this.groundWeaponsView = new GroundWeaponsView(this.modelFactory)
    this.sceneManager.add(this.groundWeaponsView.group)
  }

  /** The weapon in hand changed outside the combat system. */
  #announceWeapon() {
    const { weaponry } = this.player!
    this.combatSystem?.syncSpeedScale()
    this.events.emit(WEAPON_EVENTS.SWITCHED, {
      player: this.player,
      weaponId: weaponry.current?.id ?? null,
      index: weaponry.curW,
      silent: false,
    })
  }

  #updateAudio(dt: number) {
    const { audio, player } = this
    if (!audio || !player) return
    const scene = (this.soundScene ??= this.#createSoundScene(player))
    const sky = this.sky
    if (sky) {
      scene.weather = sky.weather
      scene.wind = sky.wind
      scene.fall = sky.fall
      scene.flash = sky.flash
      scene.hour = sky.hour
    }
    scene.enemies = this.enemySystem?.enemies ?? []
    scene.aiming = this.weaponState.aiming
    scene.countdown =
      this.progression?.phase === 'break'
        ? Math.ceil(this.progression.breakLeft)
        : null
    scene.launcherReady = this.missileSystem?.phase === 'ready'
    if ((this.waterTimer -= dt) <= 0) {
      this.waterTimer = 0.5
      scene.water = this.#waterDistance(player.position)
    }
    const train = this.world.layout?.train
    if (train) {
      const { x, stopped } = trainState(this.time, train.from, train.to)
      scene.train.distance = Math.hypot(
        x - player.position.x,
        train.z - player.position.z,
      )
      scene.train.moving = !stopped
    }
    audio.update(dt, scene)
  }

  #createSoundScene(player: Player): Scene {
    const sources: Scene['sources'][number][] = []
    for (const emitter of this.worldView?.emitters ?? []) {
      const { x, y, z, kind } = emitter
      if (kind === 'fire' || kind === 'lava') sources.push({ x, y, z, kind })
    }
    return {
      listener: player,
      enemies: [],
      sources,
      material: (position, feetY) => materialUnder(this.world, position, feetY),
      biome: this.world.layout?.biome.id ?? '',
      weather: 'clear',
      wind: 0.2,
      fall: 0,
      flash: 0,
      hour: 12,
      water: Infinity,
      train: { distance: Infinity, moving: false },
      aiming: false,
      countdown: null,
      launcherReady: false,
    }
  }

  /** Nearest water on a few rings around a point. */
  #waterDistance({ x, z }: { x: number; z: number }) {
    if (!this.world.layout) return Infinity
    for (let radius = 0; radius <= 40; radius += 8) {
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4
        const px = x + Math.cos(angle) * radius
        const pz = z + Math.sin(angle) * radius
        if (groundAt(this.world, px, pz) === 'water') return radius
      }
    }
    return Infinity
  }

  /** Scenery a drawn round ends against, `null` when it ends elsewhere. */
  #surfaceStruck(from: Vec3, to: Vec3): Material | null {
    const x = to.x - from.x
    const y = to.y - from.y
    const z = to.z - from.z
    const reach = Math.hypot(x, y, z)
    if (!reach) return null
    const hit = this.world.rayWorld(
      from.x,
      from.y,
      from.z,
      x / reach,
      y / reach,
      z / reach,
      reach + 0.4,
    )
    if (!hit || hit.t < reach - 0.5) return null
    return hit.col
      ? materialOfKind(hit.col.kind)
      : groundAt(this.world, to.x, to.z)
  }

  /** Sound of the shot on whatever it struck. */
  #hitSurface(pose: Parameters<typeof directionOf>[0], range: number) {
    const { x, y, z } = directionOf(pose)
    const from = pose.position
    const hit = this.world.rayWorld(from.x, from.y, from.z, x, y, z, range)
    if (!hit) return
    const point = {
      x: from.x + x * hit.t,
      y: from.y + y * hit.t,
      z: from.z + z * hit.t,
    }
    this.events.emit('surface-hit', {
      ...point,
      material: hit.col
        ? materialOfKind(hit.col.kind)
        : groundAt(this.world, point.x, point.z),
    })
  }

  #breakWhatWasHit() {
    const pose = this.cameraController?.pose
    if (this.shotReach === null || !pose) return
    const shot = { type: 'shot', pose: structuredClone(pose) } as const
    if (this.shotReach === Infinity) {
      this.#hitSurface(pose, 120)
      this.destructionSystem?.fire(pose)
      this.link?.act({ ...shot, reach: null })
      return
    }
    // The camera may stand behind the player: a swing reaches from the body.
    const { x, y, z } = this.player!.position
    const toBody = Math.hypot(
      pose.position.x - x,
      pose.position.y - y - PLAYER_DIMENSIONS.eyeHeight,
      pose.position.z - z,
    )
    this.#hitSurface(pose, toBody + this.shotReach)
    this.destructionSystem?.fire(pose, toBody + this.shotReach)
    this.link?.act({ ...shot, reach: toBody + this.shotReach })
  }

  #joinSession() {
    const { session } = this
    if (!session?.code || session.code === 'LOCAL') return
    const context: LinkContext = {
      gunfire: ({ weapon, aim, beams, particles }) => {
        // Sent by another machine: only lists are drawn, and short ones.
        if (!Array.isArray(beams) || !Array.isArray(particles)) return
        const from = beams[0]?.from ?? particles[0]
        if (from && [from.x, from.y, from.z].every(Number.isFinite)) {
          this.audio?.play(`shot-${weapon}`, from, 0.8)
        }
        this.remoteShotView?.fire({
          effects: {
            ...(SHOT_EFFECTS[weapon] ?? DEFAULT_SHOT_EFFECTS),
            casing: null,
          },
          aim,
          beams: beams.slice(0, 64),
          particles: particles.slice(0, 64),
        })
      },
      ghostRound: (round) => {
        const { x, y, z } = round ?? {}
        if (![x, y, z].every(Number.isFinite)) return
        const ghost = this.ghostRounds?.spawn({
          ...round,
          damage: 0,
          payloads: [],
          source: null,
        })
        if (ghost) ghost.ghost = true
      },
      clearRounds: (x, y, z) => this.ghostRounds?.clearStuck(x, y, z),
      boom: (x, y, z, radius) => this.explosionView?.boom(x, y, z, radius),
      session,
      events: this.events,
      player: this.player!,
      world: this.world,
      weapons: this.weaponRegistry,
      enemies: () => this.enemySystem!,
      progression: () => this.progression!,
      loot: () => this.loot!,
      ground: () => this.groundWeapons,
      destruction: () => this.destructionSystem,
      missile: () => this.missileSystem,
      drop: () => this.drop,
      dropAction: (from, action) => this.#askDrop(from, action),
      rejoin: (id) => {
        const place = this.#parked.get(id) ?? null
        this.#parked.delete(id)
        const kit = place ? place.kit : (this.#waitingKits.shift() ?? null)
        const blasts = [...(this.destructionSystem?.history ?? [])]
        return place || kit || blasts.length > 0 ? { kit, place, blasts } : null
      },
      restore: ({ kit, place, blasts }) => {
        if (kit) this.#restoreKit(kit)
        if (place) placePlayer(this.player!, place)
        this.#replayBlasts(blasts)
      },
      park: (id, parked) => this.#parked.set(id, parked),
      checkpoint: (others) => {
        const { player, progression } = this
        if (!player || !progression || progression.phase === 'idle') return null
        return captureRun(this.#checkpointRun(), this.difficulty.id, [
          ...this.#parked,
          ...others,
          [session.id, parkedPlayer(player)],
        ])
      },
      end: () => {
        this.#publishHud()
        // A menu may be open over the run.
        this.#applyState(GAME_STATES.PLAYING)
        this.endRun()
      },
    }
    this.link = session.isHost
      ? createHostLink(context)
      : createGuestLink(context)
    this.#stopTakeOver = session.receive((message) => {
      if (message.type === 'promoted') this.#takeOver(context, message.present)
    })
  }

  /** A player who fell is back when the next wave starts. */
  #reviveForWave() {
    const player = this.player
    if (!player) return
    // Every wave gives the second winds back.
    if (player.alive) player.winds = SECOND_WINDS
    if (!this.link || player.alive) return
    const { x = 0, z = 0 } = this.world.spawn ?? {}
    player.reset({ position: { x, y: this.world.heightAt(x, z), z } })
    this.#giveStartingWeapons()
    this.#announceWeapon()
  }

  /** Films the freed kingdom once the king is down; `true` while it does. */
  #liberate(dt: number) {
    const camera = this.cameraManager?.camera
    if (!camera || !this.world.kingdom) return false
    const enemies = this.enemySystem?.enemies ?? []
    this.#liberation.update(
      dt,
      enemies.some((enemy) => enemy instanceof KingZombie && enemy.alive),
      camera,
      [
        this.worldView instanceof KingdomView ? this.worldView : null,
        this.skyView,
      ],
    )
    return this.#liberation.filming
  }

  /** Characters of the players on the other machines. */
  #updateOthers(dt: number) {
    const others = this.link?.others ?? []
    for (const [other, view] of this.otherViews) {
      if (others.includes(other)) continue
      view.dispose()
      this.otherViews.delete(other)
      this.#playerTags.get(other)?.dispose()
      this.#playerTags.delete(other)
    }
    if (!this.modelFactory || !this.sceneManager) return
    for (const other of others) {
      let view = this.otherViews.get(other)
      if (!view) {
        view = new SoldierView({ modelFactory: this.modelFactory })
        this.sceneManager.add(view.group)
        void view.load().catch((error: unknown) => {
          this.characterLoadError = error
        })
        this.otherViews.set(other, view)
      }
      // A player's number is their seat plus one.
      view.skins = this.session?.skinsOf(other.id - 1) ?? {}
      this.#showHandling(view, other)
      view.update(dt, other)
      // A fallen player stays on the ground until they spectate.
      view.group.visible = other.alive || !other.out
      this.#tag(view, other)
    }
  }

  /** Who a teammate is and how they are doing, over their head. */
  #tag(view: SoldierView, other: Player) {
    if (typeof document === 'undefined') return
    let tag = this.#playerTags.get(other)
    if (!tag) {
      tag = new PlayerTag(`JOUEUR ${other.id}`)
      this.#playerTags.set(other, tag)
      view.group.add(tag.sprite)
    }
    tag.update(other.alive ? other.hp / other.maxHp : 0)
    const { x, y, z } = other.position
    tag.sprite.position.set(x, y + TAG_HEIGHT, z)
  }

  /** A teammate shoots, strikes and reloads where the others can see it. */
  #showHandling(view: SoldierView, other: Player) {
    const { shots, reloads, reloadSeconds } = other.handling
    const seen = this.#handled.get(other)
    this.#handled.set(other, { shots, reloads })
    const id = other.weaponry.current?.id
    // Nothing of what happened before they were first seen.
    if (!seen || !id) return
    if (reloads > seen.reloads) {
      view.arms.act(reloadSteps(reloadSeconds, null))
    } else if (shots > seen.shots) {
      const arm = KINGDOM_ARMS[id]
      if (WEAPONS.find((weapon) => weapon.id === id)?.melee) {
        view.arms.swing('stab')
      } else {
        view.arms.shoot(!!arm?.shells)
      }
    }
  }

  /**
   * Build the run-scoped combat stack. Order matters: the explosion, status
   * and projectile systems are created first so the combat system can route
   * every payload to its owner, and the projectile system resolves impacts
   * through the combat system.
   */
  #createCombatSystems(seed: string) {
    const events = this.events
    this.explosionSystem = new ExplosionSystem({
      events,
      world: this.world,
      getEnemies: () => this.enemySystem?.enemies ?? [],
      getPlayer: () => this.player,
      damageCollider: null,
    })
    this.statusEffectSystem = new StatusEffectSystem({
      capabilities: this.weaponRegistry.capabilities,
      events,
    })
    this.projectileSystem = new ProjectileSystem({
      events,
      world: this.world,
      getEnemyViews: () => this.combatSystem?.collectEnemyViews() ?? [],
      onImpact: (projectile, record) =>
        this.combatSystem?.handleProjectileImpact(projectile, record),
      onSpawn: (round) => {
        // What it hits and how much it hurts stay on this machine.
        const {
          definitionId: _definition,
          weaponId,
          source: _source,
          payloads: _payloads,
          ...path
        } = round
        this.link?.act({
          type: 'round',
          round: { ...path, weaponId: weaponId ?? undefined },
        })
      },
    })
    this.ghostRounds = new ProjectileSystem({
      world: this.world,
      getEnemyViews: () => this.combatSystem?.collectEnemyViews() ?? [],
    })
    this.combatSystem = new CombatSystem({
      player: this.player!,
      input: this.input,
      world: this.world,
      registry: this.weaponRegistry,
      events,
      explosions: this.explosionSystem,
      projectiles: this.projectileSystem,
      statuses: this.statusEffectSystem,
      getEnemies: () => this.enemySystem?.enemies ?? [],
      random: () => this.rng!.next(),
    })
    // Its own stream: enemies never shift the weapon draws of a seed.
    const enemyRng = new SeededRandom(hashSeed(`enemy:${seed}`))
    this.enemySystem = new EnemySystem({
      events,
      world: this.world,
      getPlayer: () => this.player,
      getPlayers: () =>
        this.player ? [this.player, ...(this.link?.others ?? [])] : [],
      random: () => enemyRng.next(),
      difficulty: this.difficulty,
      spawnTime: (kind) => SPAWN_DURATIONS[spawnStyleOf(kind)],
    })
    this.#createProgression(seed)
    if (this.sceneManager) {
      this.placeholderView = new PlaceholderView()
      this.sceneManager.add(this.placeholderView.group)
      this.lootView = new LootView({
        load: this.#lootModels(),
        heightAt: (x, z) => this.world.heightAt(x, z),
      })
      this.sceneManager.add(this.lootView.group)
      if (this.modelFactory) {
        this.chestWeaponsView = new GroundWeaponsView(this.modelFactory)
        this.sceneManager.add(this.chestWeaponsView.group)
      }
      this.bossAuraView = new BossAuraView()
      this.sceneManager.add(this.bossAuraView.group)
      this.enemyView = new EnemyView({
        load: this.#enemyModels(),
        heightAt: (x, z) => this.world.heightAt(x, z),
      })
      this.sceneManager.add(this.enemyView.group)
      this.#liberation = new Liberation()
      this.stationView = new StationView()
      this.sceneManager.add(this.stationView.group)
      this.grenadeArcView = new GrenadeArcView()
      this.sceneManager.add(this.grenadeArcView.group)
      this.explosionView = new ExplosionView()
      this.sceneManager.add(this.explosionView.group)
      this.zombieShots = new ZombieShotsView()
      this.sceneManager.add(this.zombieShots.group)
      if (typeof document !== 'undefined') {
        this.damageNumbers = new DamageNumbersView()
        this.shotView = new ShotEffectsView({
          surfaceAt: (from, to) => this.#surfaceStruck(from, to),
          heightAt: (x, z) => this.world.heightAt(x, z),
        })
        this.sceneManager.add(this.shotView.group)
        this.remoteShotView = new ShotEffectsView({
          surfaceAt: (from, to) => this.#surfaceStruck(from, to),
          heightAt: (x, z) => this.world.heightAt(x, z),
        })
        this.sceneManager.add(this.remoteShotView.group)
        this.sceneManager.add(this.damageNumbers.group)
      }
    }
  }

  /** Loader of the enemy models, none without a browser. */
  #lootModels() {
    const { assets, assetManager } = this
    if (!assets || !assetManager) return undefined
    return (name: string) => {
      const id = `loot-model:${name}`
      if (!assetManager.has(id)) {
        assetManager.register(id, `models/loot/${name}.glb`)
      }
      return assetManager.load(id) as Promise<GltfResource>
    }
  }

  #enemyModels() {
    const { assets, assetManager } = this
    if (!assets || !assetManager) return undefined
    return (kind: string) => {
      const id = `enemy-model:${kind}`
      if (!assetManager.has(id)) {
        assetManager.register(id, `models/enemies/${kind}.glb`)
      }
      return assetManager.load(id) as Promise<GltfResource>
    }
  }

  #createProgression(seed: string) {
    const { difficulty } = this
    const waveRng = new SeededRandom(hashSeed(`waves:${seed}`))
    const lootRng = new SeededRandom(hashSeed(`loot:${seed}`))
    const progression = new ProgressionSystem({
      events: this.events,
      world: this.world,
      enemies: this.enemySystem!,
      getPlayer: () => this.player,
      getTarget: () => this.link?.others.find(({ alive }) => alive) ?? null,
      getPlayers: () =>
        this.player ? [this.player, ...(this.link?.others ?? [])] : [],
      playerCount: () => 1 + (this.link?.others.length ?? 0),
      difficulty,
      random: () => waveRng.next(),
    })
    this.progression = progression
    this.loot = new LootSystem({
      events: this.events,
      world: this.world,
      difficulty,
      random: () => lootRng.next(),
      // Every chest model has its opening clip.
      hasAnimation: () => true,
      wave: () => progression.wave,
      context: () =>
        this.player && {
          player: this.player,
          weapons: this.weaponRegistry,
          ammoFactor: difficulty.startAmmo,
          addScore: (points) => progression.addScore(points),
          drop: (weapon) => {
            const { x, y, z } = this.player!.position
            this.groundWeapons?.add(weapon, x, y, z)
          },
        },
    })
    if (this.world.kingdom) {
      this.vending = new VendingSystem({
        seed,
        world: this.world,
        kills: () => this.enemySystem?.kills ?? 0,
        wave: () => progression.wave,
        bare: true,
      })
    } else if (this.world.layout) {
      this.vending = new VendingSystem({
        seed,
        world: this.world,
        kills: () => this.enemySystem?.kills ?? 0,
        wave: () => progression.wave,
      })
      this.#armOrders(seed)
    }
    this.interaction.register?.('vending-machine', {
      enabled: ({ player }) => this.vending?.near(player.position, player.yaw),
      interact: ({ player }) => {
        const machine = this.vending?.near(player.position, player.yaw)
        if (!machine) return false
        const context: RewardContext = {
          player,
          weapons: this.weaponRegistry,
          ammoFactor: difficulty.startAmmo,
          addScore: () => {},
          drop: (weapon) => {
            const { x, y, z } = player.position
            this.groundWeapons?.add(weapon, x, y, z)
          },
        }
        if (machine.kind === 'weapon' || machine.kind === 'upgrade') {
          this.openShop()
          return true
        }
        const served = this.vending!.buy(machine, context)
        this.#notify(served ? 'RAVITAILLÉ' : 'DISPONIBLE À LA PROCHAINE VAGUE')
        if (served) this.#announceWeapon()
        return true
      },
    })
    this.interaction.register?.('station', {
      enabled: ({ player }) =>
        Boolean(this.stations.near(player.position, player.yaw)),
      interact: ({ player }) => {
        const station = this.stations.near(player.position, player.yaw)
        if (!station) return false
        this.stationView?.use(station.kind)
        this.openShop()
        return true
      },
    })
    this.interaction.register?.('loot-chest', {
      enabled: ({ player }) =>
        Boolean(this.loot?.chestNear(player.position, player.yaw)),
      interact: ({ player }) => {
        const chest = this.loot?.chestNear(player.position, player.yaw)
        return chest ? this.loot!.open(chest) : false
      },
    })
  }

  #armOrders(seed: string) {
    this.orders = new SupplyOrders({
      seed,
      wave: () => this.progression!.wave,
      loot: this.difficulty.loot,
      pay: (item, price, weapon) => this.#charge(item, price, weapon),
      isFreeSpot: (x, z) =>
        this.world.spawnManager.isFreeSpot(x, z, VENDING.radius),
    })
    this.interaction.register?.('supply-crate', {
      enabled: ({ player }) => Boolean(this.orders?.crateNear(player.position)),
      interact: ({ player }) => {
        const crate = this.orders?.crateNear(player.position)
        if (!crate) return false
        this.#openCrate(crate, player)
        return true
      },
    })
    if (!this.sceneManager || !this.assets) return
    this.deliveryView = new DeliveryView({
      heightAt: (x, z) => this.world.heightAt(x, z),
    })
    this.sceneManager.add(this.deliveryView.group)
  }

  /** Takes `price` in fictive ROY, or in real ones when they are set up. */
  async #charge(
    item: string,
    price: number,
    weapon?: { id: string; rarity: number },
  ): Promise<PaymentResult> {
    const wallet = this.#royWallet
    if (wallet) return wallet.pay(item, this.progression!.wave, weapon)
    return this.vending!.pay(price) ? 'paid' : 'insufficient'
  }

  /** Buy at the station the player stands at; the screen stays open. */
  async buyAtStation(order: StationOrder) {
    const { player, progression } = this
    if (this.state !== GAME_STATES.SHOP || !player || !progression) return
    if (this.#paying) return
    const deal = this.#deal(player, order)
    if (!deal) return
    this.#paying = true
    const result = await this.#charge(deal.item, deal.price, deal.weapon)
    this.#paying = false
    // The run may have ended while the server answered.
    if (this.player !== player) return
    if (result === 'paid') {
      deal.give()
      this.audio?.play('purchase')
      if (order.type !== 'reroll') this.#announceWeapon()
    }
    this.#notify(result === 'paid' ? 'ACHETÉ' : PAYMENT_NOTICES[result])
    this.#publishHud()
  }

  /** What an order costs and hands over, `null` when it cannot be had. */
  #deal(player: Player, order: StationOrder) {
    if (order.type === 'tune') {
      const weapon = player.weaponry.weapons[order.slot]
      const level = weapon?.tunes[order.stat] ?? 0
      if (!weapon || level >= TUNE_LEVELS) return null
      const priced = { id: weapon.id, rarity: weapon.rarityIdx }
      return {
        item: `tune-${order.stat}`,
        price: tunePrice(order.stat, priced, this.progression!.wave),
        weapon: priced,
        give: () => weapon.tune(order.stat, player.mods),
      }
    }
    if (order.type === 'rarity') {
      const weapon = player.weaponry.weapons[order.slot]
      if (!weapon || weapon.rarityIdx >= RARITIES.length - 1) return null
      const priced = { id: weapon.id, rarity: weapon.rarityIdx }
      return {
        item: 'forge',
        price: upgradePrice(priced, this.progression!.wave),
        weapon: priced,
        give: () => weapon.upgradeRarity(priced.rarity + 1),
      }
    }
    if (order.type === 'weapon') {
      const offer = this.#armoryOffers(player)[order.index]
      // Thrown on the ground, it is for whoever picks it up.
      if (!offer || (offer.owned && !order.drop)) return null
      return {
        item: 'armory',
        price: weaponPrice(offer, this.progression!.wave),
        weapon: { id: offer.id, rarity: offer.rarity },
        give: () => {
          const options = {
            rarityIdx: offer.rarity,
            ammoFactor: this.difficulty.startAmmo,
            mods: player.mods,
          }
          if (order.drop) {
            const { x, y, z } = player.position
            this.groundWeapons?.add(
              this.weaponRegistry.createInstance(offer.id, options),
              x,
              y,
              z,
            )
          } else {
            player.weaponry.giveWeapon(this.weaponRegistry, offer.id, options)
          }
        },
      }
    }
    if (order.type === 'reroll') {
      const { wave } = this.progression!
      return {
        item: 'reroll',
        price: rerollPrice(wave),
        weapon: undefined,
        give: () => {
          this.#rerolls = { wave, count: this.#rerollCount(wave) + 1 }
        },
      }
    }
    const kind = order.type
    const { carried } = SUPPLIES[kind]
    const price = supplyPrice(kind, this.progression!.wave)
    if (kind === 'ammo') {
      const weapon = player.weaponry.current
      if (!weapon || weapon.ammoMax === Infinity) return null
      if (weapon.ammo >= weapon.ammoMax) return null
      return {
        item: kind,
        price,
        weapon: undefined,
        give: () => void weapon.addAmmo(weapon.ammoMax),
      }
    }
    if (player.supplies[kind] >= carried!) return null
    return {
      item: kind,
      price,
      weapon: undefined,
      give: () => void (player.supplies[kind] += 1),
    }
  }

  #rerollCount(wave: number) {
    return this.#rerolls.wave === wave ? this.#rerolls.count : 0
  }

  /** The weapons on sale during this break, the same for the whole of it. */
  #armoryOffers(player: Player) {
    const wave = this.progression!.wave
    const random = new SeededRandom(
      hashSeed(`armory:${this.seed}:${wave}:${this.#rerollCount(wave)}`),
    )
    const ids = Object.keys(KINGDOM_ARMS).filter((id) => id !== KNIFE_ID)
    const best = Math.min(RARITIES.length - 1, Math.floor(wave / 10))
    return Array.from({ length: STATION.offers }, () => {
      const [id] = ids.splice(Math.floor(random.next() * ids.length), 1)
      return {
        id: id!,
        rarity: Math.floor(random.next() * (best + 1)),
        owned: player.weaponry.weapons.some((weapon) => weapon?.id === id),
      }
    })
  }

  /** `null` while ROY is not set up: the run then plays with fictive ones. */
  get #royWallet() {
    return this.#wallet?.enabled ? this.#wallet : null
  }

  /** Pay the local player when the wave they fought is over. */
  #rewardWave() {
    const phase = this.progression?.phase ?? null
    const cleared =
      this.#lastPhase === 'fighting' &&
      (phase === 'break' || phase === 'choosing')
    this.#lastPhase = phase
    if (!cleared || !this.world.kingdom) return
    const { wave } = this.progression!
    const wallet = this.#royWallet
    if (wallet) {
      void wallet.reward(wave).then((amount) => {
        if (amount > 0) this.#notify(`+${amount} ROY`)
      })
    } else if (this.vending) {
      this.vending.earn(waveReward(wave))
      this.#notify(`+${waveReward(wave)} ROY`)
    }
  }

  /** Stand the stations up for the break, take them away for the wave. */
  #updateStations(player: Player) {
    const open =
      Boolean(this.world.kingdom) && this.progression?.phase === 'break'
    const standing = this.stations.stations.length > 0
    if (open && !standing && player.alive) {
      this.stations.deploy(this.world, player.position, player.yaw)
      this.#stationWalls = this.stations.stations.map((station) => {
        const wall = new Collider(stationBox(station))
        this.world.addCollider(wall)
        return wall
      })
    } else if (!open && standing) {
      this.#clearStations()
    }
  }

  #clearStations() {
    if (this.state === GAME_STATES.SHOP && this.world.kingdom) this.closeShop()
    for (const wall of this.#stationWalls) this.world.removeCollider(wall)
    this.#stationWalls = []
    this.stations.clear()
  }

  /** The grenade and medkit keys. */
  #useSupplies(player: Player, dt: number) {
    const pressed = (action: string) => this.input?.wasPressed?.(action)
    this.#useGrenade(player, dt)
    if (
      player.alive &&
      pressed(INPUT_ACTIONS.MEDKIT) &&
      player.supplies.medkit > 0 &&
      player.hp < player.maxHp
    ) {
      player.supplies.medkit -= 1
      player.heal(Math.round(player.maxHp * MEDKIT_HEAL))
    }
  }

  /**
   * The key takes the grenade in hand; the trigger held shows where it goes,
   * let go throws it.
   */
  #useGrenade(player: Player, dt: number) {
    const hand = this.#grenade
    const weapon = player.weaponry.current
    if (!player.alive || (hand.phase && weapon !== this.#grenadeOver)) {
      hand.stow()
    } else if (this.input?.wasPressed?.(INPUT_ACTIONS.GRENADE)) {
      hand.toggle(player.supplies.grenade)
      if (hand.phase) {
        this.#grenadeOver = weapon
        // The reload under way is dropped with the weapon.
        player.weaponry.reloadT = 0
      }
    }
    const thrown = hand.update(dt, {
      pressed: Boolean(this.input?.wasPressed?.(INPUT_ACTIONS.FIRE)),
      held: Boolean(this.input?.isDown?.(INPUT_ACTIONS.FIRE)),
    })
    if (thrown && this.combatSystem?.throwOnce('grenade')) {
      player.supplies.grenade -= 1
    }
    this.#showGrenade()
  }

  #showGrenade() {
    const { phase } = this.#grenade
    if (this.combatSystem) this.combatSystem.handsBusy = phase !== null
    this.weaponView?.grenade(phase)
    const arc =
      phase === 'aiming' ? this.combatSystem?.throwArc('grenade') : null
    if (arc) this.grenadeArcView?.show(arc.points, arc.radius)
    else this.grenadeArcView?.hide()
  }

  /** Raise the weapon of a slot by one rarity, at an upgrade machine. */
  async upgradeWeapon(slot: number) {
    const { vending, player, progression } = this
    if (this.state !== GAME_STATES.SHOP || !vending || !player) return
    const weapon = player.weaponry.weapons[slot]
    if (!weapon || weapon.rarityIdx >= RARITIES.length - 1 || this.#paying) {
      return
    }
    const giveBack = this.orders?.holdUpgrade()
    if (!giveBack) return
    const priced = { id: weapon.id, rarity: weapon.rarityIdx }
    this.#paying = true
    const result = await this.#charge(
      'upgrade',
      upgradePrice(priced, progression!.wave),
      priced,
    )
    this.#paying = false
    if (this.vending !== vending) return
    if (result !== 'paid') giveBack()
    if (result === 'paid') {
      weapon.upgradeRarity(priced.rarity + 1)
      this.#announceWeapon()
    }
    this.#notify(result === 'paid' ? 'ARME AMÉLIORÉE' : PAYMENT_NOTICES[result])
    this.#publishHud()
  }

  #openCrate(crate: Delivery, player: Player) {
    this.orders!.claim(crate, {
      player,
      weapons: this.weaponRegistry,
      ammoFactor: this.difficulty.startAmmo,
      addScore: () => {},
      drop: (weapon) => {
        const { x, y, z } = player.position
        this.groundWeapons?.add(weapon, x, y, z)
      },
    })
    this.#notify('LIVRAISON RÉCUPÉRÉE')
    this.#announceWeapon()
  }

  /** The player opens a weapon machine: free the pointer for its offers. */
  openShop() {
    this.#transition('openShop')
    this.input?.exitPointerLock?.()
    if (this.player) this.#publishHud()
  }

  /** Buy one of the offers on screen; the screen stays open. */
  async orderSupply(index: number) {
    const { orders, player } = this
    if (this.state !== GAME_STATES.SHOP || !orders || !player) return
    const result = await orders.order(index, player.position, player.yaw)
    // The run may have ended while the server answered.
    if (!result || this.orders !== orders) return
    this.#notify(result === 'paid' ? 'DRONE EN ROUTE' : PAYMENT_NOTICES[result])
    this.#publishHud()
  }

  closeShop() {
    this.#assertTransition('closeShop')
    this.input?.endFrame?.()
    this.#applyState(TRANSITIONS.closeShop.to)
    this.input?.requestPointerLock?.()
  }

  #armProjectiles() {
    if (!this.sceneManager || !this.assets) return
    this.projectileView = new ProjectileView()
    this.sceneManager.add(this.projectileView.group)
  }

  /** The machines as the view draws them, built once a run. */
  get #machineModels() {
    return (this.#machines ??= this.vending?.machines.map(
      ({ kind, ...machine }) => ({
        ...machine,
        model: MACHINES[kind].model,
        // Its front, towards -Z in the model, faces the middle of the map.
        yaw: Math.atan2(machine.x, machine.z),
      }),
    ))
  }

  #showWorld() {
    if (!this.sceneManager) return
    const { kingdom } = this.world
    this.worldView = kingdom
      ? new KingdomView(kingdom)
      : new WorldView(
          // Only generated maps are ever rendered.
          this.world as ViewWorld,
          this.assets ?? undefined,
        )
    this.sceneManager.add(this.worldView.group)
    this.renderer?.applyTheme?.(this.world.theme!)
    if ((this.world.layout || kingdom) && this.cameraManager) {
      // The far side of the dome must not be clipped.
      this.cameraManager.camera.far = this.world.halfExtent * 2
      this.cameraManager.camera.updateProjectionMatrix()
    }
    if (!this.overview || !this.cameraManager) return
    const { camera } = this.cameraManager
    const half = this.world.halfExtent
    camera.position.set(0, half * 1.9, half * 1.25)
    camera.lookAt(0, 0, half * 0.1)
    camera.far = half * 6
    camera.updateProjectionMatrix()
    // The theme fog would hide the map from that far.
    if (this.renderer?.fog) this.renderer.fog.density = 0
  }

  #armDestruction() {
    const { layout } = this.world ?? {}
    if (!layout) return
    const placed = planModels(this.world.structures, layout.biome.id)
    this.destructionSystem = new DestructionSystem({
      world: this.world,
      events: this.events,
      panes: glassPanes(placed, layout.decor),
    })
    if (!this.worldView) return
    this.destructionView = new DestructionView({
      events: this.events,
      world: this.worldView as WorldView,
      lights: () => this.lightsView,
      heightAt: (x, z) => this.world.heightAt(x, z),
      texture: this.assets?.texture,
    })
    this.sceneManager!.add(this.destructionView.group)
    const theme = this.world.theme!
    this.rubbleView = new RubbleView({
      events: this.events,
      heightAt: (x, z) => this.world.heightAt(x, z),
      // Over the masonry texture, pale tints; flat theme colours without it.
      colors: this.assets
        ? { wall: 0xe8e0d2, roof: 0x9a8f86, furniture: 0xa8825a }
        : {
            wall: theme.walls[0],
            roof: theme.walls[3],
            furniture: theme.walls[2],
          },
      texture: this.assets?.texture(BOXES.wall!),
    })
    this.sceneManager!.add(this.rubbleView.group)
  }

  #armMissile() {
    const launcher = this.world?.layout?.launcher
    if (!launcher) return
    const heightAt = (x: number, z: number) => this.world.heightAt(x, z)
    this.missileSystem = new MissileSystem({
      launcher,
      halfExtent: this.world.halfExtent,
      heightAt,
      events: this.events,
      // On a guest, the host alone applies the blast to the enemies.
      actors: () => [
        this.player!,
        ...(this.link?.role === 'guest'
          ? []
          : [
              ...(this.link?.others ?? []),
              ...(this.enemySystem?.enemies ?? []),
            ]),
      ],
      destruction: this.destructionSystem,
    })
    if (!this.sceneManager || !this.assets) return
    this.missileView = new MissileView({
      system: this.missileSystem,
      events: this.events,
      heightAt,
    })
    this.sceneManager.add(this.missileView.group)
  }

  // ponytail: comes back at the spawn, until the end screen exists.
  #updateRespawn(dt: number) {
    const player = this.player!
    if (player.alive) {
      this.deadTimer = 0
      return
    }
    // In a session those who are out wait for the next wave; the host ends
    // the run.
    const waves = this.progression && this.progression.phase !== 'idle'
    if (this.link && player.out) return
    this.deadTimer += dt
    if (this.deadTimer < RESPAWN_SECONDS) return
    this.deadTimer = 0
    if ((waves || this.link) && player.revive()) {
      this.#notify('SECOND SOUFFLE')
      return
    }
    // A death ends a run with waves (legacy `endGame(false)`).
    if (waves) {
      this.#publishHud()
      this.endRun()
      return
    }
    const { x = 0, z = 0 } = this.world.spawn ?? {}
    player.reset({ position: { x, y: this.world.heightAt(x, z), z } })
    // The reset empties the inventory.
    this.#giveStartingWeapons()
    this.#announceWeapon()
  }

  /**
   * Who the camera follows: the player, or one still standing once they are
   * out. A shot moves on to the next.
   */
  #watched() {
    const player = this.player!
    const standing = this.link?.others.filter((other) => other.alive) ?? []
    if (!player.out || standing.length === 0) return player
    return standing[this.watching % standing.length]
  }

  /** Right button: aim down sights, with the zoom of the weapon when it has one. */
  #updateAim() {
    const player = this.player!
    const stats = player.weaponry.current?.definition.stats
    const aiming = Boolean(
      stats &&
      !stats.melee &&
      !stats.thrown &&
      !this.#grenade.phase &&
      SHOT_EFFECTS[player.weaponry.current!.id]?.aim !== null &&
      player.alive &&
      this.input?.isDown?.(INPUT_ACTIONS.AIM),
    )
    this.weaponState.aiming = aiming
    if (this.player) this.player.handling.aiming = aiming
    this.weaponState.sprinting = player.movement.sprinting
    const zoom = stats?.zoom && stats.zoom > 1 ? stats.zoom : AIM_ZOOM
    this.cameraController?.setZoom?.(aiming ? zoom : 1)
  }

  #publishHud() {
    const { missileSystem: missile } = this
    const player = this.player!
    const { x, z } = player.position
    const degrees = (-player.yaw * 180) / Math.PI
    const pickup = this.groundWeapons?.nearest(player.position, player.yaw)
    this.events.emit(CORE_EVENTS.HUD_UPDATED, {
      scope: this.#scope,
      drop: this.#dropHud(),
      nightVision: this.nightVision,
      pickup: pickup
        ? WEAPONS.find(({ id }) => id === pickup.runtime.id)!.name
        : null,
      dashCooldown: player.movement.dashCd,
      fps: this.loop.fps ?? 0,
      run: this.#runHud(),
      chestInReach: Boolean(this.loot?.chestNear(player.position, player.yaw)),
      credits: this.#royWallet
        ? this.#royWallet.balance
        : (this.vending?.credits ?? null),
      machine: this.#machineInReach(player),
      supplies: this.world.kingdom ? { ...player.supplies } : null,
      station: this.#stationInReach(player),
      order: this.#orderInReach(player),
      upgrade: this.#upgradeInReach(player),
      crateInReach: Boolean(this.orders?.crateNear(player.position)),
      life: {
        winds: player.winds,
        reviveIn:
          player.alive || player.out
            ? null
            : Math.max(0, RESPAWN_SECONDS - this.deadTimer),
        out: player.out,
        watching: this.#watched() !== player,
      },
      swaps: Boolean(
        pickup &&
        player.weaponry.weapons[
          SIDEARMS.has(pickup.runtime.id) ? SIDE_SLOT : MAIN_SLOT
        ],
      ),
      minimap: minimapAround(this.world, player.position),
      position: { x: Math.round(x), z: Math.round(z) },
      heading: ((degrees % 360) + 360) % 360,
      health: { current: Math.ceil(player.hp), max: player.maxHp },
      guard: Math.ceil(player.guard),
      hurt: this.hurtCount,
      dead: !player.alive,
      weapons: {
        activeSlot: player.weaponry.curW,
        items: player.weaponry.weapons.map((weapon) => {
          if (!weapon) return null
          const { name, type } = WEAPONS.find(({ id }) => id === weapon.id)!
          // The melee weapon has no ammunition counter.
          const counted = weapon.mag !== Infinity
          const mode = WEAPON_MODES[weapon.id]?.[weapon.mode]
          return {
            name: mode ? `${name} · ${mode.name}` : name,
            type,
            model: WEAPON_MODELS[weapon.id].model,
            stats: weaponStats(weapon.id),
            rarity: { name: weapon.rarity.name, color: weapon.rarity.css },
            magazine: counted ? weapon.mag : undefined,
            reserve: counted ? weapon.ammo : undefined,
          }
        }),
      },
      mapLimit: Math.floor(this.world.halfExtent),
      launcher: missile && {
        x: Math.round(missile.launcher.x),
        z: Math.round(missile.launcher.z),
        phase: missile.phase,
        rearmSeconds: Math.ceil(missile.rearmLeft),
        inRange: missile.isNear(player.position),
      },
    } satisfies HudUpdate)
  }

  #stationInReach(player: Player): HudStation | null {
    const station = this.stations.near(player.position, player.yaw)
    if (!station) return null
    const carried = player.weaponry.weapons
    if (station.kind === 'workbench') {
      return {
        kind: station.kind,
        weapons: carried.flatMap((weapon, slot) =>
          weapon
            ? {
                slot,
                name: weaponName(weapon.id),
                image: weaponIcon(weapon.id),
                level: Math.max(0, ...Object.values(weapon.tunes)),
                rarity: hudRarity(weapon.rarityIdx),
                upgrade:
                  weapon.rarityIdx < RARITIES.length - 1
                    ? {
                        to: hudRarity(weapon.rarityIdx + 1),
                        price: upgradePrice(
                          { id: weapon.id, rarity: weapon.rarityIdx },
                          this.progression!.wave,
                        ),
                      }
                    : null,
              }
            : [],
        ),
        tunes: Object.fromEntries(
          carried.flatMap((weapon, slot) =>
            weapon
              ? [[slot, hudTunes(weapon, player.mods, this.progression!.wave)]]
              : [],
          ),
        ),
      }
    }
    if (station.kind === 'armory') {
      const wave = this.progression!.wave
      return {
        kind: station.kind,
        offers: this.#armoryOffers(player).map((offer, index) => ({
          id: String(index),
          name: weaponName(offer.id),
          detail: RARITIES[offer.rarity]!.name,
          price: weaponPrice(offer, wave),
          image: weaponIcon(offer.id),
          sold: offer.owned ? 'DÉJÀ SUR VOUS' : null,
        })),
        canThrow: Boolean(this.link),
        reroll: rerollPrice(wave),
      }
    }
    return {
      kind: station.kind,
      offers: (Object.keys(SUPPLIES) as SupplyKind[]).map((kind) => {
        const { name, carried: max } = SUPPLIES[kind]
        const count = kind === 'ammo' ? 0 : player.supplies[kind]
        return {
          id: kind,
          name,
          detail: max ? `${count} / ${max}` : '',
          price: supplyPrice(kind, this.progression!.wave),
          image: `/assets/ui/stations/${kind}.png`,
          sold: this.#deal(player, { type: kind }) ? null : 'PLEIN',
        }
      }),
    }
  }

  #machineInReach(player: Player) {
    const machine = this.vending?.near(player.position, player.yaw)
    if (machine?.kind !== 'ammo' && machine?.kind !== 'shield') return null
    return { kind: machine.kind, used: this.vending!.used(machine.kind) }
  }

  #orderInReach(player: Player): HudUpdate['order'] {
    const { orders } = this
    const machine = this.vending?.near(player.position, player.yaw)
    if (!orders || machine?.kind !== 'weapon') return null
    return {
      offers: orders.offers().map(({ content, price, taken }) => ({
        label: this.#supplyLabel(content),
        image: supplyImage(content),
        detail: this.#supplyDetail(content),
        price,
        taken,
      })),
      left: orders.left,
      opensAt: orders.opensAt,
    }
  }

  #upgradeInReach(player: Player): HudUpdate['upgrade'] {
    const machine = this.vending?.near(player.position, player.yaw)
    const { orders } = this
    if (!orders || machine?.kind !== 'upgrade') return null
    const carried = orders.open ? player.weaponry.weapons : []
    const weapons = carried.flatMap((weapon, slot) => {
      if (!weapon) return []
      const { id, rarityIdx: rarity, rarity: current } = weapon
      const next = RARITIES[rarity + 1]
      return {
        slot,
        label: WEAPONS.find((entry) => entry.id === id)!.name,
        image: supplyImage({ type: 'weapon', weaponId: id }),
        detail: next
          ? `${current.name} → ${next.name}`
          : `${current.name} · rareté maximale`,
        price: next
          ? upgradePrice({ id, rarity }, this.progression!.wave)
          : null,
      }
    })
    return { weapons, left: orders.upgradesLeft, opensAt: orders.opensAt }
  }

  #supplyDetail({ type }: SupplyContent) {
    if (type === 'weapon') return 'Arme livrée chargée'
    return type === 'ammo'
      ? 'Recharge les réserves de vos armes'
      : 'Bouclier complet'
  }

  #supplyLabel({ type, weaponId, rarity }: SupplyContent) {
    if (type !== 'weapon') {
      return type === 'ammo' ? 'Caisse de munitions' : 'Kit de bouclier'
    }
    const { name } = WEAPONS.find(({ id }) => id === weaponId)!
    return `${name} (${RARITIES[rarity!].name})`
  }

  #notify(text: string) {
    this.notice = { text, left: NOTICE_SECONDS }
    this.hudTimer = 0
  }

  #runHud(): HudProgress | null {
    const { progression, enemySystem, loot, player } = this
    if (!progression || progression.phase === 'idle') return null
    const describe = ({ id, name, desc, col }: ModDefinition) => ({
      id,
      name,
      desc,
      col,
    })
    const enemies = enemySystem!.enemies.filter((enemy) => enemy.alive)
    return {
      wave: progression.wave,
      waveCount: WAVES.total,
      score: progression.score,
      kills: enemySystem!.kills,
      remaining: progression.pending + enemies.length,
      difficulty: this.difficulty.label,
      seed: this.seed,
      victory: progression.phase === 'completed',
      mods: MODS.filter(({ id }) => player!.mods.includes(id)).map(describe),
      offer: progression.offer.map(describe),
      notice: this.notice?.text ?? null,
      announcement: this.announcement && {
        wave: this.announcement.wave,
        total: this.announcement.total,
        headline: this.announcement.headline,
      },
      breakSeconds:
        progression.phase === 'break' ? Math.ceil(progression.breakLeft) : null,
      boss: describeBoss(enemies.find(isBoss)),
      chests: [
        ...minimapPoints(
          loot!.chests.filter((chest) => chest.container.state === 'closed'),
          player!.position,
        ).map(({ point, x, y }) => ({
          x,
          y,
          content:
            point.content.type === 'weapon'
              ? ('weapon' as const)
              : ('supply' as const),
        })),
        ...minimapPoints(this.stations.stations, player!.position).map(
          ({ x, y }) => ({ x, y, content: 'supply' as const }),
        ),
      ],
      enemies: minimapPoints(
        enemies.map(({ kind, position }) => ({ kind, ...position })),
        player!.position,
      ).map(({ point, x, y }) => ({ x, y, type: point.kind })),
    }
  }

  #updateSky(dt: number) {
    // No sky over the map seen from above: it would hide it in fog.
    if (!this.renderer?.sunLight || !this.cameraManager || this.overview) return
    const { layout, kingdom } = this.world
    if (!layout && !kingdom) return
    if (!this.skyView) {
      this.skyView = new SkyView(kingdom ? KINGDOM_SKY : undefined)
      this.sceneManager!.add(this.skyView.group)
    }
    const sky = atmosphereAt(
      this.seed,
      layout?.biome.id ?? 'city',
      this.time,
      // The kingdom is held at dusk under its red sky.
      // The kingdom is reached by night, then the days go by.
      (kingdom
        ? {
            hour: (NIGHT_START + (this.time * 24) / DAY_SECONDS) % 24,
            weather: 'clear',
            ...this.forcedSky,
          }
        : this.forcedSky) as ForcedSky,
    )
    this.sky = sky
    this.skyView.update(
      sky,
      this.renderer,
      this.cameraManager.camera,
      dt,
      this.time,
    )
    WIND.time.value = this.time
    WIND.strength.value = sky.wind
    if (layout) {
      this.effectsView ??= this.#createEffects()
      this.effectsView.update(this.player!.position, sky, this.time, dt)
    }
    this.#updateLights(sky, dt)
  }

  #createEffects() {
    const { world } = this
    const layout = world.layout!
    const paved = new Set(layout.roads.map((road) => `${road.i},${road.j}`))
    const cell = (at: number) =>
      Math.floor((at + layout.halfExtent) / CELL_SIZE)
    const view = new EffectsView({
      seed: this.seed,
      biome: layout.biome.id,
      heightAt: (x, z) => world.heightAt(x, z),
      texture: this.assets?.texture,
      isOpen: (x, z, radius) => {
        const height = world.heightAt(x, z)
        if (paved.has(`${cell(x)},${cell(z)}`)) return false
        const at = { x, y: height, z }
        return !world.collideCircle(at, radius, height, 2).hit
      },
    })
    this.#effectsOff = this.events.on(
      DESTRUCTION_EVENTS.BLAST,
      ({ x, z, radius }: { x: number; z: number; radius: number }) =>
        view.blast(x, z, radius),
    )
    this.sceneManager!.add(view.group)
    return view
  }

  #updateLights(sky: { hour: number; sun: number }, dt: number) {
    if (!this.lightsView) {
      this.lightsView = new LightsView(this.worldView?.emitters ?? [])
      this.lightsView.setLimit(QUALITY_LIGHTS[this.display.quality])
      this.sceneManager!.add(this.lightsView.group)
      // The character loads later than the world and casts a shadow too.
      this.characterReady?.then(() =>
        this.characterView?.group.traverse((node) => {
          node.castShadow = node.receiveShadow = true
        }),
      )
    }
    this.lightsView.update(sky.hour, this.player!.position, dt)
    GLOW.hour.value = sky.hour
    this.worldView?.switchPanes(sky.hour)
    // Fades sooner than the lamps light up: thin lines glare on a dim sky.
    this.worldView?.dim(Math.min(1, Math.max(0, 1 - sky.sun * 2)))
  }

  #teardownRun() {
    this.#stopTakeOver?.()
    this.#stopTakeOver = null
    this.dropView?.dispose()
    this.dropView = null
    this.drop = null
    this.nightVision = false
    this.#wavesDue = null
    this.#dropDone = false
    this.link?.dispose()
    this.link = null
    for (const view of this.otherViews.values()) view.dispose()
    this.otherViews.clear()
    for (const tag of this.#playerTags.values()) tag.dispose()
    this.#playerTags.clear()
    this.pendingMods = false
    this.audio?.reset()
    this.soundScene = null
    this.sky = null
    this.combatSystem?.dispose?.()
    this.combatSystem = null
    this.projectileSystem?.dispose?.()
    this.projectileSystem = null
    this.ghostRounds?.dispose()
    this.ghostRounds = null
    this.explosionSystem?.dispose?.()
    this.explosionSystem = null
    this.statusEffectSystem?.dispose?.()
    this.statusEffectSystem = null
    this.interaction.unregister?.('station')
    this.interaction.unregister?.('loot-chest')
    this.interaction.unregister?.('vending-machine')
    this.interaction.unregister?.('supply-crate')
    this.vending = null
    this.orders = null
    this.deliveryView?.dispose()
    this.deliveryView = null
    this.#machines = undefined
    this.placeholderView?.dispose()
    this.placeholderView = null
    this.lootView?.dispose()
    this.lootView = null
    this.chestWeaponsView?.dispose()
    this.chestWeaponsView = null
    this.bossAuraView?.dispose()
    this.enemyView?.dispose()
    this.zombieShots?.dispose()
    this.#stationWalls = []
    this.stations.clear()
    this.stationView?.dispose()
    this.stationView = null
    this.grenadeArcView?.dispose()
    this.grenadeArcView = null
    this.explosionView?.dispose()
    this.explosionView = null
    this.#grenade.stow()
    this.zombieShots = null
    this.damageNumbers?.dispose()
    this.damageNumbers = null
    this.shotView?.dispose()
    this.shotView = null
    this.remoteShotView?.dispose()
    this.remoteShotView = null
    this.bossAuraView = null
    this.loot?.dispose()
    this.loot = null
    this.progression?.dispose()
    this.progression = null
    this.enemySystem?.dispose()
    this.enemySystem = null
    this.rng = null
    this.lightsView?.dispose()
    this.lightsView = null
    this.rubbleView?.dispose()
    this.rubbleView = null
    this.projectileView?.dispose()
    this.projectileView = null
    this.destructionView?.dispose()
    this.destructionView = null
    this.destructionSystem = null
    this.missileView?.dispose()
    this.missileView = null
    this.missileSystem = null
    this.skyView?.dispose()
    this.skyView = null
    this.#effectsOff?.()
    this.#effectsOff = null
    this.effectsView?.dispose()
    this.effectsView = null
    this.weaponView?.dispose()
    this.weaponView = null
    this.weaponReady = null
    this.weaponLoadError = null
    this.weaponState = createWeaponState()
    this.movementSystem?.dispose?.()
    this.movementSystem = null
    this.trainSystem = null
    this.groundWeaponsView?.dispose()
    this.groundWeaponsView = null
    this.groundWeapons = null
    this.worldView?.dispose()
    this.worldView = null
    this.player?.dispose?.()
    this.player = null
    this.characterView?.dispose()
    this.characterView = null
    this.characterReady = null
    this.characterLoadError = null
    this.cameraController?.reset?.()
  }

  #transition(name: keyof typeof TRANSITIONS) {
    this.#assertTransition(name)
    this.#applyState(TRANSITIONS[name].to)
  }

  #assertTransition(name: keyof typeof TRANSITIONS) {
    this.#assertNotDisposed()
    if (this.state !== TRANSITIONS[name].from) {
      throw new Error(
        `Invalid game state transition: cannot ${name} from state "${this.state}"`,
      )
    }
  }

  #applyState(nextState: GameState) {
    const previousState = this.state
    this.state = nextState
    this.input?.setActive?.(nextState === GAME_STATES.PLAYING)

    // Payload: { state, previousState } — read-only for listeners.
    this.events.emit(CORE_EVENTS.GAME_STATE_CHANGED, {
      state: nextState,
      previousState,
    })
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed game')
    }
  }
}

/**
 * Build the rendering stack of a game instance. Nothing is created without a
 * canvas: the game stays headless in Node until the browser entry point hands
 * it one. Every resource created here is flagged as owned so `dispose()`
 * releases only what the game built itself.
 */
function createRenderingStack({
  canvas,
  width,
  height,
  pixelRatio,
  renderer,
  sceneManager,
  cameraManager,
  assetManager,
  modelFactory,
}: RenderingDependencies & {
  canvas: HTMLCanvasElement | null
  width: number
  height: number
  pixelRatio?: number
}) {
  const stack = {
    renderer,
    sceneManager,
    cameraManager,
    assetManager,
    modelFactory,
    owned: {
      world: false,
      renderer: false,
      sceneManager: false,
      cameraManager: false,
      assetManager: false,
      modelFactory: false,
      weaponRegistry: false,
    },
  }
  if (!canvas) return stack

  if (!stack.sceneManager) {
    stack.sceneManager = new SceneManager()
    stack.owned.sceneManager = true
  }
  if (!stack.renderer) {
    stack.renderer = new Renderer({
      canvas,
      width,
      height,
      pixelRatio,
      sceneManager: stack.sceneManager,
    })
    stack.owned.renderer = true
  }
  if (!stack.cameraManager) {
    stack.cameraManager = new CameraManager({ aspect: width / height })
    stack.owned.cameraManager = true
  }
  if (!stack.assetManager) {
    const modelLoader = new ModelLoader()
    stack.assetManager = new AssetManager({
      loaders: {
        [ASSET_TYPES.MODEL]: modelLoader,
        [ASSET_TYPES.TEXTURE]: createTextureLoader(),
      },
    })
    registerKnownAssets(stack.assetManager)
    stack.owned.assetManager = true
    if (!stack.modelFactory) {
      stack.modelFactory = new ModelFactory({
        assetManager: stack.assetManager,
        modelLoader,
      })
      stack.owned.modelFactory = true
    }
  } else if (!stack.modelFactory) {
    stack.modelFactory = new ModelFactory({
      assetManager: stack.assetManager,
      modelLoader: new ModelLoader(),
    })
    stack.owned.modelFactory = true
  }
  return stack
}
