import { clamp } from "@/shared/utils/math"
import { grenadeArc } from "@/game/systems/combat/grenade-arc"
import { aimVector } from "@/game/weapons/capabilities/deliveries"
import { PLAYER_LOOK } from "@/game/entities/player/player-state"
import { COMBAT_TUNING } from "@/game/data/weapon-profiles"
import { CRITICAL_MULTIPLIER, critChance } from "@/game/data/stations"
import { explosiveRound, modLevel, recoilMultiplier, weaponDamage } from "@/game/weapons/weapon-modifiers"
import { recoilShare, triggerFor } from "@/game/weapons/attachment-fire"
import { DAMAGE_TYPES, applyDamage, createDamageSource, type DamageSource, type DamageTarget } from "@/game/weapons/damage"
import { CAPABILITY_KINDS, type CapabilityRegistry } from "@/game/weapons/capability-registry"
import { DELIVERY_DAMAGE_TYPES, WeaponExecutor } from "@/game/weapons/weapon-executor"
import { WEAPON_EVENTS } from "@/game/weapons/weapon-events"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import type { EventEmitter } from "@/game/core/event-bus"
import type { GameInput } from "@/game/core/game-input"
import type { Player } from "@/game/entities/player/player"
import type { Weaponry } from "@/game/components/player/weaponry"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import type { WeaponRuntime } from "@/game/weapons/weapon-runtime"
import type { BeamFx, CapabilityDescriptor, CombatContext, EnemyView, HitDescriptor, HitTarget, ParticleFx, PayloadSummary, TriggerInput, Vec3, WeaponDefinition, WorldQueries } from "@/game/weapons/types"
import type { ExplosionSystem } from "@/game/systems/combat/explosion-system"
import type { ProjectileSystem } from "@/game/systems/combat/projectile-system"
import { ShotOrigin } from "@/game/systems/combat/shot-origin"
import { collectEnemyViews } from "@/game/systems/combat/enemy-views"

const EMPTY_LIST: readonly never[] = Object.freeze([])

/** How far the aim of a throw looks for what is under the crosshair: no grenade flies further. */
const THROW_AIM_RANGE = 120

/** How far a shot of a weapon reaches: a blade its range, a bullet or a throw anything. */
const reachOf = (definition: WeaponDefinition) => definition.stats.melee?.range ?? Infinity

/** An enemy actor, or a flat stand-in carrying its own coordinates. */
export type CombatEnemy = HitTarget &
  Partial<Vec3> & {
    position?: Vec3
    radius?: number
    height?: number
  }

