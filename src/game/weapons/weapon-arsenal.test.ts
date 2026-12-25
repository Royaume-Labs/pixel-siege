import { describe, expect, it } from 'vitest'
import { ARSENAL } from '../data/arsenal.ts'
import { WEAPONS } from '../data/weapons.ts'
import {
  LEGACY_COMBAT_TUNING,
  LEGACY_WEAPON_PROFILES,
} from '../data/weapon-profiles.ts'
import { LEGACY_WEAPON_PRESENTATION } from '../data/weapon-presentation.ts'
import {
  buildLegacyWeaponDefinition,
  buildLegacyWeaponDefinitions,
  createDefaultCapabilityRegistry,
  createWeaponRegistry,
} from './weapon-arsenal.ts'
import { CAPABILITY_KINDS, CapabilityRegistry } from './capability-registry.ts'

const LEGACY_IDS = [
  'pistol',
  'smg',
  'shotgun',
  'rifle',
  'sniper',
  'railgun',
  'minigun',
  'rocket',
  'flamer',
  'tesla',
  'axe',
  'duals',
]
const ALL_IDS = [
  ...LEGACY_IDS,
  'grenade',
  'molotov',
  ...ARSENAL.map(({ id }) => id),
]

describe('weapon arsenal', () => {
  it('exposes the legacy weapons in order, then the thrown ones', () => {
    const definitions = buildLegacyWeaponDefinitions()

    expect(definitions.map((definition) => definition.id)).toEqual(ALL_IDS)
    expect(WEAPONS.map((row) => row.id)).toEqual(ALL_IDS)
  })

  it('preloads every built-in capability kind', () => {
    const capabilities = createDefaultCapabilityRegistry()

    expect(capabilities.list(CAPABILITY_KINDS.TRIGGER)).toEqual([
      'tap',
      'automatic',
      'burst',
      'charge',
      'knife',
    ])
    expect(capabilities.list(CAPABILITY_KINDS.DELIVERY)).toEqual([
      'hitscan',
      'melee',
      'projectile',
      'flame-cone',
      'chain-lightning',
    ])
    expect(capabilities.list(CAPABILITY_KINDS.MODIFIER)).toEqual([
      'pellet-falloff',
      'pierce',
      'explosive-round',
    ])
    expect(capabilities.list(CAPABILITY_KINDS.PAYLOAD)).toEqual([
      'damage',
      'explode',
      'bind',
      'knockback',
      'area',
      'push',
    ])
    expect(capabilities.list(CAPABILITY_KINDS.STATUS)).toEqual([
      'bind',
      'blind',
      'shrink',
      'slip',
      'dance',
      'float',
      'burn',
    ])
  })

  it('mirrors every numeric legacy stat in the SDK definitions', () => {
    for (const row of WEAPONS) {
      const definition = buildLegacyWeaponDefinition(row)
      const stats = definition.stats

      expect(definition.id).toBe(row.id)
      expect(definition.legacy).toBe(row)
      expect(stats.damage).toBe(row.dmg)
      expect(stats.cooldown).toBe(row.cd)
      expect(stats.auto).toBe(row.auto)
      expect(stats.mag).toBe(row.mag)
      expect(stats.ammoMax).toBe(row.ammoMax)
      expect(stats.reload).toBe(row.reload)
      expect(stats.spread).toBe(row.spread)
      expect(stats.pellets).toBe(row.pellets)
      expect(stats.recoil).toBe(row.recoil)
      expect(stats.tier).toBe(row.tier)
      expect(stats.moveMul).toBe(row.moveMul ?? 1)
      expect(stats.zoom).toBe(row.zoom ?? 1)
      expect(stats.pierce).toBe(row.pierce ?? 0)
      expect(stats.sfx).toBe(row.sfx)
      expect(stats.color).toBe(row.color)
      expect(stats.rocket).toBe(row.rocket)
      expect(stats.flamer).toBe(row.flamer)
      expect(stats.tesla).toBe(row.tesla)
      expect(stats.melee).toBe(row.melee)
    }
  })

  it('composes the legacy triggers, deliveries, modifiers and payloads', () => {
    for (const row of WEAPONS) {
      const definition = buildLegacyWeaponDefinition(row)
      const profile = LEGACY_WEAPON_PROFILES[row.id]

      expect(definition.trigger.type).toBe(
        row.id === 'axe'
          ? 'knife'
          : row.thrown
            ? 'charge'
            : row.auto
              ? 'automatic'
              : 'tap',
      )
      expect(definition.trigger.type).toBe(profile.trigger.type)
      expect(definition.delivery.type).toBe(profile.delivery.type)
      expect(definition.presentation.modelAssetId).toBe(
        LEGACY_WEAPON_PRESENTATION[row.id].modelAssetId,
      )
      expect(definition.presentation.sfx).toBe(row.sfx)
      expect(definition.presentation.rarityAssets).toEqual({})
    }
  })

  it('maps every legacy weapon to its expected capability family', () => {
    const byId = Object.fromEntries(
      buildLegacyWeaponDefinitions().map((definition) => [
        definition.id,
        definition,
      ]),
    )

    for (const id of [
      'pistol',
      'smg',
      'shotgun',
      'rifle',
      'sniper',
      'railgun',
      'minigun',
      'duals',
    ]) {
      expect(byId[id].delivery.type).toBe('hitscan')
    }
    expect(byId.rocket.delivery.type).toBe('projectile')
    expect(byId.flamer.delivery.type).toBe('flame-cone')
    expect(byId.tesla.delivery.type).toBe('chain-lightning')
    expect(byId.axe.delivery.type).toBe('melee')
    expect(byId.axe.trigger.type).toBe('knife')

    for (const id of ['smg', 'rifle', 'minigun', 'flamer', 'tesla', 'duals']) {
      expect(byId[id].trigger.type).toBe('automatic')
    }
    for (const id of ['pistol', 'shotgun', 'sniper', 'railgun', 'rocket']) {
      expect(byId[id].trigger.type).toBe('tap')
    }
  })

  it('carries the legacy per-weapon tuning', () => {
    const byId = Object.fromEntries(
      buildLegacyWeaponDefinitions().map((definition) => [
        definition.id,
        definition,
      ]),
    )

    expect(byId.shotgun.modifiers).toEqual([
      {
        type: 'pellet-falloff',
        maxDistance: LEGACY_COMBAT_TUNING.shotgunFalloffDistance,
        minFactor: LEGACY_COMBAT_TUNING.shotgunFalloffFloor,
      },
    ])

    expect(byId.rocket.delivery).toMatchObject({
      type: 'projectile',
      speed: 34,
      gravity: LEGACY_COMBAT_TUNING.projectileGravity,
      life: LEGACY_COMBAT_TUNING.projectileLife,
      minY: LEGACY_COMBAT_TUNING.projectileMinY,
      damageMultiplier: 150 / 70,
    })
    expect(byId.rocket.payload).toEqual([
      { type: 'damage' },
      {
        type: 'explode',
        radius: 5.5,
        damagePlayer: 0,
        damageWorld: LEGACY_COMBAT_TUNING.rocketExplosionWorldDamage,
      },
    ])

    expect(byId.flamer.delivery).toMatchObject({
      type: 'flame-cone',
      rays: LEGACY_COMBAT_TUNING.flamerRays,
      spreadFactor: LEGACY_COMBAT_TUNING.flamerSpreadFactor,
    })
    expect(byId.tesla.delivery).toMatchObject({
      type: 'chain-lightning',
      chainRange: LEGACY_COMBAT_TUNING.teslaChainRange,
      chainFalloff: LEGACY_COMBAT_TUNING.teslaChainFalloff,
    })

    expect(byId.axe.payload).toEqual([
      { type: 'damage' },
      {
        type: 'knockback',
        strength: 9,
        duration: LEGACY_COMBAT_TUNING.meleeKnockDuration,
      },
    ])

    for (const id of [
      'pistol',
      'smg',
      'rifle',
      'sniper',
      'railgun',
      'minigun',
      'duals',
    ]) {
      expect(byId[id].modifiers).toEqual([])
      expect(byId[id].payload).toEqual([{ type: 'damage' }])
    }
  })

  it('fails explicitly when a legacy row has no SDK profile', () => {
    expect(() =>
      buildLegacyWeaponDefinition({ ...WEAPONS[0], id: 'unknown' }),
    ).toThrow(RangeError)
  })

  it('creates a registry with the 12 legacy weapons and usable runtimes', () => {
    const registry = createWeaponRegistry()

    expect(registry.list()).toEqual(ALL_IDS)
    for (const id of LEGACY_IDS) {
      const runtime = registry.createInstance(id)
      expect(runtime.id).toBe(id)
      expect(runtime.rarity.id).toBe('common')
    }
    expect(registry.createInstance('axe').mag).toBe(Infinity)
    registry.dispose()
  })

  it('reuses a caller-provided capability registry and keeps its custom capabilities', () => {
    const capabilities = new CapabilityRegistry()
    const seeded = createDefaultCapabilityRegistry()
    for (const kind of Object.values(CAPABILITY_KINDS)) {
      for (const id of seeded.list(kind)) {
        capabilities.register(kind, id, seeded.require(kind, id))
      }
    }
    capabilities.register(CAPABILITY_KINDS.DELIVERY, 'stream', {
      execute: () => ({ hit: true }),
    })

    const registry = createWeaponRegistry({ capabilities })

    expect(registry.capabilities).toBe(capabilities)
    expect(capabilities.has(CAPABILITY_KINDS.DELIVERY, 'stream')).toBe(true)
    expect(registry.list()).toHaveLength(57)
  })
})
