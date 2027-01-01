import type { WEAPONS } from "@/game/data/weapons"
import type { DamageSource } from "@/game/weapons/damage"

/**
 * Shared contracts of the weapons: definitions, capability handlers and the
 * descriptors exchanged between them. Capability handlers use method syntax so
 * a capability may declare a narrower configuration than the generic contract.
 */

export interface Vec3 {
  x: number
  y: number
  z: number
}

export type WeaponRow = (typeof WEAPONS)[number]

/** Capability reference of a weapon definition: a type and its options. */
export interface CapabilityDescriptor {
  type: string
  [option: string]: unknown
}

/** Base of the per-capability option shapes. */
export interface CapabilityConfig {
  type?: string
}

export interface WeaponStats {
  damage: number
  cooldown: number
  auto?: boolean
  mag?: number
  ammoMax?: number
  reload?: number
  spread?: number
  pellets?: number
  recoil?: number
  tier?: number
  moveMul?: number
  zoom?: number
  pierce?: number
  sfx?: string
  color?: string
  rocket?: {
    speed: number
    radius: number
    dmg: number
  }
  tesla?: {
    range?: number
    chain?: number
  }
  melee?: {
    range?: number
    arc?: number
    knock?: number
  }
  thrown?: { radius: number }
}

export interface BeamConfig {
  color?: number
  life?: number
  thickness?: number
  pierceLife?: number
  pierceThickness?: number
  primaryThickness?: number
  chainThickness?: number
}

export interface WeaponPresentation {
  sfx?: string
  beam?: BeamConfig
}

export interface WeaponConfig {
  id: string
  stats: WeaponStats
  trigger: CapabilityDescriptor
  delivery: CapabilityDescriptor
  modifiers?: readonly CapabilityDescriptor[]
  payload?: CapabilityDescriptor | readonly CapabilityDescriptor[]
  presentation?: WeaponPresentation
  tags?: readonly string[]
}

export interface WeaponDefinition {
  readonly id: string
  readonly stats: Readonly<WeaponStats>
  readonly trigger: Readonly<CapabilityDescriptor>
  readonly delivery: Readonly<CapabilityDescriptor>
  readonly modifiers: readonly Readonly<CapabilityDescriptor>[]
  readonly payload: readonly Readonly<CapabilityDescriptor>[]
  readonly presentation: Readonly<WeaponPresentation>
  readonly tags: readonly string[]
}

/** Actor, or any view of it, that can be hit. */
export interface HitTarget {
  alive?: boolean
  isImmune?(): boolean
  /** Where a ray crosses its body, with what a hit there deals as a multiple of a plain one; `null` when it has no zones. */
  locateHit?(origin: Vec3, direction: Vec3): { factor: number } | null
  /** Records what a hit tore off; `shot` tells the pellets of one blast apart. */
  wound?(hit: object, damage: number, shot: unknown): void
}

/** Flat view of an actor used by hit detection. */
export interface EnemyView {
  actor?: HitTarget
  x: number
  y: number
  z: number
  radius: number
  height: number
  dead?: boolean
  alive?: boolean
}

/** World collider as seen by the deliveries. */
export interface CombatCollider {
  alive?: boolean
  minx: number
  maxx: number
  minz: number
  maxz: number
}

export interface WorldHit {
  t: number
  col: CombatCollider | null
}

export interface EnemyHit {
  t: number
  e: EnemyView
}

export interface WorldQueries {
  rayWorld(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxT: number, skipCollider?: CombatCollider | null): WorldHit | null
  rayEnemies(
    enemies: readonly EnemyView[],
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxT: number,
    ignore: readonly EnemyView[] | null,
  ): EnemyHit | null
}

/** Hit descriptor built by a delivery and read by the payloads. */
export interface HitDescriptor {
  target?: HitTarget | null
  point?: Vec3 | null
  direction?: Vec3 | null
  amount?: number
  knockback?: {
    x: number
    z: number
  } | null
  source?: DamageSource | object | null
  weaponId?: string | null
  damageType?: string
}

export interface PayloadResult {
  applied?: number
  killed?: boolean
  exploded?: boolean
  knocked?: boolean
}

export interface PayloadSummary {
  applied: number
  killed: boolean
  any: boolean
  exploded: boolean
  knocked: boolean
}

export interface ExplosionSpec {
  x: number
  y: number
  z: number
  radius: number
  damageEnemies: number
  damagePlayer: number
  source?: DamageSource | object | null
}

