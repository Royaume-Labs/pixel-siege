import { describe, expect, it } from 'vitest'
import { PLAYER_VIEWS } from '../core/constants.ts'
import { EventBus } from '../core/event-bus.ts'
import { Actor } from '../entities/actor.ts'
import { Player } from '../entities/player/player.ts'
import {
  createBoxWorld,
  createStubInput,
} from '../systems/player/player-test-world.ts'
import { CombatSystem } from '../systems/combat/combat-system.ts'
import { StatusEffectSystem } from '../systems/combat/status-effect-system.ts'
import { INPUT_ACTIONS } from '../systems/input/input-bindings.ts'
import { CAPABILITY_KINDS, CapabilityRegistry } from './capability-registry.ts'
import { defineWeapon } from './weapon-definition.ts'
import { WEAPON_EVENTS } from './weapon-events.ts'
import {
  createDefaultCapabilityRegistry,
  createWeaponRegistry,
} from './weapon-arsenal.ts'
import { WeaponRegistry } from './weapon-registry.ts'

/**
 * Example custom delivery: a stream of toilet paper that reaches the first
 * living actor in range and hands it to the weapon payloads. It only performs
 * hit detection through the combat context, like every built-in delivery.
 */
const toiletPaperStream = {
  execute(context: { shooter: { position: any }; enemies: any; applyPayloads: (arg0: any, arg1: { target: any; point: { x: any; y: any; z: any }; direction: { x: number; y: number; z: number }; amount: any; knockback: null; source: any; weaponId: any; damageType: any }) => void }, config: { range: number }, shot: { payload: any; damage: any; source: any; weaponId: any; damageType: any }) {
    const range = config.range ?? 20
    const origin = context.shooter.position
    let targetView = null
    let nearest = range
    for (const view of context.enemies) {
      if (view.dead) continue
      const distance = Math.hypot(view.x - origin.x, view.z - origin.z)
      if (distance <= nearest) {
        nearest = distance
        targetView = view
      }
    }
    if (!targetView) return { hit: false, killed: false }

    const target = targetView.actor ?? targetView
    context.applyPayloads(shot.payload, {
      target,
      point: {
        x: targetView.x,
        y: targetView.y + targetView.height * 0.5,
        z: targetView.z,
      },
      direction: { x: 0, y: 0, z: -1 },
      amount: shot.damage,
      knockback: null,
      source: shot.source,
      weaponId: shot.weaponId,
      damageType: shot.damageType,
    })
    return { hit: true, killed: target.alive === false }
  },
}

/**
 * Example custom payload: wraps the target by applying the reusable `bind`
 * status capability through the combat context, with the buildup declared by
 * the weapon definition.
 */
const wrapPayload = {
  apply(context: { applyStatus: (arg0: any, arg1: any, arg2: {}, arg3: { buildup: any; source: any; weaponId: any }) => void }, config = {}, hit: { target: any; source: any; weaponId: any }) {
    if (!hit.target) return { statusApplied: false }
    context.applyStatus(hit.target, config.status ?? 'bind', config, {
      buildup: config.buildup,
      source: hit.source,
      weaponId: hit.weaponId,
    })
    return { statusApplied: true }
  },
}

/**
 * Example custom trigger: only every second press fires, keeping its counter
 * in the per-runtime trigger state.
 */
const doublePressTrigger = {
  fire(state: { presses: number }, input: { pressed: any }) {
    if (!input.pressed) return 0
    state.presses = (state.presses ?? 0) + 1
    return state.presses % 2 === 0 ? 1 : 0
  },
}

function registerCustomCapabilities(capabilities: CapabilityRegistry) {
  capabilities.register(
    CAPABILITY_KINDS.DELIVERY,
    'toilet-paper-stream',
    toiletPaperStream,
  )
  capabilities.register(CAPABILITY_KINDS.PAYLOAD, 'wrap', wrapPayload)
  capabilities.register(
    CAPABILITY_KINDS.TRIGGER,
    'double-press',
    doublePressTrigger,
  )
  return capabilities
}

