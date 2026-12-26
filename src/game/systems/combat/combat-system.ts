import { WEAPON_MODES, WEAPON_SPARKS } from '../../data/weapon-modes.ts'
import { grenadeArc } from './grenade-arc.ts'
import { aimDirection } from '../../weapons/capabilities/deliveries.ts'
import { PLAYER_VIEWS } from '../../core/constants.ts'
import {
  PLAYER_DIMENSIONS,
  PLAYER_LOOK,
} from '../../entities/player/player-state.ts'
import { LEGACY_COMBAT_TUNING } from '../../data/weapon-profiles.ts'
import { MOD_EFFECTS } from '../../weapons/weapon-modifiers.ts'
import {
  DAMAGE_TYPES,
  applyDamage,
  createDamageSource,
} from '../../weapons/damage.ts'
import { CAPABILITY_KINDS } from '../../weapons/capability-registry.ts'
import {
  DELIVERY_DAMAGE_TYPES,
  WeaponExecutor,
} from '../../weapons/weapon-executor.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'
import { INPUT_ACTIONS } from '../input/input-bindings.ts'
import type { EventEmitter } from '../../core/event-bus.ts'
import type { Player } from '../../entities/player/player.ts'
import type { Weaponry } from '../../components/player/weaponry.ts'
import type { CapabilityRegistry } from '../../weapons/capability-registry.ts'
import type { WeaponRegistry } from '../../weapons/weapon-registry.ts'
import type { WeaponRuntime } from '../../weapons/weapon-runtime.ts'
import type { DamageSource, DamageTarget } from '../../weapons/damage.ts'
import type {
  BeamFx,
  CapabilityDescriptor,
  CombatCollider,
  CombatContext,
  EnemyView,
  HitDescriptor,
  HitTarget,
  ParticleFx,
  PayloadSummary,
  TriggerInput,
  Vec3,
  WorldQueries,
} from '../../weapons/types.ts'
import { shoulderPivot } from '../camera/third-person-framing.ts'
import type { InputSystem } from '../input/input-system.ts'
import type { ExplosionSystem } from './explosion-system.ts'
import type { ProjectileSystem } from './projectile-system.ts'
import type { StatusEffectSystem, StatusHost } from './status-effect-system.ts'

const EMPTY_LIST: readonly never[] = Object.freeze([])

/** Horizontal offsets of the default muzzle relative to the eye (first person). */
const FIRST_PERSON_MUZZLE = Object.freeze({
  right: 0.34,
  up: -0.3,
  forward: 0.62,
})
/** Default muzzle relative to the feet in third person (legacy `(0.22, 1.06, -1.2)`). */
const THIRD_PERSON_MUZZLE = Object.freeze({
  right: 0.22,
  up: 1.06,
  forward: 1.2,
})

/** Reach of the third-person aim ray, and the closest point it converges on. */
const AIM_RANGE = 120
const MIN_AIM_RANGE = 3

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
}

/**
 * World as used by the pipeline: ray queries plus its colliders. `World`
 * takes `skipCollider` as optional, which `WorldQueries` does not allow.
 */
export interface CombatWorld extends WorldQueries {
  colliders?: readonly CombatCollider[]
}

/** An enemy actor, or a flat stand-in carrying its own coordinates. */
export type CombatEnemy = HitTarget &
  Partial<Vec3> & {
    position?: Vec3
    radius?: number
    height?: number
  }

export interface CombatSystemOptions {
  player: Player
  input: InputSystem
  world?: CombatWorld | null
  registry: WeaponRegistry
  events?: EventEmitter | null
  executor?: WeaponExecutor | null
  explosions?: ExplosionSystem | null
  projectiles?: ProjectileSystem | null
  statuses?: StatusEffectSystem | null
  /** Enemy actors of the run (legacy `ENEMIES`); empty until wired. */
  getEnemies?: () => Iterable<CombatEnemy | null | undefined>
  /** Gameplay RNG draw in `[0, 1)`. */
  random?: () => number
  /** Extension point for damageable environment objects. */
  damageCollider?:
    | ((
        collider: CombatCollider,
        damage: number,
        point: Vec3,
        source: unknown,
      ) => void)
    | null
  /** Optional muzzle override supplied by the render layer. */
  getMuzzle?: ((player: Player, out: Vec3) => unknown) | null
}

