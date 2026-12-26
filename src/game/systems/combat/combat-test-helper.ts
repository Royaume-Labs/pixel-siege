/* A combat system over a box world and enemies of the test. */
import { PLAYER_VIEWS } from '../../core/constants.ts'
import { EventBus } from '../../core/event-bus.ts'
import { Actor } from '../../entities/actor.ts'
import type { PlayerView } from '../../entities/player/player.ts'
import type { DamageSource } from '../../weapons/damage.ts'
import type { BeamFx, ParticleFx, Vec3 } from '../../weapons/types.ts'
import type { ExplosionTarget } from './explosion-system.ts'
import { Player } from '../../entities/player/player.ts'
import { WEAPON_EVENTS } from '../../weapons/weapon-events.ts'
import { createWeaponRegistry } from '../../weapons/weapon-arsenal.ts'
import { INPUT_ACTIONS } from '../input/input-bindings.ts'
import { createBoxWorld, createStubInput } from '../player/player-test-world.ts'
import { CombatSystem } from './combat-system.ts'
import { ExplosionSystem } from './explosion-system.ts'
import { ProjectileSystem } from './projectile-system.ts'
import type { WeaponRegistry } from '../../weapons/weapon-registry.ts'
import type { World } from '../../world/world.ts'

export function createEnemy({ id = 2, position = { x: 0, y: 0, z: 5 }, maxHp = 100, radius = 0.4, height = 1.8 } = {}) {
  const events = new EventBus()
  const actor = new Actor({ id, type: 'enemy', position, maxHp, events })
  actor.radius = radius
  actor.height = height
  return actor
}

export interface FiredEvent {
  hit: boolean
  killed: boolean
  rarity: string
  fx: {
    beams: BeamFx[]
    particles: ParticleFx[]
  }
}

export interface ExplosionEvent {
  source: DamageSource
  hits: number
  playerHit: boolean
}

export type StartingWeapon = string | [string, Parameters<WeaponRegistry['createInstance']>[1]?]

export interface SetupOptions {
  enemies?: (Actor | { position: Vec3 } | null)[]
  weapons?: StartingWeapon[]
  view?: PlayerView
  mods?: string[]
  world?: World | null
  registry?: WeaponRegistry | null
  random?: () => number
  playerPosition?: Vec3
}

export function setup({
  enemies = [],
  weapons = ['pistol'],
  view = PLAYER_VIEWS.FIRST_PERSON,
  mods = [],
  world = null,
  registry = null,
  random = () => 0.5,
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
  events.on(WEAPON_EVENTS.RELOAD_STARTED, (payload: { duration: number }) => reloadStarted.push(payload))
  events.on(WEAPON_EVENTS.RELOAD_FINISHED, (payload) => reloadFinished.push(payload))
  events.on(WEAPON_EVENTS.EXPLOSION, (payload: ExplosionEvent) => explosionEvents.push(payload))

  const player = new Player({ id: 1, events, yaw: Math.PI, pitch: 0, view, position: playerPosition })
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
    // The blast only meets the actors these tests give it.
    getEnemies: () => enemies as ExplosionTarget[],
    getPlayer: () => player,
  })
  const projectiles = new ProjectileSystem({
    events,
    world: worldObj,
    getEnemyViews: () => system.collectEnemyViews(),
    onImpact: (projectile, record) => system.handleProjectileImpact(projectile, record),
  })
  const system = new CombatSystem({
    player,
    input,
    world: worldObj,
    registry: reg,
    events,
    explosions,
    projectiles,
    getEnemies: () => enemies,
    random,
  })

  return {
    events,
    player,
    input,
    world: worldObj,
    registry: reg,
    explosions,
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

export type Context = ReturnType<typeof setup>

export function pressFire(ctx: Context, dt = 0.016) {
  ctx.input.pressed.add(INPUT_ACTIONS.FIRE)
  ctx.input.down.add(INPUT_ACTIONS.FIRE)
  ctx.system.update(dt)
  ctx.input.endFrame()
  ctx.input.down.delete(INPUT_ACTIONS.FIRE)
}

export function holdFire(ctx: Context, dt: number) {
  ctx.input.down.add(INPUT_ACTIONS.FIRE)
  ctx.system.update(dt)
}

export function releaseFire(ctx: Context) {
  ctx.input.down.delete(INPUT_ACTIONS.FIRE)
}