function toiletPaperDefinition(triggerType = 'tap') {
  return defineWeapon({
    id: 'toilet-paper-launcher',
    stats: {
      damage: 0,
      cooldown: 0.1,
      mag: 5,
      ammoMax: 20,
      reload: 1,
    },
    trigger: { type: triggerType },
    delivery: { type: 'toilet-paper-stream', range: 20 },
    payload: [
      {
        type: 'wrap',
        status: 'bind',
        threshold: 1,
        buildup: 0.5,
        duration: 0.4,
        immobilizeDuration: 0.6,
        decayRate: 0,
      },
    ],
    presentation: {
      modelAssetId: 'WEAPON_TOILET_PAPER',
      rarityAssets: { rare: { textureAssetId: 'TEX_TOILET_PAPER_RARE' } },
    },
  })
}

function setup({
  definition = toiletPaperDefinition(),
  enemyDistance = 3,
} = {}) {
  const events = new EventBus()
  const fired: unknown[] = []
  const statusApplied: unknown[] = []
  const statusRemoved: unknown[] = []
  events.on(WEAPON_EVENTS.FIRED, (payload) => fired.push(payload))
  events.on(WEAPON_EVENTS.STATUS_APPLIED, (payload) =>
    statusApplied.push(payload),
  )
  events.on(WEAPON_EVENTS.STATUS_REMOVED, (payload) =>
    statusRemoved.push(payload),
  )

  const capabilities = registerCustomCapabilities(
    createDefaultCapabilityRegistry(),
  )
  const registry = createWeaponRegistry({ capabilities })

  const target = new Actor({
    id: 2,
    type: 'enemy',
    position: { x: 0, y: 0, z: enemyDistance },
    maxHp: 100,
    events,
  })
  target.radius = 0.4
  target.height = 1.8

  const player = new Player({
    id: 1,
    events,
    yaw: Math.PI,
    view: PLAYER_VIEWS.FIRST_PERSON,
    position: { x: 0, y: 0, z: 0 },
  })
  const input = createStubInput()
  const statuses = new StatusEffectSystem({ capabilities, events })
  const system = new CombatSystem({
    player,
    input,
    world: createBoxWorld(),
    registry,
    events,
    statuses,
    getEnemies: () => [target],
    random: () => 0.5,
  })

  registry.register(definition)
  player.weaponry.pushStartingWeapon(
    registry.createInstance(definition.id, { rarityIdx: 2 }),
  )

  return {
    events,
    capabilities,
    registry,
    definition,
    player,
    input,
    target,
    statuses,
    system,
    fired,
    statusApplied,
    statusRemoved,
  }
}

function fire(ctx: { events?: EventBus; capabilities?: any; registry?: WeaponRegistry; definition?: object; player?: Player; input: any; target?: Actor; statuses?: StatusEffectSystem; system: any; fired?: any[]; statusApplied?: any[]; statusRemoved?: any[] }, dt = 0.016) {
  ctx.input.pressed.add(INPUT_ACTIONS.FIRE)
  ctx.input.down.add(INPUT_ACTIONS.FIRE)
  ctx.system.update(dt)
  ctx.input.endFrame()
  ctx.input.down.delete(INPUT_ACTIONS.FIRE)
}