/** Projectile fields read when resolving an impact. */
export interface ImpactingProjectile {
  damage: number
  source?: DamageSource | object | null
  weaponId: string | null
  damageType?: string
  payloads: readonly CapabilityDescriptor[]
}

/**
 * Combat pipeline of a run: weapon input, trigger capabilities, firing,
 * recoil, projectiles impact, damage and status routing.
 *
 * One frame, in legacy order (`updatePlayer` + `tryFire`):
 * 1. tick the weapon timers of `player.weaponry` (cooldown, swap, swing,
 *    reload completion);
 * 2. apply weapon selection (digit slots, wheel) and the reload key;
 * 3. ask the trigger capability of the equipped weapon how many shots are
 *    requested this frame (`tap`, `automatic`, `burst` or any custom trigger)
 *    and run `#tryFire()` for each request until one is blocked;
 * 4. publish the resulting movement multiplier (weapon `moveMul` times the
 *    status-effect `movementScale`) on `player.movement.speedMultiplier`.
 *
 * `#tryFire()` is the faithful port of the legacy `tryFire()`: cooldown,
 * reload and swap gates, empty magazine handling (reload, empty click and
 * automatic switch), round consumption, cooldown, recoil, then one shot
 * through `WeaponExecutor`. Every hit ends in `Actor.isAttacked` through the
 * damage payload and a structured damage source.
 *
 * The system never contains weapon-specific conditionals: the firing
 * behaviour comes from the capability composition of the weapon definition
 * (`trigger`, `modifiers`, `delivery`, `payload`). A new weapon or a custom
 * capability plugs in through the registry, not through this file.
 */
export class CombatSystem {
  declare context: CombatContext | null
  declare getMuzzle: CombatSystemOptions['getMuzzle']
  declare damageCollider: CombatSystemOptions['damageCollider']
  declare statuses: StatusEffectSystem | null
  declare projectiles: ProjectileSystem | null
  declare explosions: ExplosionSystem | null
  declare executor: WeaponExecutor | null
  declare events: EventEmitter | null
  declare capabilities: CapabilityRegistry | null
  declare registry: WeaponRegistry | null
  declare world: CombatWorld | null
  declare input: InputSystem | null
  declare player: Player | null
  declare dynamicModifiers: CapabilityDescriptor[]
  declare fx: { beams: BeamFx[]; particles: ParticleFx[] }
  declare enemyViews: EnemyView[]
  declare disposed: boolean
  declare impactHit: HitDescriptor
  declare rayOrigin: Vec3
  declare muzzle: Vec3
  declare pivot: Vec3
  #triggered: WeaponRuntime | null = null
  /** Vertical way of the next kick: each shot answers the one before. */
  #kickUp = 1
  declare triggerInput: Required<TriggerInput>
  declare random: () => number
  declare getEnemies: NonNullable<CombatSystemOptions['getEnemies']>
  constructor(
    {
      player,
      input,
      world = null,
      registry,
      events = null,
      executor = null,
      explosions = null,
      projectiles = null,
      statuses = null,
      getEnemies = () => EMPTY_LIST,
      random = Math.random,
      damageCollider = null,
      getMuzzle = null,
      // Required fields are checked below: the empty default only serves that.
    }: CombatSystemOptions = {} as CombatSystemOptions,
  ) {
    if (!player) {
      throw new TypeError('CombatSystem requires a player')
    }
    if (!input) {
      throw new TypeError('CombatSystem requires an input system')
    }
    if (!registry) {
      throw new TypeError('CombatSystem requires a weapon registry')
    }
    if (damageCollider !== null && typeof damageCollider !== 'function') {
      throw new TypeError('CombatSystem damageCollider must be a function')
    }
    if (getMuzzle !== null && typeof getMuzzle !== 'function') {
      throw new TypeError('CombatSystem getMuzzle must be a function')
    }

    this.player = player
    this.input = input
    this.world = world
    this.registry = registry
    this.capabilities = registry.capabilities
    this.events = events
    this.executor = executor ?? new WeaponExecutor({ registry })
    this.explosions = explosions
    this.projectiles = projectiles
    this.statuses = statuses
    this.getEnemies = getEnemies
    this.random = random
    this.damageCollider = damageCollider
    this.getMuzzle = getMuzzle

    /** Reusable enemy views passed to the ray queries and the deliveries. */
    this.enemyViews = []
    /** FX accumulator of the current shot (`{ beams, particles }`). */
    this.fx = { beams: [], particles: [] }
    this.triggerInput = {
      pressed: false,
      held: false,
      altPressed: false,
      dt: 0,
    }
    this.muzzle = { x: 0, y: 0, z: 0 }
    this.pivot = { x: 0, y: 0, z: 0 }
    this.rayOrigin = { x: 0, y: 0, z: 0 }
    this.dynamicModifiers = []
    this.impactHit = {
      target: null,
      point: null,
      direction: null,
      amount: 0,
      knockback: null,
      source: null,
      weaponId: null,
      damageType: DAMAGE_TYPES.PROJECTILE,
    }
    this.context = this.#createContext()
    this.disposed = false

    this.#syncSpeedScale()
  }