export interface ProjectileSpec {
  definitionId: string
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  gravity: number
  life: number
  minY: number
  worldMargin: number | null
  hitWorld: boolean
  hitEnemies: boolean
  damage: number
  payloads: readonly CapabilityDescriptor[]
  source?: DamageSource | object | null
  weaponId: string
}

export interface ParticleFx extends Vec3 {
  count: number
  color: number
  speed: number
  life: number
  gravity: number
}

export interface BeamFx {
  from: Vec3
  to: Vec3
  color: number
  life: number
  thickness: number
}

/** Per-shot inputs the executor needs to build a shot descriptor. */
export interface ShotContext {
  mods?: readonly string[]
  dynamicModifiers?: readonly CapabilityDescriptor[]
  yaw: number
  pitch: number
  rayOrigin: Vec3
  muzzle: Vec3
  source?: DamageSource | object | null
  /** Share of the weapon damage dealt, all of it by default. */
  damageScale?: number
}

/** Context handed to capabilities by the combat system. */
export interface CombatContext extends ShotContext {
  shooter: { position: Vec3 }
  world: WorldQueries
  enemies: readonly EnemyView[]
  random(): number
  fx: {
    beams: BeamFx[]
    particles: ParticleFx[]
  }
  applyDamage(
    target: HitTarget,
    amount: number,
    meta: {
      source?: DamageSource | object | null
      damageType?: string
    },
  ): number
  applyPayloads(payloads: readonly CapabilityDescriptor[], hit: HitDescriptor): PayloadSummary
  explode(spec: ExplosionSpec): void
  spawnProjectile(spec: ProjectileSpec): void
  knockback(target: HitTarget, x: number, z: number, duration: number): void
}

export interface PelletFalloff {
  maxDistance: number
  minFactor: number
}

export interface ExplosiveRound {
  radius: number
  damageFactor: number
}

/** Shot descriptor, altered by modifiers and executed by a delivery. */
export interface Shot {
  weaponId: string
  definition: WeaponDefinition
  stats: Readonly<WeaponStats>
  damage: number
  spread: number
  pellets: number
  pierce: number
  /** Levels of the `pierce` tune: a bullet may go through as many zombies more, `0` without the tune. */
  pierceTune: number
  /** Chance that lets it: drawn once a bullet, when its `pierce` is used up. `0` without the tune. */
  pierceChance: number
  yaw: number
  pitch: number
  rayOrigin: Vec3
  muzzle: Vec3
  payload: readonly CapabilityDescriptor[]
  source?: DamageSource | object | null
  beam: BeamConfig | null
  damageType: string
  explosiveRound: ExplosiveRound | null
  falloff: PelletFalloff | null
}

export interface DeliveryResult {
  hit?: boolean
  killed?: boolean
  spawned?: boolean
  empty?: boolean
}

export interface TriggerState {
  remaining?: number
  timer?: number
  /** Knife attack under way, and the rank of the hit within it. */
  attack?: "stab" | "slash"
  step?: number
  /** Seconds before the second button answers again. */
  rest?: number
  /** Share of the weapon damage this hit deals. */
  damageScale?: number
  /** Cooldown after this shot, instead of the weapon's. */
  cooldown?: number
  /** Shots the weapon fired since it was reset; the combat system counts them, a burst trigger spends them. */
  shots?: number
  /** Seconds since the weapon last fired, aged by the combat system; infinite until it has. A trigger of a match reads it. */
  sinceShot?: number
  /** Shots a burst still asks for, and the count of the weapon's shots when it began. */
  burstLeft?: number
  burstFired?: number
  [key: string]: unknown
}

export interface TriggerInput {
  pressed?: boolean
  held?: boolean
  /** The second button went down. */
  altPressed?: boolean
  dt?: number
}

export interface TriggerCapability {
  fire(state: TriggerState, input: TriggerInput, config: CapabilityDescriptor): number
}

export interface DeliveryCapability {
  execute(context: CombatContext, config: CapabilityDescriptor, shot: Shot): DeliveryResult | undefined | void
}

export interface ModifierCapability {
  apply(shot: Shot, config: CapabilityDescriptor, context: ShotContext): void
}

export interface PayloadCapability {
  apply(context: CombatContext, config: CapabilityDescriptor, hit: HitDescriptor): PayloadResult | null | undefined | void
}

export interface CapabilityMap {
  trigger: TriggerCapability
  delivery: DeliveryCapability
  modifier: ModifierCapability
  payload: PayloadCapability
}

export type CapabilityKind = keyof CapabilityMap
