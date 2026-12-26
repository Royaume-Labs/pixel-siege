import { describe, expect, it, vi } from 'vitest'
import { PLAYER_VIEWS } from '../../core/constants.ts'
import { EventBus } from '../../core/event-bus.ts'
import { LEGACY_COMBAT_TUNING } from '../../data/weapon-profiles.ts'
import { ACTOR_EVENTS, Actor } from '../../entities/actor.ts'
import type { ActorHitEvent, ActorKilledEvent } from '../../entities/actor.ts'
import type { PlayerView } from '../../entities/player/player.ts'
import type { WeaponRuntime } from '../../weapons/weapon-runtime.ts'
import type { DamageSource } from '../../weapons/damage.ts'
import type { BeamFx, ParticleFx, Vec3 } from '../../weapons/types.ts'
import type { CombatSystemOptions } from './combat-system.ts'
import type { ExplosionTarget } from './explosion-system.ts'
import { Player } from '../../entities/player/player.ts'
import { PLAYER_LOOK } from '../../entities/player/player-state.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'
import { createWeaponRegistry } from '../../weapons/weapon-arsenal.ts'
import { INPUT_ACTIONS } from '../input/input-bindings.ts'
import {
  createBox,
  createBoxWorld,
  createStubInput,
} from '../player/player-test-world.ts'
import { CombatSystem } from './combat-system.ts'
import { ExplosionSystem } from './explosion-system.ts'
import { ProjectileSystem } from './projectile-system.ts'
import { StatusEffectSystem } from './status-effect-system.ts'
import type { WeaponRegistry } from '../../weapons/weapon-registry.ts'
import type { World } from '../../world/world.ts'

function createEnemy({
  id = 2,
  position = { x: 0, y: 0, z: 5 },
  maxHp = 100,
  radius = 0.4,
  height = 1.8,
} = {}) {
  const events = new EventBus()
  const actor = new Actor({ id, type: 'enemy', position, maxHp, events })
  actor.radius = radius
  actor.height = height
  return actor
}

interface FiredEvent {
  hit: boolean
  killed: boolean
  rarity: string
  fx: { beams: BeamFx[]; particles: ParticleFx[] }
}

interface ExplosionEvent {
  source: DamageSource
  hits: number
  playerHit: boolean
}

type StartingWeapon =
  string | [string, Parameters<WeaponRegistry['createInstance']>[1]?]

interface SetupOptions {
  enemies?: (Actor | { position: Vec3 } | null)[]
  weapons?: StartingWeapon[]
  view?: PlayerView
  mods?: string[]
  world?: World | null
  registry?: WeaponRegistry | null
  random?: () => number
  damageCollider?: CombatSystemOptions['damageCollider']
  getMuzzle?: CombatSystemOptions['getMuzzle']
  playerPosition?: Vec3
}

function setup({
  enemies = [],
  weapons = ['pistol'],
  view = PLAYER_VIEWS.FIRST_PERSON,
  mods = [],
  world = null,
  registry = null,
  random = () => 0.5,
  damageCollider = null,
  getMuzzle = null,
  playerPosition = { x: 0, y: 0, z: 0 },
}: SetupOptions = {}) {
  const events = new EventBus()
  const fired: FiredEvent[] = []
  const switched: unknown[] = []
  const emptied: unknown[] = []
  const reloadStarted: { duration: number }[] = []
  const reloadFinished: unknown[] = []
  const explosionEvents: ExplosionEvent[] = []
  events.on(WEAPON_EVENTS.FIRED, (payload: FiredEvent) => fired.push(payload))
  events.on(WEAPON_EVENTS.SWITCHED, (payload) => switched.push(payload))
  events.on(WEAPON_EVENTS.EMPTY, (payload) => emptied.push(payload))
  events.on(WEAPON_EVENTS.RELOAD_STARTED, (payload: { duration: number }) =>
    reloadStarted.push(payload),
  )
  events.on(WEAPON_EVENTS.RELOAD_FINISHED, (payload) =>
    reloadFinished.push(payload),
  )
  events.on(WEAPON_EVENTS.EXPLOSION, (payload: ExplosionEvent) =>
    explosionEvents.push(payload),
  )

  const player = new Player({
    id: 1,
    events,
    yaw: Math.PI,
    pitch: 0,
    view,
    position: playerPosition,
  })
  player.mods = mods

  const reg = registry ?? createWeaponRegistry()
  for (const entry of weapons) {
    const [id, options] = Array.isArray(entry) ? entry : [entry, {}]
    player.weaponry.pushStartingWeapon(reg.createInstance(id, options))
  }

  const input = createStubInput()
  let pendingSlot: number | null = null
  let pendingWheel = 0
  input.consumeWeaponSlot = () => {
    const slot = pendingSlot
    pendingSlot = null
    return slot
  }
  input.consumeWheelSteps = () => {
    const steps = pendingWheel
    pendingWheel = 0
    return steps
  }

  const worldObj = world ?? createBoxWorld()
  const explosions = new ExplosionSystem({
    events,
    world: worldObj,
    // The blast only meets the actors these tests give it.
    getEnemies: () => enemies as ExplosionTarget[],
    getPlayer: () => player,
  })
  const statuses = new StatusEffectSystem({
    capabilities: reg.capabilities,
    events,
  })
  const projectiles = new ProjectileSystem({
    events,
    world: worldObj,
    getEnemyViews: () => system.collectEnemyViews(),
    onImpact: (projectile, record) =>
      system.handleProjectileImpact(projectile, record),
  })
  const system = new CombatSystem({
    player,
    input,
    world: worldObj,
    registry: reg,
    events,
    explosions,
    projectiles,
    statuses,
    getEnemies: () => enemies,
    random,
    damageCollider,
    getMuzzle,
  })

  return {
    events,
    player,
    input,
    world: worldObj,
    registry: reg,
    explosions,
    statuses,
    projectiles,
    system,
    enemies,
    fired,
    switched,
    emptied,
    reloadStarted,
    reloadFinished,
    explosionEvents,
    setSlot: (slot: number | null) => {
      pendingSlot = slot
    },
    setWheel: (steps: number) => {
      pendingWheel = steps
    },
  }
}