  /** Something else is in the hands: the weapon neither fires nor reloads. */
  handsBusy = false

  /**
   * Advance the weapon state by one frame.
   *
   * @param dt Clamped frame delta in seconds.
   */
  update(dt: number) {
    if (this.disposed) return
    const player = this.player
    if (!player || !player.alive) return

    const weaponry = player.weaponry
    const mods = Array.isArray(player.mods) ? player.mods : EMPTY_LIST

    const tick = weaponry.tick(dt)
    if (tick.reloadFinished) {
      this.events?.emit(WEAPON_EVENTS.RELOAD_FINISHED, {
        player,
        weaponId: weaponry.current?.id ?? null,
      })
    }

    this.#handleSelection(weaponry)

    if (this.handsBusy) {
      this.#syncSpeedScale()
      return
    }

    if (this.input!.wasPressed?.(INPUT_ACTIONS.RELOAD)) {
      this.#beginReload(mods)
    }

    const weapon = weaponry.current
    if (weapon) {
      const trigger = this.capabilities!.require(
        CAPABILITY_KINDS.TRIGGER,
        weapon.definition.trigger.type,
      )
      const triggerInput = this.triggerInput
      triggerInput.pressed = Boolean(
        this.input!.wasPressed?.(INPUT_ACTIONS.FIRE),
      )
      triggerInput.held = Boolean(this.input!.isDown?.(INPUT_ACTIONS.FIRE))
      triggerInput.altPressed = Boolean(
        this.input!.wasPressed?.(INPUT_ACTIONS.AIM),
      )
      // The second button sets off the charges already placed.
      if (triggerInput.altPressed && this.projectiles!.detonate(player)) {
        triggerInput.altPressed = false
      }
      // It also changes the load of a weapon that has several.
      const modes = WEAPON_MODES[weapon.id]
      if (modes && triggerInput.altPressed) {
        weapon.mode = (weapon.mode + 1) % modes.length
        triggerInput.altPressed = false
      }
      triggerInput.dt = dt
      // A throw being wound up is dropped with its weapon.
      if (weapon !== this.#triggered) weapon.triggerState.charge = undefined
      this.#triggered = weapon
      const requested = trigger.fire(
        weapon.triggerState,
        triggerInput,
        weapon.definition.trigger,
      )
      for (let i = 0; i < requested; i++) {
        if (this.#tryFire(mods) !== 'fired') break
      }
    }

    this.#syncSpeedScale()
  }

  /**
   * Fill and return the enemy views of the current frame.
   *
   * @returns `{ actor, x, y, z, radius, height, dead }` views.
   */
  collectEnemyViews(): EnemyView[] {
    const enemies = this.getEnemies() ?? EMPTY_LIST
    const views = this.enemyViews
    let count = 0
    for (const enemy of enemies) {
      if (!enemy) continue
      // Without a `position`, the enemy carries the coordinates itself.
      const position = enemy.position ?? (enemy as Vec3)
      let view = views[count]
      if (!view) {
        view = {
          actor: enemy,
          x: 0,
          y: 0,
          z: 0,
          radius: 0,
          height: 0,
          dead: false,
        }
        views[count] = view
      }
      view.actor = enemy
      view.x = position.x
      view.y = position.y
      view.z = position.z
      view.radius = enemy.radius ?? 0.4
      view.height = enemy.height ?? 1.8
      view.dead = enemy.alive === false
      count += 1
    }
    views.length = count
    return views
  }

  /**
   * Resolve the impact of a projectile spawned by a weapon delivery: the
   * projectile payloads are applied at the impact point (rocket direct damage
   * then explosion, exactly like the legacy `updateRockets`).
   *
   * @param projectile Runtime record of the projectile system.
   */
  handleProjectileImpact(
    projectile: ImpactingProjectile,
    record: { target: HitTarget | null; point: Vec3; direction: Vec3 },
  ): PayloadSummary {
    const hit = this.impactHit
    hit.target = record.target ?? null
    hit.point = record.point
    hit.direction = record.direction
    hit.amount = projectile.damage
    hit.knockback = null
    hit.source = projectile.source
    hit.weaponId = projectile.weaponId
    hit.damageType = projectile.damageType ?? DAMAGE_TYPES.PROJECTILE
    return this.executor!.applyPayloads(projectile.payloads, this.context!, hit)
  }

  /**
   * Throw something carried outside the two weapon slots, whatever is in
   * hand. Returns whether it left.
   */
  throwOnce(weaponId: string, power = 1) {
    const player = this.player!
    if (!player.alive) return false
    const weapon = this.registry!.createInstance(weaponId, {
      mods: player.mods,
    })
    const context = this.#prepareShot(player, weapon, player.mods)
    context.power = power
    context.damageScale = weapon.triggerState.damageScale
    this.executor!.execute(weapon, context)
    this.events?.emit(WEAPON_EVENTS.FIRED, {
      player,
      weaponId: weapon.id,
      rarity: weapon.rarity.id,
      hit: false,
      killed: false,
      spawned: true,
      empty: false,
      fx: { beams: [], particles: this.fx.particles.slice() },
      sfx: weapon.definition.presentation.sfx ?? null,
      attack: weapon.triggerState.attack,
      step: weapon.triggerState.step,
    })
    return true
  }

  /** The flight and blast radius of a throw at full strength, to aim it. */
  throwArc(weaponId: string) {
    const player = this.player!
    const { delivery, payload } = this.registry!.require(weaponId)
    const config = delivery as unknown as Record<string, number>
    this.#computeOrigins(player)
    this.collectEnemyViews()
    const aim = this.#aimFromMuzzle(player)
    const { x, y, z } = aimDirection(aim.yaw, aim.pitch, 0, Math.random)
    const speed = config.speed!
    const points = grenadeArc(
      {
        from: { ...this.muzzle },
        velocity: {
          x: x * speed,
          y: y * speed + (config.lift ?? 0),
          z: z * speed,
        },
        gravity: config.gravity!,
        life: config.life!,
        minY: config.minY!,
      },
      this.world!,
    )
    const blast = payload.find(({ type }) => type === 'explode')
    return { points, radius: blast?.radius as number }
  }

  /**
   * Recompute the movement multiplier from the equipped weapon and the active
   * status effects (legacy `moveMul()`, extended with status restrictions).
   */
  syncSpeedScale() {
    this.#syncSpeedScale()
  }

  reset() {
    this.enemyViews.length = 0
    this.fx.beams.length = 0
    this.fx.particles.length = 0
    this.dynamicModifiers.length = 0
    this.#syncSpeedScale()
  }

  dispose() {
    if (this.disposed) return
    this.reset()
    this.player = null
    this.input = null
    this.world = null
    this.registry = null
    this.capabilities = null
    this.events = null
    this.executor = null
    this.explosions = null
    this.projectiles = null
    this.statuses = null
    this.getEnemies = () => EMPTY_LIST
    this.damageCollider = null
    this.getMuzzle = null
    this.context = null
    this.disposed = true
  }

  #createContext(): CombatContext {
    const context: CombatContext = {
      shooter: this.player!,
      // May be null without a world; the deliveries are only run with one.
      world: this.world!,
      enemies: this.enemyViews,
      colliders: this.world?.colliders ?? EMPTY_LIST,
      mods: EMPTY_LIST,
      yaw: 0,
      pitch: 0,
      rayOrigin: this.rayOrigin,
      muzzle: this.muzzle,
      source: null,
      dynamicModifiers: this.dynamicModifiers,
      fx: this.fx,
      random: () => this.random(),
      applyDamage: (target, amount, meta) =>
        applyDamage(target as DamageTarget, amount, meta?.source ?? null),
      applyPayloads: (payloads, hit) =>
        this.executor!.applyPayloads(payloads, context, hit),
      explode: (spec) => this.explosions!.explode(spec),
      spawnProjectile: (spec) => this.projectiles!.spawn(spec),
      damageCollider: (collider, damage, point, source) => {
        this.damageCollider?.(collider, damage, point, source)
      },
      applyStatus: (target, statusId, config, application) =>
        this.statuses!.apply(
          target as StatusHost,
          statusId,
          config,
          application,
        ),
      knockback: (target, x, z, duration) => {
        const actor = target as HitTarget & {
          knock?: { x: number; z: number; t: number }
        }
        actor.knock = { x, z, t: duration }
      },
    }
    return context
  }

  #handleSelection(weaponry: Weaponry) {
    const slot = this.input!.consumeWeaponSlot?.()
    if (slot !== null && slot !== undefined) {
      this.#select(weaponry, slot - 1)
    }
    if (this.input!.wasPressed?.(INPUT_ACTIONS.SWITCH_WEAPON)) {
      this.#cycle(weaponry, 1)
    }
    const steps = this.input!.consumeWheelSteps?.() ?? 0
    if (steps !== 0) {
      const direction = steps > 0 ? 1 : -1
      const count = Math.abs(steps)
      for (let i = 0; i < count; i++) {
        this.#cycle(weaponry, direction)
      }
    }
  }