export interface CombatSystemOptions {
  player: Player
  input: GameInput
  world?: WorldQueries | null
  registry: WeaponRegistry
  events?: EventEmitter | null
  executor?: WeaponExecutor | null
  explosions?: ExplosionSystem | null
  projectiles?: ProjectileSystem | null
  /** Enemies of the run. */
  getEnemies?: () => Iterable<CombatEnemy | null | undefined>
  /** Gameplay RNG draw in `[0, 1)`: the run's own stream, never the clock's. */
  random: () => number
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
 * Turns the input into selections, reloads and shots of the weapon in hand, and
 * routes what the shots hit.
 *
 * Nothing here depends on one weapon: what a weapon does comes from the
 * capabilities of its definition (`trigger`, `modifiers`, `delivery`,
 * `payload`), looked up in the registry.
 */
export class CombatSystem {
  declare context: CombatContext | null
  declare projectiles: ProjectileSystem | null
  declare explosions: ExplosionSystem | null
  declare executor: WeaponExecutor | null
  declare events: EventEmitter | null
  declare capabilities: CapabilityRegistry | null
  declare registry: WeaponRegistry | null
  declare world: WorldQueries | null
  declare input: GameInput | null
  declare player: Player | null
  declare dynamicModifiers: CapabilityDescriptor[]
  declare fx: {
    beams: BeamFx[]
    particles: ParticleFx[]
  }
  declare enemyViews: EnemyView[]
  declare disposed: boolean
  readonly origin = new ShotOrigin()
  declare impactHit: HitDescriptor
  /** Vertical way of the next kick: each shot answers the one before. */
  #kickUp = 1
  declare triggerInput: Required<TriggerInput>
  declare random: () => number
  declare getEnemies: NonNullable<CombatSystemOptions["getEnemies"]>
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
      getEnemies = () => EMPTY_LIST,
      random,
    }: CombatSystemOptions = {} as CombatSystemOptions,
  ) {
    // All are required: the empty default only serves the check.
    const missing = [
      [player, "a player"],
      [input, "an input system"],
      [registry, "a weapon registry"],
      [random, "a draw"],
    ].find(([value]) => !value)

    if (missing) throw new TypeError(`CombatSystem requires ${missing[1]}`)

    this.player = player
    this.input = input
    this.world = world
    this.registry = registry
    this.capabilities = registry.capabilities
    this.events = events
    this.executor = executor ?? new WeaponExecutor({ registry })
    this.explosions = explosions
    this.projectiles = projectiles
    this.getEnemies = getEnemies
    this.random = random

    /** Reusable enemy views passed to the ray queries and the deliveries. */
    this.enemyViews = []
    /** FX accumulator of the current shot (`{ beams, particles }`). */
    this.fx = {
      beams: [],
      particles: [],
    }
    this.triggerInput = { pressed: false, held: false, altPressed: false, dt: 0 }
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

    this.syncSpeedScale()
  }

  /** Something else is in the hands: the weapon neither fires nor reloads. */
  handsBusy = false

  /** How far what the player fired this frame reaches, for the sound of where it lands: a blade's range, `Infinity` for a bullet or a throw, `null` without a shot. */
  shotReach: number | null = null

  /** Advances the weapon state by one frame. */
  update(dt: number) {
    this.shotReach = null

    if (this.disposed) return

    const player = this.player

    if (!player || !player.alive) return

    const weaponry = player.weaponry
    const mods = Array.isArray(player.mods) ? player.mods : EMPTY_LIST

    const tick = weaponry.tick(dt)

    if (tick.reloadFinished) {
      this.events?.emit(WEAPON_EVENTS.RELOAD_FINISHED, { player, weaponId: weaponry.current?.id ?? null })
    }

    this.#handleSelection(weaponry)

    if (this.handsBusy) {
      this.syncSpeedScale()
      return
    }

    if (this.input!.wasPressed(INPUT_ACTIONS.RELOAD)) {
      this.#beginReload(mods)
    }

    const weapon = weaponry.current

    if (weapon) {
      const fired = triggerFor(weapon.definition.trigger, weapon.attachments)
      const trigger = this.capabilities!.require(CAPABILITY_KINDS.TRIGGER, fired.type)
      const triggerInput = this.triggerInput
      triggerInput.pressed = Boolean(this.input!.wasPressed(INPUT_ACTIONS.FIRE))
      triggerInput.held = Boolean(this.input!.isDown(INPUT_ACTIONS.FIRE))
      triggerInput.altPressed = Boolean(this.input!.wasPressed(INPUT_ACTIONS.AIM))
      triggerInput.dt = dt
      // The last shot ages for the trigger of a match, which recoils by how long the weapon rested.
      const { triggerState } = weapon
      triggerState.sinceShot = triggerState.sinceShot === undefined ? Infinity : triggerState.sinceShot + dt
      const requested = trigger.fire(triggerState, triggerInput, fired)

      for (let i = 0; i < requested; i++) {
        if (this.#tryFire(mods) !== "fired") break
      }
    }

    this.syncSpeedScale()
  }

  /** The enemies of the frame as the shots see them. */
  collectEnemyViews(): EnemyView[] {
    return collectEnemyViews(this.enemyViews, this.getEnemies() ?? EMPTY_LIST)
  }

  /**
   * Resolve the impact of a projectile spawned by a weapon delivery: the
   * projectile payloads are applied at the impact point.
   *
   * @param projectile Runtime record of the projectile system.
   */
  handleProjectileImpact(
    projectile: ImpactingProjectile,
    record: {
      target: HitTarget | null
      point: Vec3
      direction: Vec3
    },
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
  throwOnce(weaponId: string) {
    const player = this.player!

    if (!player.alive) return false

    const weapon = this.registry!.createInstance(weaponId, { mods: player.mods })
    const context = this.#prepareShot(player, weapon, player.mods)
    context.damageScale = weapon.triggerState.damageScale
    this.executor!.execute(weapon, context)
    this.shotReach = reachOf(weapon.definition)
    this.events?.emit(WEAPON_EVENTS.FIRED, {
      player,
      weaponId: weapon.id,
      rarity: weapon.rarity.id,
      hit: false,
      killed: false,
      spawned: true,
      empty: false,
      fx: {
        beams: [],
        particles: this.fx.particles.slice(),
      },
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
    this.origin.place(player)
    this.collectEnemyViews()
    const aim = this.origin.heading(player, this.world, this.enemyViews, THROW_AIM_RANGE)
    const { x, y, z } = aimVector(aim.yaw, aim.pitch)
    const speed = config.speed!
    const points = grenadeArc(
      {
        from: { ...this.origin.muzzle },
        velocity: { x: x * speed, y: y * speed + (config.lift ?? 0), z: z * speed },
        gravity: config.gravity!,
        life: config.life!,
        minY: config.minY!,
      },
      this.world!,
    )
    const blast = payload.find(({ type }) => type === "explode")
    return {
      points,
      radius: blast?.radius as number,
    }
  }

  reset() {
    this.enemyViews.length = 0
    this.fx.beams.length = 0
    this.fx.particles.length = 0
    this.dynamicModifiers.length = 0
    this.syncSpeedScale()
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
    this.getEnemies = () => EMPTY_LIST
    this.context = null
    this.disposed = true
  }

  #createContext(): CombatContext {
    const context: CombatContext = {
      shooter: this.player!,
      // May be null without a world; the deliveries are only run with one.
      world: this.world!,
      enemies: this.enemyViews,
      mods: EMPTY_LIST,
      yaw: 0,
      pitch: 0,
      rayOrigin: this.origin.ray,
      muzzle: this.origin.muzzle,
      source: null,
      dynamicModifiers: this.dynamicModifiers,
      fx: this.fx,
      random: () => this.random(),
      applyDamage: (target, amount, meta) => applyDamage(target as DamageTarget, amount, meta?.source ?? null),
      applyPayloads: (payloads, hit) => this.executor!.applyPayloads(payloads, context, hit),
      explode: (spec) => this.explosions!.explode(spec),
      spawnProjectile: (spec) => this.projectiles!.spawn(spec),
      knockback: (target, x, z, duration) => {
        const actor = target as HitTarget & {
          knock?: {
            x: number
            z: number
            t: number
          }
        }
        actor.knock = { x, z, t: duration }
      },
    }
    return context
  }

  #handleSelection(weaponry: Weaponry) {
    const slot = this.input!.consumeWeaponSlot()

    if (slot !== null) this.#select(weaponry, slot - 1)

    if (this.input!.wasPressed(INPUT_ACTIONS.SWITCH_WEAPON)) this.#cycle(weaponry, 1)

    const steps = this.input!.consumeWheelSteps()

    for (let i = 0; i < Math.abs(steps); i++) this.#cycle(weaponry, steps > 0 ? 1 : -1)
  }

  #select(weaponry: Weaponry, index: number, { silent = false } = {}) {
    return this.#switched(weaponry, weaponry.select(index, { silent }), silent)
  }

  #cycle(weaponry: Weaponry, direction: number) {
    return this.#switched(weaponry, weaponry.cycle(direction))
  }

  /** Tells the run the weapon in hand changed, when it did. */
  #switched(weaponry: Weaponry, changed: boolean, silent = false) {
    if (changed) this.events?.emit(WEAPON_EVENTS.SWITCHED, { player: this.player, weaponId: weaponry.current?.id ?? null, index: weaponry.curW, silent })
    return changed
  }

  #beginReload(mods: readonly string[]) {
    const player = this.player!
    const weaponry = player.weaponry
    const weapon = weaponry.current

    if (!weapon) return

    const outcome = weaponry.beginReload(mods)

    if (outcome.started) {
      this.events?.emit(WEAPON_EVENTS.RELOAD_STARTED, { player, weaponId: weapon.id, duration: weaponry.reloadDur })
    } else if (outcome.empty) {
      this.events?.emit(WEAPON_EVENTS.EMPTY, { player, weaponId: weapon.id, outOfAmmo: true })
    }
  }

  #tryFire(mods: readonly string[]) {
    const player = this.player!
    const weaponry = player.weaponry
    const weapon = weaponry.current

    if (!weapon || !player.alive) return "blocked"
    if (weaponry.fireCd > 0 || weaponry.reloadT > 0 || weaponry.swapT > 0) {
      return "blocked"
    }

    if (weapon.mag <= 0) {
      if (weapon.ammo > 0) {
        this.#beginReload(mods)
        return "handled"
      }

      weaponry.fireCd = COMBAT_TUNING.emptyClickCooldown
      this.events?.emit(WEAPON_EVENTS.EMPTY, { player, weaponId: weapon.id, outOfAmmo: true })
      // Switch to a weapon that still has ammunition.
      for (let i = 0; i < weaponry.weapons.length; i++) {
        const other = weaponry.weapons[i]

        if (other && other !== weapon && (other.mag > 0 || other.ammo > 0)) {
          this.#select(weaponry, i)
          break
        }
      }

      return "handled"
    }

    const definition = weapon.definition
    const { triggerState } = weapon
    weaponry.consumeShot(triggerState.cooldown ?? weapon.shotCooldown(mods))

    // Told to the trigger: a shot went, and how long the weapon had rested before it, for its recoil.
    const rested = triggerState.sinceShot ?? Infinity
    triggerState.shots = (triggerState.shots ?? 0) + 1
    triggerState.sinceShot = 0

    // The bullet leaves along the aim, then the kick moves the aim for the
    // next shot: a bullet thrown along its own kick misses whatever is far.
    const context = this.#prepareShot(player, weapon, mods)
    this.#applyRecoil(player, (definition.stats.recoil ?? 0) * recoilShare(weapon.attachments, rested))
    context.damageScale = triggerState.damageScale

    if (definition.delivery.type === "melee") {
      // A blade strikes true by chance, never without a level of it.
      const critical = critChance(weapon.tunes) > 0 && this.random() < critChance(weapon.tunes)

      if (critical) {
        context.damageScale = (context.damageScale ?? 1) * CRITICAL_MULTIPLIER
        context.source = createDamageSource({ ...context.source, critical })
      }
    }

    const result = this.executor!.execute(weapon, context)

    if (definition.delivery.type === "melee") {
      weaponry.swingT = weaponry.swingDur
      // A blow that brings a zombie down is felt in the arm: the blade comes
      // back slower, less so with a better cadence.
      const heavy = weaponDamage(weapon, mods) * (context.damageScale ?? 1) >= COMBAT_TUNING.meleeHeavyDamage

      if (result.killed || (result.hit && heavy)) {
        const recovery = COMBAT_TUNING.meleeRecovery * Math.max(0.2, 1 - COMBAT_TUNING.meleeRecoveryPerLevel * (weapon.tunes.rate ?? 0))
        weaponry.fireCd = Math.max(weaponry.fireCd, recovery)
      }
    }

    if (result.empty) {
      this.events?.emit(WEAPON_EVENTS.EMPTY, { player, weaponId: weapon.id, outOfAmmo: false })
    }

    this.shotReach = reachOf(definition)
    this.events?.emit(WEAPON_EVENTS.FIRED, {
      player,
      weaponId: weapon.id,
      rarity: weapon.rarity.id,
      hit: Boolean(result.hit),
      killed: Boolean(result.killed),
      spawned: Boolean(result.spawned),
      empty: Boolean(result.empty),
      fx: { beams: this.fx.beams.slice(), particles: this.fx.particles.slice() },
      sfx: definition.presentation.sfx ?? null,
      attack: triggerState.attack,
      step: triggerState.step,
    })
    return "fired"
  }

  #applyRecoil(player: Player, recoil: number) {
    player.recoil = Math.min(COMBAT_TUNING.recoilCap, player.recoil + recoil * COMBAT_TUNING.recoilVisualFactor)
    // Always draw the random factor, even for a shot without recoil, so that the
    // sequence stays the same.
    const draw = this.random()
    const factor = COMBAT_TUNING.recoilPitchMin + draw * COMBAT_TUNING.recoilPitchRange

    if (!recoil) return
    // Up then down, on a random diagonal: the aim shakes without drifting.
    const up = this.#kickUp
    const side = ((draw * 97) % 1) * 2 - 1
    this.#kickUp = -up
    player.recoilUp = up
    player.recoilSide = side
    const push = recoil * COMBAT_TUNING.recoilPitchFactor * factor * recoilMultiplier(player.mods ?? EMPTY_LIST)
    player.pitch = clamp(player.pitch + push * up, -PLAYER_LOOK.pitchLimit, PLAYER_LOOK.pitchLimit)
    player.yaw += push * side
  }

  #prepareShot(player: Player, weapon: WeaponRuntime, mods: readonly string[]) {
    const definition = weapon.definition
    const context = this.context!

    this.collectEnemyViews()
    this.origin.place(player)

    this.fx.beams.length = 0
    this.fx.particles.length = 0
    this.fx.particles.push({
      x: this.origin.muzzle.x,
      y: this.origin.muzzle.y,
      z: this.origin.muzzle.z,
      count: 3,
      color: 0xffe066,
      speed: 1.5,
      life: 0.12,
      gravity: 2,
    })

    const dynamicModifiers = this.dynamicModifiers
    dynamicModifiers.length = 0

    if (Array.isArray(mods) && definition.delivery.type === "hitscan") {
      const explosive = modLevel(mods, "explosive")

      if (explosive) {
        const { radius, damageFactor } = explosiveRound(mods)

        dynamicModifiers.push({ type: "explosive-round", radius, damageFactor, melee: Boolean(definition.stats.melee) })
      }

      const piercing = modLevel(mods, "piercing")

      if (piercing) dynamicModifiers.push({ type: "pierce", count: piercing })
    }

    context.mods = mods
    const aim = definition.stats.melee ? player : this.origin.heading(player, this.world, this.enemyViews, COMBAT_TUNING.maxRange)
    context.yaw = aim.yaw
    context.pitch = aim.pitch
    context.source = createDamageSource({
      attacker: player,
      weaponId: definition.id,
      rarity: weapon.rarity.id,
      damageType: (definition.delivery.damageType as string | undefined) ?? DELIVERY_DAMAGE_TYPES[definition.delivery.type] ?? DAMAGE_TYPES.HITSCAN,
    })
    return context
  }

  /** The weapon in hand sets how fast the player moves. */
  syncSpeedScale() {
    const player = this.player

    if (!player?.movement) return

    const weapon = player.weaponry?.current ?? null
    player.movement.speedMultiplier = weapon?.definition.stats.moveMul ?? 1
  }
}