type Context = ReturnType<typeof setup>

function pressFire(ctx: Context, dt = 0.016) {
  ctx.input.pressed.add(INPUT_ACTIONS.FIRE)
  ctx.input.down.add(INPUT_ACTIONS.FIRE)
  ctx.system.update(dt)
  ctx.input.endFrame()
  ctx.input.down.delete(INPUT_ACTIONS.FIRE)
}

function holdFire(ctx: Context, dt: number) {
  ctx.input.down.add(INPUT_ACTIONS.FIRE)
  ctx.system.update(dt)
}

function releaseFire(ctx: Context) {
  ctx.input.down.delete(INPUT_ACTIONS.FIRE)
}

describe('CombatSystem', () => {
  it('validates its dependencies', () => {
    const events = new EventBus()
    const player = new Player({ id: 1, events })
    const input = createStubInput()

    expect(() => new CombatSystem()).toThrow(TypeError)
    // @ts-expect-error invalid dependencies on purpose
    expect(() => new CombatSystem({ input })).toThrow(/player/)
    // @ts-expect-error invalid dependencies on purpose
    expect(() => new CombatSystem({ player })).toThrow(/input/)
    // @ts-expect-error invalid dependencies on purpose
    expect(() => new CombatSystem({ player, input })).toThrow(/registry/)
    expect(
      () =>
        new CombatSystem({
          player,
          input,
          registry: createWeaponRegistry(),
          // @ts-expect-error invalid dependencies on purpose
          damageCollider: 'nope',
        }),
    ).toThrow(/damageCollider/)
    expect(
      () =>
        new CombatSystem({
          player,
          input,
          registry: createWeaponRegistry(),
          // @ts-expect-error invalid dependencies on purpose
          getMuzzle: 3,
        }),
    ).toThrow(/getMuzzle/)
  })

  it('initialises the movement speed multiplier from the equipped weapon', () => {
    const minigun = setup({ weapons: ['minigun'] })
    expect(minigun.player.movement.speedMultiplier).toBe(0.72)

    const flamer = setup({ weapons: ['flamer'] })
    expect(flamer.player.movement.speedMultiplier).toBe(0.92)

    const pistol = setup({ weapons: ['pistol'] })
    expect(pistol.player.movement.speedMultiplier).toBe(1)
  })

  describe('triggers', () => {
    it('fires a tap weapon once per press and ignores the held trigger', () => {
      const ctx = setup({ weapons: ['pistol'] })

      pressFire(ctx)
      expect(ctx.fired).toHaveLength(1)
      expect(ctx.player.weaponry.current!.mag).toBe(11)
      expect(ctx.player.weaponry.fireCd).toBeCloseTo(0.26)

      // Cooldown elapsed, trigger still held without a new press.
      ctx.player.weaponry.fireCd = 0
      holdFire(ctx, 0.05)
      expect(ctx.fired).toHaveLength(1)
      expect(ctx.player.weaponry.current!.mag).toBe(11)
      releaseFire(ctx)

      pressFire(ctx)
      expect(ctx.fired).toHaveLength(2)
      expect(ctx.player.weaponry.current!.mag).toBe(10)
    })

    it('fires an automatic weapon while the trigger is held, gated by cooldown', () => {
      const ctx = setup({ weapons: ['smg'] })

      holdFire(ctx, 0.01)
      expect(ctx.fired).toHaveLength(1)
      expect(ctx.player.weaponry.fireCd).toBeCloseTo(0.068)

      holdFire(ctx, 0.05)
      expect(ctx.fired).toHaveLength(1)

      holdFire(ctx, 0.05)
      expect(ctx.fired).toHaveLength(2)
      expect(ctx.player.weaponry.current!.mag).toBe(30)
      releaseFire(ctx)

      ctx.system.update(0.2)
      expect(ctx.fired).toHaveLength(2)
    })

    it('blocks firing while swapping or reloading', () => {
      const ctx = setup({ weapons: ['pistol'] })
      ctx.player.weaponry.swapT = 0.2
      pressFire(ctx)
      expect(ctx.fired).toHaveLength(0)

      ctx.player.weaponry.swapT = 0
      ctx.player.weaponry.reloadT = 0.2
      pressFire(ctx)
      expect(ctx.fired).toHaveLength(0)
    })

    it('does nothing when the player is dead', () => {
      const ctx = setup({ weapons: ['pistol'] })
      ctx.player.alive = false

      pressFire(ctx)

      expect(ctx.fired).toHaveLength(0)
      expect(ctx.player.weaponry.current!.mag).toBe(12)
    })

    it('does nothing without an equipped weapon', () => {
      const ctx = setup({ weapons: [] })

      expect(() => pressFire(ctx)).not.toThrow()
      expect(ctx.fired).toHaveLength(0)
    })

    it('reduces the cooldown with the rapid fire mod', () => {
      const ctx = setup({ weapons: ['smg'], mods: ['rapidfire'] })

      pressFire(ctx)

      expect(ctx.player.weaponry.fireCd).toBeCloseTo(0.068 / 1.18)
    })
  })

  describe('ammunition and reload', () => {
    it('starts a reload when firing with an empty magazine and ammo in reserve', () => {
      const ctx = setup({ weapons: ['pistol'] })
      const pistol = ctx.player.weaponry.current!
      pistol.mag = 0

      pressFire(ctx)

      expect(ctx.reloadStarted).toHaveLength(1)
      expect(ctx.reloadStarted[0]).toMatchObject({
        player: ctx.player,
        weaponId: 'pistol',
        duration: 0.95,
      })
      expect(ctx.player.weaponry.reloadT).toBe(0.95)
      expect(ctx.fired).toHaveLength(0)
    })

    it('completes the reload when the timer elapses', () => {
      const ctx = setup({ weapons: ['pistol'] })
      const pistol = ctx.player.weaponry.current!
      pistol.mag = 0
      pressFire(ctx)

      ctx.input.pressed.add(INPUT_ACTIONS.RELOAD)
      ctx.system.update(0.5)
      ctx.input.endFrame()
      expect(ctx.player.weaponry.reloadT).toBeCloseTo(0.45)
      expect(ctx.reloadFinished).toHaveLength(0)

      ctx.system.update(0.5)
      expect(ctx.reloadFinished).toHaveLength(1)
      expect(ctx.reloadFinished[0]).toMatchObject({ weaponId: 'pistol' })
      expect(pistol.mag).toBe(12)
      expect(pistol.ammo).toBe(84)
    })

    it('reloads on the reload action with the fast reload mod', () => {
      const ctx = setup({ weapons: ['pistol'], mods: ['fastreload'] })
      const pistol = ctx.player.weaponry.current!
      pistol.mag = 4

      ctx.input.pressed.add(INPUT_ACTIONS.RELOAD)
      ctx.system.update(0.016)
      ctx.input.endFrame()

      expect(ctx.reloadStarted).toHaveLength(1)
      expect(ctx.reloadStarted[0].duration).toBeCloseTo(0.95 * 0.65)
      expect(ctx.player.weaponry.reloadT).toBeCloseTo(0.95 * 0.65)
    })

    it('ignores a reload when the magazine is full', () => {
      const ctx = setup({ weapons: ['pistol'] })

      ctx.input.pressed.add(INPUT_ACTIONS.RELOAD)
      ctx.system.update(0.016)
      ctx.input.endFrame()

      expect(ctx.reloadStarted).toHaveLength(0)
      expect(ctx.emptied).toHaveLength(0)
      expect(ctx.player.weaponry.reloadT).toBe(0)
    })

    it('reports an empty reload when no reserve ammunition remains', () => {
      const ctx = setup({ weapons: ['pistol'] })
      const pistol = ctx.player.weaponry.current!
      pistol.mag = 4
      pistol.ammo = 0

      ctx.input.pressed.add(INPUT_ACTIONS.RELOAD)
      ctx.system.update(0.016)
      ctx.input.endFrame()

      expect(ctx.reloadStarted).toHaveLength(0)
      expect(ctx.emptied).toEqual([
        { player: ctx.player, weaponId: 'pistol', outOfAmmo: true },
      ])
    })

    it('clicks empty and switches to a weapon that still has ammunition', () => {
      const ctx = setup({ weapons: ['pistol', 'smg'] })
      const [, pistol] = ctx.player.weaponry.weapons as WeaponRuntime[]
      pistol.mag = 0
      pistol.ammo = 0

      pressFire(ctx)

      expect(ctx.emptied).toEqual([
        { player: ctx.player, weaponId: 'pistol', outOfAmmo: true },
      ])
      expect(ctx.player.weaponry.fireCd).toBe(
        LEGACY_COMBAT_TUNING.emptyClickCooldown,
      )
      expect(ctx.player.weaponry.curW).toBe(0)
      expect(ctx.player.weaponry.current!.id).toBe('smg')
      expect(ctx.switched).toHaveLength(1)
      expect(ctx.switched[0]).toMatchObject({
        weaponId: 'smg',
        index: 0,
        silent: false,
      })
      expect(ctx.fired).toHaveLength(0)
    })

    it('stays on the empty weapon when no other weapon has ammunition', () => {
      const ctx = setup({ weapons: ['pistol', ['smg', { ammoFactor: 0 }]] })
      const [smg, pistol] = ctx.player.weaponry.weapons as WeaponRuntime[]
      pistol.mag = 0
      pistol.ammo = 0
      smg.mag = 0
      smg.ammo = 0

      pressFire(ctx)

      expect(ctx.player.weaponry.curW).toBe(1)
      expect(ctx.switched).toHaveLength(0)
      expect(ctx.emptied).toHaveLength(1)
    })
  })

  describe('weapon selection', () => {
    it('selects a slot from the input and emits the switch fact', () => {
      const ctx = setup({ weapons: ['pistol', 'smg'] })

      ctx.setSlot(1)
      ctx.system.update(0.016)

      expect(ctx.player.weaponry.curW).toBe(0)
      expect(ctx.player.weaponry.current!.id).toBe('smg')
      expect(ctx.switched).toEqual([
        { player: ctx.player, weaponId: 'smg', index: 0, silent: false },
      ])
      expect(ctx.player.weaponry.swapT).toBeCloseTo(0.22)

      // Selecting the current slot again does not emit.
      ctx.setSlot(1)
      ctx.system.update(0.016)
      expect(ctx.switched).toHaveLength(1)
    })

    it('cycles weapons with the mouse wheel', () => {
      const ctx = setup({ weapons: ['pistol', 'smg'] })

      ctx.setWheel(1)
      ctx.system.update(0.016)
      expect(ctx.player.weaponry.current!.id).toBe('smg')

      ctx.setWheel(1)
      ctx.system.update(0.016)
      expect(ctx.player.weaponry.current!.id).toBe('pistol')

      ctx.setWheel(-1)
      ctx.system.update(0.016)
      expect(ctx.player.weaponry.current!.id).toBe('smg')
      expect(ctx.switched).toHaveLength(3)
    })

    it('recomputes the movement speed multiplier after a switch', () => {
      const ctx = setup({ weapons: ['pistol', 'minigun'] })
      expect(ctx.player.movement.speedMultiplier).toBe(1)

      ctx.setSlot(1)
      ctx.system.update(0.016)

      expect(ctx.player.movement.speedMultiplier).toBe(0.72)
    })
  })

  describe('recoil', () => {
    it('accumulates the visual recoil and pushes the pitch up the legacy way', () => {
      const ctx = setup({ weapons: ['pistol'] })

      pressFire(ctx)

      expect(ctx.player.recoil).toBeCloseTo(
        0.05 * LEGACY_COMBAT_TUNING.recoilVisualFactor,
      )
      const factor =
        LEGACY_COMBAT_TUNING.recoilPitchMin +
        0.5 * LEGACY_COMBAT_TUNING.recoilPitchRange
      expect(ctx.player.pitch).toBeCloseTo(
        0.05 * LEGACY_COMBAT_TUNING.recoilPitchFactor * factor,
      )
    })

    it('answers each kick with one the other way', () => {
      const ctx = setup({ weapons: ['pistol'] })

      pressFire(ctx)
      expect(ctx.player.recoilUp).toBe(1)
      ctx.player.weaponry.fireCd = 0
      pressFire(ctx)

      expect(ctx.player.recoilUp).toBe(-1)
      expect(ctx.player.pitch).toBeCloseTo(0)
    })

    it('caps the visual recoil and clamps the pitch', () => {
      const ctx = setup({ weapons: ['sniper'] })
      const player = ctx.player
      player.pitch = PLAYER_LOOK.pitchLimit - 0.001
      player.recoil = LEGACY_COMBAT_TUNING.recoilCap

      pressFire(ctx)

      expect(player.recoil).toBe(LEGACY_COMBAT_TUNING.recoilCap)
      expect(player.pitch).toBeCloseTo(PLAYER_LOOK.pitchLimit)
    })
  })

  describe('hitscan', () => {
    it('routes the hit through Actor.isAttacked with a structured damage source', () => {
      const enemy = createEnemy({ position: { x: 0, y: 0, z: 5 } })
      const hits: ActorHitEvent[] = []
      const bus = enemy.events as EventBus
      bus.on(ACTOR_EVENTS.HIT, (payload: ActorHitEvent) => hits.push(payload))
      const ctx = setup({ weapons: ['pistol'], enemies: [enemy] })

      pressFire(ctx)

      expect(hits).toHaveLength(1)
      expect(enemy.hp).toBe(74)
      expect(hits[0].damage).toBe(26)
      expect(hits[0].source).toEqual({
        attacker: ctx.player,
        weaponId: 'pistol',
        rarity: 'common',
        damageType: 'hitscan',
      })
      expect(ctx.fired).toHaveLength(1)
      expect(ctx.fired[0]).toMatchObject({
        player: ctx.player,
        weaponId: 'pistol',
        rarity: 'common',
        hit: true,
        killed: false,
        spawned: false,
        empty: false,
        sfx: 'pistol',
      })
      expect(ctx.fired[0].fx.beams).toHaveLength(1)
      const beam = ctx.fired[0].fx.beams[0]
      expect(beam.color).toBe(0xffe9a8)
      expect(beam.life).toBe(0.06)
      expect(beam.thickness).toBe(0.035)
      // First-person muzzle: eye + right * 0.34 + forward * 0.62 - up * 0.3
      expect(beam.from.x).toBeCloseTo(-0.34)
      expect(beam.from.y).toBeCloseTo(1.34)
      expect(beam.from.z).toBeCloseTo(0.62)
      expect(ctx.fired[0].fx.particles.length).toBeGreaterThanOrEqual(1)
    })

    it('reports a kill and marks the target dead', () => {
      const enemy = createEnemy({
        position: { x: 0, y: 0, z: 5 },
        maxHp: 20,
      })
      const kills: ActorKilledEvent[] = []
      const bus = enemy.events as EventBus
      bus.on(ACTOR_EVENTS.KILLED, (payload: ActorKilledEvent) =>
        kills.push(payload),
      )
      const ctx = setup({ weapons: ['pistol'], enemies: [enemy] })

      pressFire(ctx)

      expect(kills).toHaveLength(1)
      expect((kills[0].source as DamageSource).weaponId).toBe('pistol')
      expect(enemy.alive).toBe(false)
      expect(ctx.fired[0].killed).toBe(true)
      expect(ctx.fired[0].hit).toBe(true)

      // A second shot at the dead enemy deals no further damage.
      ctx.player.weaponry.fireCd = 0
      pressFire(ctx)
      expect(kills).toHaveLength(1)
      expect(ctx.fired[1].hit).toBe(false)
    })

    it('misses when the enemy is outside the aim direction', () => {
      const enemy = createEnemy({ position: { x: 5, y: 0, z: 5 } })
      const ctx = setup({ weapons: ['pistol'], enemies: [enemy] })

      pressFire(ctx)

      expect(enemy.hp).toBe(100)
      expect(ctx.fired[0].hit).toBe(false)
    })

    it('applies rarity, hawk damage and hawk spread reduction', () => {
      const enemy = createEnemy({ position: { x: 0, y: 0, z: 5 } })
      const ctx = setup({
        weapons: [['pistol', { rarityIdx: 2 }]],
        mods: ['hawk'],
        enemies: [enemy],
      })

      pressFire(ctx)

      expect(enemy.hp).toBeCloseTo(100 - 26 * 1.26 * 1.15)
      expect(ctx.fired[0].rarity).toBe('rare')
    })

    it('applies the shotgun pellet falloff with distance', () => {
      const near = createEnemy({
        id: 2,
        position: { x: 0, y: 0, z: 4 },
        maxHp: 1000,
        height: 4,
      })
      const nearCtx = setup({ weapons: ['shotgun'], enemies: [near] })
      pressFire(nearCtx)
      // The ray enters the cylinder 0.4 before its center.
      const nearFalloff = 1 - (4 - 0.4) / 26
      expect(near.hp).toBeCloseTo(1000 - 9 * 14 * nearFalloff)
      expect(nearCtx.fired[0].fx.beams).toHaveLength(9)

      const far = createEnemy({
        id: 2,
        position: { x: 0, y: 0, z: 22 },
        maxHp: 1000,
        height: 4,
      })
      const farCtx = setup({ weapons: ['shotgun'], enemies: [far] })
      pressFire(farCtx)
      // 1 - 21.6 / 26 = 0.169 → clamped to the 0.35 floor.
      expect(far.hp).toBeCloseTo(1000 - 9 * 14 * 0.35)
    })

    it('pierces multiple targets up to the weapon pierce count, nearest first', () => {
      const first = createEnemy({
        id: 2,
        position: { x: 0, y: 0, z: 4 },
        maxHp: 1000,
        height: 4,
      })
      const second = createEnemy({
        id: 3,
        position: { x: 0, y: 0, z: 8 },
        maxHp: 1000,
        height: 4,
      })
      const third = createEnemy({
        id: 4,
        position: { x: 0, y: 0, z: 12 },
        maxHp: 1000,
        height: 4,
      })
      const fourth = createEnemy({
        id: 5,
        position: { x: 0, y: 0, z: 16 },
        maxHp: 1000,
        height: 4,
      })
      const ctx = setup({
        weapons: ['sniper'],
        enemies: [fourth, third, second, first],
      })

      pressFire(ctx)

      expect(first.hp).toBeCloseTo(1000 - 210)
      expect(second.hp).toBeCloseTo(1000 - 210)
      expect(third.hp).toBeCloseTo(1000 - 210)
      // Sniper pierces 2 extra targets: the fourth one is spared.
      expect(fourth.hp).toBe(1000)
      expect(ctx.fired[0].fx.beams[0]).toMatchObject({
        life: 0.18,
        thickness: 0.07,
      })
    })

    it('damages destructible colliders and spawns impact particles on world hits', () => {
      const box = createBox({
        minx: -1,
        maxx: 1,
        miny: 0,
        maxy: 3,
        minz: 4,
        maxz: 5,
        destructible: true,
        hp: 100,
        maxhp: 100,
      })
      const damageCollider = vi.fn()
      const ctx = setup({
        weapons: ['pistol'],
        world: createBoxWorld({ box }),
        damageCollider,
      })

      pressFire(ctx)

      expect(damageCollider).toHaveBeenCalledTimes(1)
      const [collider, damage, point, source] = damageCollider.mock.calls[0]
      expect(collider).toBe(box)
      expect(damage).toBe(26)
      expect(point.x).toBeCloseTo(0)
      // The pistol recoil pitches the ray slightly up over the 4 units.
      expect(point.y).toBeCloseTo(1.64 + 4 * Math.tan(0.05 * 0.16 * 0.8), 2)
      // The legacy cast offsets the ray origin by 0.01 before the world query.
      expect(point.z).toBeCloseTo(3.99, 2)
      expect(source.weaponId).toBe('pistol')
      expect(ctx.fired[0].hit).toBe(false)
      expect(ctx.fired[0].fx.particles).toHaveLength(2)
    })

    it('halves the collider damage for multi-pellet weapons', () => {
      // A box behind a narrow doorway would be hit by a single pellet; use
      // the world hit path directly with a shotgun whose spread is zeroed.
      const box = createBox({
        minx: -5,
        maxx: 5,
        miny: 0,
        maxy: 3,
        minz: 4,
        maxz: 5,
        destructible: true,
      })
      const damageCollider = vi.fn()
      const ctx = setup({
        weapons: [['shotgun']],
        world: createBoxWorld({ box }),
        damageCollider,
        random: () => 0.5,
      })

      pressFire(ctx)

      expect(damageCollider).toHaveBeenCalledTimes(9)
      expect(damageCollider.mock.calls[0][1]).toBe(14 * 0.5)
    })

    it('uses the render-driven muzzle and ray origin in third person', () => {
      const ctx = setup({
        weapons: ['pistol'],
        view: PLAYER_VIEWS.THIRD_PERSON,
        getMuzzle: (_player: Player, out: Vec3) => {
          out.x = 1
          out.y = 2
          out.z = 3
          return out
        },
      })

      pressFire(ctx)

      const beam = ctx.fired[0].fx.beams[0]
      expect(beam.from).toEqual({ x: 1, y: 2, z: 3 })
      // The ray starts at the muzzle: nothing was hit along +Z from z = 3.
      expect(beam.to.z).toBeGreaterThan(3)
      // It leans from the muzzle towards the line under the crosshair.
      expect(beam.to.x).toBeLessThan(1)
    })

    it('uses the legacy third-person muzzle anchor without an override', () => {
      const ctx = setup({
        weapons: ['pistol'],
        view: PLAYER_VIEWS.THIRD_PERSON,
      })

      pressFire(ctx)

      // yaw = PI → right = (-1, 0), forward = (0, 1)
      expect(ctx.system.muzzle.x).toBeCloseTo(-0.22)
      expect(ctx.system.muzzle.y).toBeCloseTo(1.06)
      expect(ctx.system.muzzle.z).toBeCloseTo(1.2)
    })
  })

  describe('mods', () => {
    it('explodes on world hits with explosive rounds and damages nearby enemies', () => {
      const box = createBox({
        minx: -1,
        maxx: 1,
        miny: 0,
        maxy: 3,
        minz: 4,
        maxz: 5,
      })
      const bystander = createEnemy({
        id: 2,
        position: { x: 1.5, y: 0, z: 5.5 },
      })
      const ctx = setup({
        weapons: ['pistol'],
        mods: ['explosive'],
        enemies: [bystander],
        world: createBoxWorld({ box }),
      })

      pressFire(ctx)

      expect(ctx.explosionEvents).toHaveLength(1)
      expect(ctx.explosionEvents[0]).toMatchObject({
        radius: 2.4,
        hits: 1,
      })
      expect(ctx.explosionEvents[0].source).toMatchObject({
        attacker: ctx.player,
        weaponId: 'pistol',
        damageType: 'explosion',
      })
      expect(bystander.hp).toBeLessThan(100)
      expect(bystander.hp).toBeGreaterThan(0)
      const expectedFactor = 26 * 0.45
      const dx = 1.5 - 0
      const dz = 5.5 - 4
      const dy = 0 + 0.72 - 1.64
      const distance = Math.hypot(dx, dz, dy)
      const falloff = Math.max(0.25, 1 - distance / (2.4 + 0.4))
      expect(bystander.hp).toBeCloseTo(100 - expectedFactor * falloff)
    })

    it('does not spawn explosive rounds for non-hitscan deliveries', () => {
      const ctx = setup({
        weapons: ['axe'],
        mods: ['explosive'],
        enemies: [createEnemy({ position: { x: 0, y: 0, z: 2 } })],
      })

      pressFire(ctx)

      expect(ctx.explosionEvents).toHaveLength(0)
    })
  })

  describe('melee', () => {
    it('hits enemies inside the arc with damage and knockback', () => {
      const front = createEnemy({ id: 2, position: { x: 0, y: 0, z: 2 } })
      const behind = createEnemy({ id: 3, position: { x: 0, y: 0, z: -2 } })
      const side = createEnemy({ id: 4, position: { x: 4, y: 0, z: 0 } })
      const far = createEnemy({ id: 5, position: { x: 0, y: 0, z: 5 } })
      const ctx = setup({
        weapons: ['axe'],
        enemies: [front, behind, side, far],
      })

      pressFire(ctx)

      // A stab deals its share of the 95 damage of the knife.
      expect(front.hp).toBeCloseTo(62)
      expect(front.knock).toEqual({ x: 0, z: 9, t: 0.18 })
      expect(behind.hp).toBe(100)
      expect(side.hp).toBe(100)
      expect(far.hp).toBe(100)
      expect(ctx.fired[0].hit).toBe(true)
      expect(ctx.player.weaponry.swingT).toBe(ctx.player.weaponry.swingDur)
      expect(ctx.player.weaponry.current!.mag).toBe(Infinity)
      expect(ctx.fired[0].fx.beams).toHaveLength(1)
      expect(ctx.fired[0].fx.beams[0]).toMatchObject({
        color: 0xfff2c0,
        life: 0.12,
        thickness: 0.05,
      })
    })

    it('damages destructible colliders inside the melee arc', () => {
      const box = createBox({
        minx: -0.5,
        maxx: 0.5,
        miny: 0,
        maxy: 2,
        minz: 1,
        maxz: 2,
        destructible: true,
      })
      const damageCollider = vi.fn()
      const ctx = setup({
        weapons: ['axe'],
        world: createBoxWorld({ box }),
        damageCollider,
      })

      pressFire(ctx)

      expect(damageCollider).toHaveBeenCalledTimes(1)
      expect(damageCollider.mock.calls[0][0]).toBe(box)
      expect(damageCollider.mock.calls[0][1]).toBe(38)
      expect(damageCollider.mock.calls[0][2]).toEqual({ x: 0, y: 1, z: 1.5 })
    })
  })

  describe('flamer', () => {
    it('fires three short-range rays and damages enemies in the cone', () => {
      const target = createEnemy({ id: 2, position: { x: 0, y: 0, z: 5 } })
      const far = createEnemy({ id: 3, position: { x: 0, y: 0, z: 12 } })
      const ctx = setup({
        weapons: ['flamer'],
        enemies: [target, far],
      })

      pressFire(ctx)

      expect(target.hp).toBeCloseTo(100 - 3 * 7 * 0.9)
      expect(far.hp).toBe(100)
      expect(ctx.fired).toHaveLength(1)
      expect(ctx.fired[0].fx.beams).toHaveLength(0)
      // Muzzle particle plus one particle per ray.
      expect(ctx.fired[0].fx.particles).toHaveLength(4)
    })

    it('damages destructible colliders hit by the flames', () => {
      const box = createBox({
        minx: -1,
        maxx: 1,
        miny: 0,
        maxy: 3,
        minz: 3,
        maxz: 4,
        destructible: true,
      })
      const damageCollider = vi.fn()
      const ctx = setup({
        weapons: ['flamer'],
        world: createBoxWorld({ box }),
        damageCollider,
      })

      pressFire(ctx)

      expect(damageCollider).toHaveBeenCalledTimes(3)
      expect(damageCollider.mock.calls[0][1]).toBeCloseTo(7 * 0.6)
      expect(damageCollider.mock.calls[0][2].z).toBeCloseTo(3)
    })
  })

  describe('tesla', () => {
    it('hits the best primary target in the cone then chains with falloff', () => {
      const primary = createEnemy({
        id: 2,
        position: { x: 0, y: 0, z: 6 },
        maxHp: 200,
      })
      const close = createEnemy({
        id: 3,
        position: { x: 1.2, y: 0, z: 6 },
        maxHp: 200,
      })
      const far = createEnemy({
        id: 4,
        position: { x: 2.4, y: 0, z: 6 },
        maxHp: 200,
      })
      const isolated = createEnemy({
        id: 5,
        position: { x: 13, y: 0, z: 6 },
        maxHp: 200,
      })
      const behind = createEnemy({
        id: 6,
        position: { x: 0, y: 0, z: -6 },
        maxHp: 200,
      })
      const ctx = setup({
        weapons: ['tesla'],
        enemies: [far, isolated, close, primary, behind],
      })

      pressFire(ctx)

      expect(primary.hp).toBeCloseTo(200 - 42)
      expect(close.hp).toBeCloseTo(200 - 42 * 0.72)
      expect(far.hp).toBeCloseTo(200 - 42 * 0.72 ** 2)
      expect(isolated.hp).toBe(200)
      expect(behind.hp).toBe(200)
      expect(ctx.fired[0].hit).toBe(true)
      expect(ctx.fired[0].fx.beams).toHaveLength(3)
    })

    it('consumes the shot and reports an empty discharge when nothing is in the cone', () => {
      const behind = createEnemy({ position: { x: 0, y: 0, z: -6 } })
      const ctx = setup({ weapons: ['tesla'], enemies: [behind] })

      pressFire(ctx)

      expect(behind.hp).toBe(100)
      expect(ctx.fired).toHaveLength(1)
      expect(ctx.fired[0]).toMatchObject({ hit: false, empty: true })
      expect(ctx.emptied).toEqual([
        { player: ctx.player, weaponId: 'tesla', outOfAmmo: false },
      ])
      expect(ctx.player.weaponry.current!.mag).toBe(19)
      expect(behind.hp).toBe(100)
    })
  })

  describe('rocket', () => {
    it('spawns a projectile with the legacy rocket tuning', () => {
      const ctx = setup({ weapons: ['rocket'] })

      pressFire(ctx)

      expect(ctx.projectiles.projectiles).toHaveLength(1)
      const projectile = ctx.projectiles.projectiles[0]
      expect(projectile).toMatchObject({
        weaponId: 'rocket',
        definitionId: 'rocket',
        gravity: LEGACY_COMBAT_TUNING.projectileGravity,
        life: LEGACY_COMBAT_TUNING.projectileLife,
        minY: LEGACY_COMBAT_TUNING.projectileMinY,
        damage: 150,
      })
      // Recoil pitches the shot up before the projectile direction is built.
      expect(projectile.vz).toBeCloseTo(34, 1)
      expect(projectile.vy).toBeGreaterThan(0)
      expect(projectile.vx).toBeCloseTo(0)
      expect(projectile.payloads).toEqual([
        { type: 'damage' },
        {
          type: 'explode',
          radius: 5.5,
          damagePlayer: 0,
          damageWorld: LEGACY_COMBAT_TUNING.rocketExplosionWorldDamage,
        },
      ])
      expect(ctx.fired[0]).toMatchObject({
        weaponId: 'rocket',
        hit: false,
        spawned: true,
      })
    })

    it('resolves the direct hit and the explosion on an enemy impact', () => {
      // First-person muzzle x is -0.34 at the default yaw.
      const target = createEnemy({
        id: 2,
        position: { x: -0.34, y: 0, z: 6 },
        maxHp: 100,
      })
      const bystander = createEnemy({
        id: 3,
        position: { x: -0.34, y: 0, z: 6.8 },
        maxHp: 1000,
      })
      const ctx = setup({
        weapons: ['rocket'],
        enemies: [target, bystander],
      })

      pressFire(ctx)
      for (let i = 0; i < 10; i++) ctx.projectiles.update(0.05)

      expect(target.alive).toBe(false)
      expect(bystander.hp).toBeLessThan(1000)
      expect(ctx.explosionEvents).toHaveLength(1)
      expect(ctx.explosionEvents[0]).toMatchObject({
        radius: 5.5,
        hits: 1,
        playerHit: false,
      })
      expect(ctx.explosionEvents[0].source).toMatchObject({
        attacker: ctx.player,
        weaponId: 'rocket',
        damageType: 'explosion',
      })
      expect(ctx.projectiles.projectiles).toHaveLength(0)
    })

    it('explodes on the world impact point', () => {
      const box = createBox({
        minx: -2,
        maxx: 2,
        miny: 0,
        maxy: 4,
        minz: 5,
        maxz: 6,
      })
      const bystander = createEnemy({
        id: 2,
        position: { x: 0.5, y: 0, z: 4.5 },
      })
      const ctx = setup({
        weapons: ['rocket'],
        enemies: [bystander],
        world: createBoxWorld({ box }),
      })

      pressFire(ctx)
      for (let i = 0; i < 10; i++) ctx.projectiles.update(0.05)

      expect(ctx.explosionEvents).toHaveLength(1)
      expect(ctx.explosionEvents[0].hits).toBe(1)
      expect(bystander.hp).toBeLessThan(100)
    })

    it('deals no self damage from the rocket blast', () => {
      const ctx = setup({ weapons: ['rocket'] })
      ctx.player.position.z = 0.1

      pressFire(ctx)
      for (let i = 0; i < 100; i++) ctx.projectiles.update(0.05)

      expect(ctx.explosionEvents).toHaveLength(1)
      expect(ctx.explosionEvents[0].playerHit).toBe(false)
      expect(ctx.player.hp).toBe(100)
    })
  })

  describe('status and movement restrictions', () => {
    it('combines the weapon move multiplier with the status movement scale', () => {
      const ctx = setup({ weapons: ['minigun'] })
      expect(ctx.player.movement.speedMultiplier).toBe(0.72)

      ctx.statuses.apply(ctx.player, 'bind', { threshold: 1 }, { buildup: 0.5 })
      ctx.system.update(0.016)
      expect(ctx.player.movement.speedMultiplier).toBeCloseTo(0.72 * 0.625)

      ctx.statuses.apply(ctx.player, 'bind', { threshold: 1 }, { buildup: 0.5 })
      ctx.system.update(0.016)
      expect(ctx.player.movement.speedMultiplier).toBe(0)

      ctx.statuses.update(10)
      ctx.system.update(0.016)
      expect(ctx.player.movement.speedMultiplier).toBe(0.72)
    })
  })

  describe('lifecycle', () => {
    it('exposes reusable enemy views with legacy defaults', () => {
      const enemy = createEnemy({
        position: { x: 1, y: 2, z: 3 },
        radius: 0.6,
        height: 2,
      })
      const ctx = setup({ enemies: [enemy, null] })

      const views = ctx.system.collectEnemyViews()

      expect(views).toHaveLength(1)
      expect(views[0]).toMatchObject({
        actor: enemy,
        x: 1,
        y: 2,
        z: 3,
        radius: 0.6,
        height: 2,
        dead: false,
      })
      expect(ctx.system.collectEnemyViews()).toBe(views)

      enemy.alive = false
      expect(ctx.system.collectEnemyViews()[0].dead).toBe(true)
    })

    it('accepts plain targets exposing position only', () => {
      const ctx = setup({ enemies: [{ position: { x: 4, y: 5, z: 6 } }] })

      const views = ctx.system.collectEnemyViews()

      expect(views[0]).toMatchObject({
        x: 4,
        y: 5,
        z: 6,
        radius: 0.4,
        height: 1.8,
      })
    })

    it('resets its per-shot state', () => {
      const ctx = setup({ weapons: ['pistol'] })
      pressFire(ctx)
      expect(ctx.system.fx.beams.length).toBeGreaterThan(0)

      ctx.system.reset()

      expect(ctx.system.fx.beams).toHaveLength(0)
      expect(ctx.system.fx.particles).toHaveLength(0)
      expect(ctx.system.enemyViews).toHaveLength(0)
      expect(ctx.system.dynamicModifiers).toHaveLength(0)
    })

    it('stops updating and releases its references once disposed', () => {
      const ctx = setup({ weapons: ['pistol'] })

      ctx.system.dispose()
      ctx.system.dispose()

      expect(ctx.system.disposed).toBe(true)
      pressFire(ctx)
      expect(ctx.fired).toHaveLength(0)
      expect(ctx.system.player).toBeNull()
      expect(() => ctx.system.reset()).not.toThrow()
    })
  })
})
