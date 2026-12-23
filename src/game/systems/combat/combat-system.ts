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

const EMPTY_LIST = Object.freeze([])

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

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value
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
  declare context: null
  declare getMuzzle: null
  declare damageCollider: null
  declare statuses: null
  declare projectiles: null
  declare explosions: null
  declare executor: null
  declare events: null
  declare capabilities: null
  declare registry: null
  declare world: null
  declare input: null
  declare player: null
  declare dynamicModifiers: any
  declare fx: any
  declare enemyViews: any
  declare disposed: boolean
  declare impactHit: { target: null; point: null; direction: null; amount: number; knockback: null; source: null; weaponId: null; damageType: "projectile" }
  declare rayOrigin: { x: number; y: number; z: number }
  declare muzzle: { x: number; y: number; z: number }
  declare triggerInput: { pressed: boolean; held: boolean; dt: number }
  declare random: () => number
  declare getEnemies: () => Iterable<object>
  /**
   * @param {object} options
   * @param {import('../../entities/player/player.ts').Player} options.player
   * @param {import('../input/input-system.ts').InputSystem} options.input
   * @param {object|null} [options.world] World exposing `rayWorld`,
   *   `rayEnemies` and `colliders`.
   * @param {import('../../weapons/weapon-registry.ts').WeaponRegistry} options.registry
   * @param {{ emit: (eventName: string, payload: unknown) => void }} [options.events]
   * @param {import('../../weapons/weapon-executor.ts').WeaponExecutor} [options.executor]
   * @param {import('./explosion-system.ts').ExplosionSystem|null} [options.explosions]
   * @param {import('./projectile-system.ts').ProjectileSystem|null} [options.projectiles]
   * @param {import('./status-effect-system.ts').StatusEffectSystem|null} [options.statuses]
   * @param {() => Iterable<object>} [options.getEnemies] Enemy actors of the
   *   run (legacy `ENEMIES`); empty until the enemy task wires them.
   * @param {() => number} [options.random] Gameplay RNG draw in `[0, 1)`.
   * @param {(collider: object, damage: number, point: object, source: unknown) => void} [options.damageCollider]
   *   Extension point for damageable environment objects.
   * @param {(player: object, out: { x: number, y: number, z: number }) => object} [options.getMuzzle]
   *   Optional muzzle override supplied by the render layer.
   */
  constructor({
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
  }: { player: import('../../entities/player/player.ts').Player; input: import('../input/input-system.ts').InputSystem; world?: object | null; registry: import('../../weapons/weapon-registry.ts').WeaponRegistry; events?: { emit: (eventName: string, payload: unknown) => void }; executor?: import('../../weapons/weapon-executor.ts').WeaponExecutor; explosions?: import('./explosion-system.ts').ExplosionSystem | null; projectiles?: import('./projectile-system.ts').ProjectileSystem | null; statuses?: import('./status-effect-system.ts').StatusEffectSystem | null; getEnemies?: () => Iterable<object>; random?: () => number; damageCollider?: (collider: object, damage: number, point: object, source: unknown) => void; getMuzzle?: (player: object, out: { x: number; y: number; z: number }) => object } = {}) {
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
    this.triggerInput = { pressed: false, held: false, dt: 0 }
    this.muzzle = { x: 0, y: 0, z: 0 }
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

  /**
   * Advance the weapon state by one frame.
   *
   * @param {number} dt Clamped frame delta in seconds.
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

    if (this.input.wasPressed?.(INPUT_ACTIONS.RELOAD)) {
      this.#beginReload(mods)
    }

    const weapon = weaponry.current
    if (weapon) {
      const trigger = this.capabilities.require(
        CAPABILITY_KINDS.TRIGGER,
        weapon.definition.trigger.type,
      )
      const triggerInput = this.triggerInput
      triggerInput.pressed = Boolean(
        this.input.wasPressed?.(INPUT_ACTIONS.FIRE),
      )
      triggerInput.held = Boolean(this.input.isDown?.(INPUT_ACTIONS.FIRE))
      triggerInput.dt = dt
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
   * @returns {object[]} `{ actor, x, y, z, radius, height, dead }` views.
   */
  collectEnemyViews(): object[] {
    const enemies = this.getEnemies() ?? EMPTY_LIST
    const views = this.enemyViews
    let count = 0
    for (const enemy of enemies) {
      if (!enemy) continue
      const position = enemy.position ?? enemy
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
   * @param {object} projectile Runtime record of the projectile system.
   * @param {{ target: object|null, point: object, direction: object }} record
   * @returns {{ applied: number, killed: boolean, any: boolean, exploded: boolean, statusApplied: boolean, knocked: boolean }}
   */
  handleProjectileImpact(projectile: object, record: { target: object | null; point: object; direction: object }): { applied: number; killed: boolean; any: boolean; exploded: boolean; statusApplied: boolean; knocked: boolean } {
    const hit = this.impactHit
    hit.target = record.target ?? null
    hit.point = record.point
    hit.direction = record.direction
    hit.amount = projectile.damage
    hit.knockback = null
    hit.source = projectile.source
    hit.weaponId = projectile.weaponId
    hit.damageType = projectile.damageType ?? DAMAGE_TYPES.PROJECTILE
    return this.executor.applyPayloads(projectile.payloads, this.context, hit)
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

  #createContext() {
    const context = {
      shooter: this.player,
      world: this.world,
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
      applyDamage: (target: { isAttacked: (damage: number, source: unknown) => number }, amount: number, meta: { source: any }) =>
        applyDamage(target, amount, meta?.source ?? null),
      applyPayloads: (payloads: any, hit: any) =>
        this.executor.applyPayloads(payloads, context, hit),
      explode: (spec: any) => this.explosions.explode(spec),
      spawnProjectile: (spec: any) => this.projectiles.spawn(spec),
      damageCollider: (collider: any, damage: any, point: any, source: any) => {
        this.damageCollider?.(collider, damage, point, source)
      },
      applyStatus: (target: any, statusId: any, config: any, application: any) =>
        this.statuses.apply(target, statusId, config, application),
      knockback: (target: { knock: { x: any; z: any; t: any } }, x: any, z: any, duration: any) => {
        target.knock = { x, z, t: duration }
      },
    }
    return context
  }

  #handleSelection(weaponry: any) {
    const slot = this.input.consumeWeaponSlot?.()
    if (slot !== null && slot !== undefined) {
      this.#select(weaponry, slot - 1)
    }
    if (this.input.wasPressed?.(INPUT_ACTIONS.SWITCH_WEAPON)) {
      this.#cycle(weaponry, 1)
    }
    const steps = this.input.consumeWheelSteps?.() ?? 0
    if (steps !== 0) {
      const direction = steps > 0 ? 1 : -1
      const count = Math.abs(steps)
      for (let i = 0; i < count; i++) {
        this.#cycle(weaponry, direction)
      }
    }
  }

  #select(weaponry: { select: (arg0: any, arg1: { silent: boolean }) => any; current: { id: any }; curW: any }, index: any, { silent = false } = {}) {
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

  #cycle(weaponry: { cycle: (arg0: any) => any; current: { id: any }; curW: any }, direction: any) {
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

  #beginReload(mods: any) {
    const player = this.player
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

  #tryFire(mods: any) {
    const player = this.player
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
    weaponry.consumeShot(weapon.shotCooldown(mods))
    this.#applyRecoil(player, definition.stats.recoil ?? 0)

    const context = this.#prepareShot(player, weapon, mods)
    const result = this.executor.execute(weapon, context)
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
    })
    return 'fired'
  }

  #applyRecoil(player: { recoil: number; pitch: number }, recoil: number) {
    player.recoil = Math.min(
      LEGACY_COMBAT_TUNING.recoilCap,
      player.recoil + recoil * LEGACY_COMBAT_TUNING.recoilVisualFactor,
    )
    // Legacy always draws the random factor, even for a zero-recoil shot.
    const factor =
      LEGACY_COMBAT_TUNING.recoilPitchMin +
      this.random() * LEGACY_COMBAT_TUNING.recoilPitchRange
    player.pitch = clamp(
      player.pitch + recoil * LEGACY_COMBAT_TUNING.recoilPitchFactor * factor,
      -PLAYER_LOOK.pitchLimit,
      PLAYER_LOOK.pitchLimit,
    )
  }

  #prepareShot(player: { yaw: any; pitch: any }, weapon: { definition: any; rarity: { id: any } }, mods: string | string[]) {
    const definition = weapon.definition
    const context = this.context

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
    context.yaw = player.yaw
    context.pitch = player.pitch
    context.source = createDamageSource({
      attacker: player,
      weaponId: definition.id,
      rarity: weapon.rarity.id,
      damageType:
        definition.delivery.damageType ??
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
  #computeOrigins(player: { position: any; yaw: any; pitch: any; view: string }) {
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
    } else if (player.view === PLAYER_VIEWS.FIRST_PERSON) {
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
    if (player.view === PLAYER_VIEWS.FIRST_PERSON) {
      origin.x = eyeX
      origin.y = eyeY
      origin.z = eyeZ
    } else {
      origin.x = muzzle.x
      origin.y = muzzle.y
      origin.z = muzzle.z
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