describe('Weapon SDK custom capabilities', () => {
  it('registers custom capabilities alongside the legacy arsenal', () => {
    const capabilities = registerCustomCapabilities(
      createDefaultCapabilityRegistry(),
    )
    const registry = createWeaponRegistry({ capabilities })

    expect(registry.capabilities).toBe(capabilities)
    expect(
      capabilities.has(CAPABILITY_KINDS.DELIVERY, 'toilet-paper-stream'),
    ).toBe(true)
    expect(capabilities.has(CAPABILITY_KINDS.PAYLOAD, 'wrap')).toBe(true)
    expect(capabilities.has(CAPABILITY_KINDS.DELIVERY, 'hitscan')).toBe(true)
    expect(registry.list()).toContain('pistol')
    expect(registry.list()).toHaveLength(12)

    const definition = toiletPaperDefinition()
    registry.register(definition)
    expect(registry.require('toilet-paper-launcher')).toBe(definition)

    const runtime = registry.createInstance('toilet-paper-launcher', {
      rarityIdx: 2,
    })
    expect(runtime.rarity.id).toBe('rare')
    expect(runtime.damageMul).toBe(1.26)
    // Rare rarity scales the magazine: Math.round(5 * (1.26 * 0.5 + 0.5)).
    expect(runtime.mag).toBe(6)
    expect(runtime.ammo).toBe(20)
  })

  it('rejects a custom weapon referencing an unknown capability at registration', () => {
    const capabilities = createDefaultCapabilityRegistry()
    const registry = createWeaponRegistry({ capabilities })

    expect(() =>
      registry.register(
        defineWeapon({
          id: 'broken-launcher',
          stats: { damage: 1, cooldown: 1 },
          trigger: { type: 'tap' },
          delivery: { type: 'toilet-paper-stream' },
        }),
      ),
    ).toThrow(/Unknown delivery capability "toilet-paper-stream"/)
    expect(registry.has('broken-launcher')).toBe(false)
  })

  it('fires the toilet-paper launcher through CombatSystem and immobilizes then releases the target', () => {
    const ctx = setup()

    fire(ctx)
    expect(ctx.fired).toHaveLength(1)
    expect(ctx.fired[0]).toMatchObject({
      weaponId: 'toilet-paper-launcher',
      hit: true,
      spawned: false,
    })
    expect(ctx.statusApplied).toHaveLength(1)
    expect(ctx.target.statusEffects.has('bind')).toBe(true)
    const state = ctx.target.statusEffects.get('bind')
    expect(state.buildup).toBeCloseTo(0.5)
    expect(state.immobilized).toBe(false)
    // Linear buildup restriction: 1 - (1 - minMoveScale) * buildup / threshold.
    expect(ctx.target.movementScale).toBeCloseTo(0.625)
    expect(ctx.target.statusEffects.immobilized).toBe(false)

    // Cooldown elapses, the stream reaches the target again and wrapping completes.
    ctx.system.update(0.2)
    fire(ctx)
    expect(ctx.fired).toHaveLength(2)

    const wrapped = ctx.target.statusEffects.get('bind')
    expect(wrapped.buildup).toBe(1)
    expect(wrapped.immobilized).toBe(true)
    expect(ctx.target.movementScale).toBe(0)
    expect(ctx.target.statusEffects.immobilized).toBe(true)
    expect(ctx.statusRemoved).toHaveLength(0)

    // The status system keeps the target bound until the immobilize duration ends.
    ctx.statuses.update(0.5)
    expect(ctx.target.statusEffects.has('bind')).toBe(true)
    expect(ctx.target.movementScale).toBe(0)

    ctx.statuses.update(0.2)
    expect(ctx.target.statusEffects.has('bind')).toBe(false)
    expect(ctx.target.movementScale).toBe(1)
    expect(ctx.statuses.hosts.size).toBe(0)
    expect(ctx.statusRemoved).toEqual([
      { target: ctx.target, statusId: 'bind' },
    ])
  })

  it('composes the custom payload with a built-in delivery', () => {
    const definition = defineWeapon({
      id: 'paper-pistol',
      stats: {
        damage: 0,
        cooldown: 0.1,
        mag: 5,
        ammoMax: 20,
        reload: 1,
        spread: 0,
      },
      trigger: { type: 'tap' },
      delivery: { type: 'hitscan' },
      payload: [{ type: 'wrap', threshold: 1, buildup: 1, duration: 1 }],
    })
    const ctx = setup({ definition, enemyDistance: 5 })

    fire(ctx)

    expect(ctx.fired).toHaveLength(1)
    expect(ctx.fired[0].hit).toBe(true)
    expect(ctx.target.hp).toBe(100)
    expect(ctx.target.statusEffects.immobilized).toBe(true)
    expect(ctx.target.movementScale).toBe(0)
  })

  it('runs a custom trigger through the same combat pipeline', () => {
    const ctx = setup({ definition: toiletPaperDefinition('double-press') })
    expect(ctx.capabilities.has(CAPABILITY_KINDS.TRIGGER, 'double-press')).toBe(
      true,
    )

    fire(ctx)
    expect(ctx.fired).toHaveLength(0)
    expect(ctx.player.weaponry.current.mag).toBe(6)
    expect(ctx.target.statusEffects.size).toBe(0)

    fire(ctx)
    expect(ctx.fired).toHaveLength(1)
    expect(ctx.player.weaponry.current.mag).toBe(5)
    expect(ctx.target.statusEffects.has('bind')).toBe(true)
  })
})