  #select(weaponry: Weaponry, index: number, { silent = false } = {}) {
    const changed = weaponry.select(index, { silent })
    if (changed) {
      this.events?.emit(WEAPON_EVENTS.SWITCHED, {
        player: this.player,
        weaponId: weaponry.current?.id ?? null,
        index: weaponry.curW,
        silent,
      })
    }
    return changed
  }

  #cycle(weaponry: Weaponry, direction: number) {
    const changed = weaponry.cycle(direction)
    if (changed) {
      this.events?.emit(WEAPON_EVENTS.SWITCHED, {
        player: this.player,
        weaponId: weaponry.current?.id ?? null,
        index: weaponry.curW,
        silent: false,
      })
    }
    return changed
  }

  #beginReload(mods: readonly string[]) {
    const player = this.player!
    const weaponry = player.weaponry
    const weapon = weaponry.current
    if (!weapon) return
    const outcome = weaponry.beginReload(mods)
    if (outcome.started) {
      this.events?.emit(WEAPON_EVENTS.RELOAD_STARTED, {
        player,
        weaponId: weapon.id,
        duration: weaponry.reloadDur,
      })
    } else if (outcome.empty) {
      this.events?.emit(WEAPON_EVENTS.EMPTY, {
        player,
        weaponId: weapon.id,
        outOfAmmo: true,
      })
    }
  }

  #tryFire(mods: readonly string[]) {
    const player = this.player!
    const weaponry = player.weaponry
    const weapon = weaponry.current
    if (!weapon || !player.alive) return 'blocked'
    if (weaponry.fireCd > 0 || weaponry.reloadT > 0 || weaponry.swapT > 0) {
      return 'blocked'
    }

    if (weapon.mag <= 0) {
      if (weapon.ammo > 0) {
        this.#beginReload(mods)
        return 'handled'
      }
      weaponry.fireCd = LEGACY_COMBAT_TUNING.emptyClickCooldown
      this.events?.emit(WEAPON_EVENTS.EMPTY, {
        player,
        weaponId: weapon.id,
        outOfAmmo: true,
      })
      // Legacy: automatically switch to a weapon that still has ammunition.
      for (let i = 0; i < weaponry.weapons.length; i++) {
        const other = weaponry.weapons[i]
        if (other && other !== weapon && (other.mag > 0 || other.ammo > 0)) {
          this.#select(weaponry, i)
          break
        }
      }
      return 'handled'
    }

    const definition = weapon.definition
    const { triggerState } = weapon
    weaponry.consumeShot(triggerState.cooldown ?? weapon.shotCooldown(mods))
    this.#applyRecoil(player, definition.stats.recoil ?? 0)

    const context = this.#prepareShot(player, weapon, mods)
    context.power = triggerState.power
    context.damageScale = triggerState.damageScale
    const result = this.executor!.execute(weapon, context)
    if (definition.delivery.type === 'melee') {
      weaponry.swingT = weaponry.swingDur
    }
    if (result.empty) {
      this.events?.emit(WEAPON_EVENTS.EMPTY, {
        player,
        weaponId: weapon.id,
        outOfAmmo: false,
      })
    }
    this.#sparkle(weapon.id)
    this.events?.emit(WEAPON_EVENTS.FIRED, {
      player,
      weaponId: weapon.id,
      rarity: weapon.rarity.id,
      hit: Boolean(result.hit),
      killed: Boolean(result.killed),
      spawned: Boolean(result.spawned),
      empty: Boolean(result.empty),
      fx: {
        beams: this.fx.beams.slice(),
        particles: this.fx.particles.slice(),
      },
      sfx: definition.presentation.sfx ?? null,
      attack: triggerState.attack,
      step: triggerState.step,
    })
    return 'fired'
  }

  /** Bursts of colour at the far end of each beam of a festive weapon. */
  #sparkle(weaponId: string) {
    const colours = WEAPON_SPARKS[weaponId]
    if (!colours) return
    this.fx.beams.forEach(({ to }, index) => {
      this.fx.particles.push({
        ...to,
        count: 5,
        color: colours[index % colours.length],
        speed: 3,
        life: 0.6,
        gravity: 4,
      })
    })
  }

  #applyRecoil(player: Player, recoil: number) {
    player.recoil = Math.min(
      LEGACY_COMBAT_TUNING.recoilCap,
      player.recoil + recoil * LEGACY_COMBAT_TUNING.recoilVisualFactor,
    )
    // Legacy always draws the random factor, even for a zero-recoil shot.
    const draw = this.random()
    const factor =
      LEGACY_COMBAT_TUNING.recoilPitchMin +
      draw * LEGACY_COMBAT_TUNING.recoilPitchRange
    if (!recoil) return
    // Up then down, on a random diagonal: the aim shakes without drifting.
    const up = this.#kickUp
    const side = ((draw * 97) % 1) * 2 - 1
    this.#kickUp = -up
    player.recoilUp = up
    player.recoilSide = side
    const push = recoil * LEGACY_COMBAT_TUNING.recoilPitchFactor * factor
    player.pitch = clamp(
      player.pitch + push * up,
      -PLAYER_LOOK.pitchLimit,
      PLAYER_LOOK.pitchLimit,
    )
    player.yaw += push * side
  }

  #prepareShot(player: Player, weapon: WeaponRuntime, mods: readonly string[]) {
    const definition = weapon.definition
    const context = this.context!

    this.collectEnemyViews()
    this.#computeOrigins(player)

    this.fx.beams.length = 0
    this.fx.particles.length = 0
    this.fx.particles.push({
      x: this.muzzle.x,
      y: this.muzzle.y,
      z: this.muzzle.z,
      count: 3,
      color: 0xffe066,
      speed: 1.5,
      life: 0.12,
      gravity: 2,
    })

    const dynamicModifiers = this.dynamicModifiers
    dynamicModifiers.length = 0
    if (
      Array.isArray(mods) &&
      mods.includes('explosive') &&
      definition.delivery.type === 'hitscan'
    ) {
      dynamicModifiers.push({
        type: 'explosive-round',
        radius: MOD_EFFECTS.EXPLOSIVE_ROUND_RADIUS,
        damageFactor: MOD_EFFECTS.EXPLOSIVE_ROUND_DAMAGE_FACTOR,
        worldDamage: MOD_EFFECTS.EXPLOSIVE_ROUND_WORLD_DAMAGE,
        melee: Boolean(definition.stats.melee),
      })
    }

    context.mods = mods
    const aim = definition.stats.melee ? player : this.#aimFromMuzzle(player)
    context.yaw = aim.yaw
    context.pitch = aim.pitch
    context.source = createDamageSource({
      attacker: player,
      weaponId: definition.id,
      rarity: weapon.rarity.id,
      damageType:
        (definition.delivery.damageType as string | undefined) ??
        DELIVERY_DAMAGE_TYPES[definition.delivery.type] ??
        DAMAGE_TYPES.HITSCAN,
    })
    return context
  }

  /**
   * Compute the muzzle position and the ray origin of the shot. The ray
   * starts at the eye in first person (legacy `G.view === 0`) and at the
   * muzzle in third person. The default muzzle mirrors the legacy anchors
   * (`fpGun` base in first person, `(0.22, 1.06, -1.2)` mesh local in third
   * person); the render layer can override it with `getMuzzle`.
   */
  #computeOrigins(player: Player) {
    const position = player.position
    const yaw = player.yaw
    const pitch = player.pitch
    const eyeX = position.x
    const eyeY = position.y + PLAYER_DIMENSIONS.eyeHeight
    const eyeZ = position.z
    const sy = Math.sin(yaw)
    const cy = Math.cos(yaw)
    const cp = Math.cos(pitch)
    const forwardX = -sy * cp
    const forwardY = Math.sin(pitch)
    const forwardZ = -cy * cp
    const rightX = cy
    const rightZ = -sy

    const muzzle = this.muzzle
    if (this.getMuzzle) {
      this.getMuzzle(player, muzzle)
    } else if (player.isFirstPersonView()) {
      const anchor = FIRST_PERSON_MUZZLE
      muzzle.x = eyeX + rightX * anchor.right + forwardX * anchor.forward
      muzzle.y = eyeY + anchor.up + forwardY * anchor.forward
      muzzle.z = eyeZ + rightZ * anchor.right + forwardZ * anchor.forward
    } else {
      const anchor = THIRD_PERSON_MUZZLE
      const hx = -sy
      const hz = -cy
      muzzle.x = position.x + rightX * anchor.right + hx * anchor.forward
      muzzle.y = position.y + anchor.up
      muzzle.z = position.z + rightZ * anchor.right + hz * anchor.forward
    }

    const origin = this.rayOrigin
    if (player.isFirstPersonView()) {
      origin.x = eyeX
      origin.y = eyeY
      origin.z = eyeZ
    } else {
      origin.x = muzzle.x
      origin.y = muzzle.y
      origin.z = muzzle.z
    }
  }

  /**
   * Heading of the shot. Behind the shoulder, the muzzle and the camera are
   * apart: the shot goes from the muzzle to whatever is under the crosshair.
   */
  #aimFromMuzzle(player: Player): { yaw: number; pitch: number } {
    const { yaw, pitch } = player
    if (player.isFirstPersonView() || !this.world) return { yaw, pitch }
    const { x, y, z } = shoulderPivot(
      this.world,
      player.position,
      yaw,
      player.handling.aiming ? 1 : 0,
      0,
      this.pivot,
    )
    const forward = aimDirection(yaw, pitch, 0, Math.random)
    const { x: dx, y: dy, z: dz } = forward
    const wall = this.world.rayWorld(x, y, z, dx, dy, dz, AIM_RANGE, null)
    const reach = wall ? wall.t : AIM_RANGE
    const enemy = this.world.rayEnemies(
      this.enemyViews,
      x,
      y,
      z,
      dx,
      dy,
      dz,
      reach,
      null,
    )
    // Closer than this, the muzzle would have to turn back on itself.
    const range = Math.max(MIN_AIM_RANGE, enemy ? enemy.t : reach)
    const toX = x + dx * range - this.muzzle.x
    const toY = y + dy * range - this.muzzle.y
    const toZ = z + dz * range - this.muzzle.z
    return {
      yaw: Math.atan2(-toX, -toZ),
      pitch: Math.atan2(toY, Math.hypot(toX, toZ)),
    }
  }

  #syncSpeedScale() {
    const player = this.player
    if (!player?.movement) return
    const weapon = player.weaponry?.current ?? null
    const weaponMul = weapon?.definition.stats.moveMul ?? 1
    const statusScale = player.movementScale ?? 1
    player.movement.speedMultiplier = weaponMul * statusScale
  }
}
