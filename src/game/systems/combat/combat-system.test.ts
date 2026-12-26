import { describe, expect, it } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { LEGACY_COMBAT_TUNING } from '../../data/weapon-profiles.ts'
import type { WeaponRuntime } from '../../weapons/weapon-runtime.ts'
import { Player } from '../../entities/player/player.ts'
import { PLAYER_LOOK } from '../../entities/player/player-state.ts'
import { INPUT_ACTIONS } from '../input/input-bindings.ts'
import { createStubInput } from '../player/player-test-world.ts'
import { CombatSystem } from './combat-system.ts'
import { createEnemy, setup, pressFire, holdFire, releaseFire } from './combat-test-helper.ts'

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
  })

  it('initialises the movement speed multiplier from the equipped weapon', () => {
    const heavy = setup({
      weapons: ['heavy-machine-gun'],
    })
    expect(heavy.player.movement.speedMultiplier).toBe(0.65)

    const pistol = setup({
      weapons: ['pistol'],
    })
    expect(pistol.player.movement.speedMultiplier).toBe(1)
  })

  describe('triggers', () => {
    it('fires a tap weapon once per press and ignores the held trigger', () => {
      const ctx = setup({
        weapons: ['pistol'],
      })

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
      const ctx = setup({
        weapons: ['smg'],
      })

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
      const ctx = setup({
        weapons: ['pistol'],
      })
      ctx.player.weaponry.swapT = 0.2
      pressFire(ctx)
      expect(ctx.fired).toHaveLength(0)

      ctx.player.weaponry.swapT = 0
      ctx.player.weaponry.reloadT = 0.2
      pressFire(ctx)
      expect(ctx.fired).toHaveLength(0)
    })

    it('does nothing when the player is dead', () => {
      const ctx = setup({
        weapons: ['pistol'],
      })
      ctx.player.alive = false

      pressFire(ctx)

      expect(ctx.fired).toHaveLength(0)
      expect(ctx.player.weaponry.current!.mag).toBe(12)
    })

    it('does nothing without an equipped weapon', () => {
      const ctx = setup({
        weapons: [],
      })

      expect(() => pressFire(ctx)).not.toThrow()
      expect(ctx.fired).toHaveLength(0)
    })

    it('reduces the cooldown with the rapid fire mod', () => {
      const ctx = setup({
        weapons: ['smg'],
        mods: ['rapidfire'],
      })

      pressFire(ctx)

      expect(ctx.player.weaponry.fireCd).toBeCloseTo(0.068 / 1.18)
    })
  })

  describe('ammunition and reload', () => {
    it('starts a reload when firing with an empty magazine and ammo in reserve', () => {
      const ctx = setup({
        weapons: ['pistol'],
      })
      const pistol = ctx.player.weaponry.current!
      pistol.mag = 0

      pressFire(ctx)

      expect(ctx.reloadStarted).toHaveLength(1)
      expect(ctx.reloadStarted[0]).toMatchObject({ player: ctx.player, weaponId: 'pistol', duration: 0.95 })
      expect(ctx.player.weaponry.reloadT).toBe(0.95)
      expect(ctx.fired).toHaveLength(0)
    })

    it('completes the reload when the timer elapses', () => {
      const ctx = setup({
        weapons: ['pistol'],
      })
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
      const ctx = setup({
        weapons: ['pistol'],
        mods: ['fastreload'],
      })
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
      const ctx = setup({
        weapons: ['pistol'],
      })

      ctx.input.pressed.add(INPUT_ACTIONS.RELOAD)
      ctx.system.update(0.016)
      ctx.input.endFrame()

      expect(ctx.reloadStarted).toHaveLength(0)
      expect(ctx.emptied).toHaveLength(0)
      expect(ctx.player.weaponry.reloadT).toBe(0)
    })

    it('reports an empty reload when no reserve ammunition remains', () => {
      const ctx = setup({
        weapons: ['pistol'],
      })
      const pistol = ctx.player.weaponry.current!
      pistol.mag = 4
      pistol.ammo = 0

      ctx.input.pressed.add(INPUT_ACTIONS.RELOAD)
      ctx.system.update(0.016)
      ctx.input.endFrame()

      expect(ctx.reloadStarted).toHaveLength(0)
      expect(ctx.emptied).toEqual([{ player: ctx.player, weaponId: 'pistol', outOfAmmo: true }])
    })

    it('clicks empty and switches to a weapon that still has ammunition', () => {
      const ctx = setup({
        weapons: ['pistol', 'smg'],
      })
      const [, pistol] = ctx.player.weaponry.weapons as WeaponRuntime[]
      pistol.mag = 0
      pistol.ammo = 0

      pressFire(ctx)

      expect(ctx.emptied).toEqual([{ player: ctx.player, weaponId: 'pistol', outOfAmmo: true }])
      expect(ctx.player.weaponry.fireCd).toBe(LEGACY_COMBAT_TUNING.emptyClickCooldown)
      expect(ctx.player.weaponry.curW).toBe(0)
      expect(ctx.player.weaponry.current!.id).toBe('smg')
      expect(ctx.switched).toHaveLength(1)
      expect(ctx.switched[0]).toMatchObject({ weaponId: 'smg', index: 0, silent: false })
      expect(ctx.fired).toHaveLength(0)
    })

    it('stays on the empty weapon when no other weapon has ammunition', () => {
      const ctx = setup({
        weapons: ['pistol', ['smg', { ammoFactor: 0 }]],
      })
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
      const ctx = setup({
        weapons: ['pistol', 'smg'],
      })

      ctx.setSlot(1)
      ctx.system.update(0.016)

      expect(ctx.player.weaponry.curW).toBe(0)
      expect(ctx.player.weaponry.current!.id).toBe('smg')
      expect(ctx.switched).toEqual([{ player: ctx.player, weaponId: 'smg', index: 0, silent: false }])
      expect(ctx.player.weaponry.swapT).toBeCloseTo(0.22)

      // Selecting the current slot again does not emit.
      ctx.setSlot(1)
      ctx.system.update(0.016)
      expect(ctx.switched).toHaveLength(1)
    })

    it('cycles weapons with the mouse wheel', () => {
      const ctx = setup({
        weapons: ['pistol', 'smg'],
      })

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
      const ctx = setup({
        weapons: ['pistol', 'high-rate-machine-gun'],
      })
      expect(ctx.player.movement.speedMultiplier).toBe(1)

      ctx.setSlot(1)
      ctx.system.update(0.016)

      expect(ctx.player.movement.speedMultiplier).toBe(0.85)
    })
  })

  describe('recoil', () => {
    it('accumulates the visual recoil and pushes the pitch up the legacy way', () => {
      const ctx = setup({
        weapons: ['pistol'],
      })

      pressFire(ctx)

      expect(ctx.player.recoil).toBeCloseTo(0.05 * LEGACY_COMBAT_TUNING.recoilVisualFactor)
      const factor = LEGACY_COMBAT_TUNING.recoilPitchMin + 0.5 * LEGACY_COMBAT_TUNING.recoilPitchRange
      expect(ctx.player.pitch).toBeCloseTo(0.05 * LEGACY_COMBAT_TUNING.recoilPitchFactor * factor)
    })

    it('answers each kick with one the other way', () => {
      const ctx = setup({
        weapons: ['pistol'],
      })

      pressFire(ctx)
      expect(ctx.player.recoilUp).toBe(1)
      ctx.player.weaponry.fireCd = 0
      pressFire(ctx)

      expect(ctx.player.recoilUp).toBe(-1)
      expect(ctx.player.pitch).toBeCloseTo(0)
    })

    it('caps the visual recoil and clamps the pitch', () => {
      const ctx = setup({
        weapons: ['sniper'],
      })
      const player = ctx.player
      player.pitch = PLAYER_LOOK.pitchLimit - 0.001
      player.recoil = LEGACY_COMBAT_TUNING.recoilCap

      pressFire(ctx)

      expect(player.recoil).toBe(LEGACY_COMBAT_TUNING.recoilCap)
      expect(player.pitch).toBeCloseTo(PLAYER_LOOK.pitchLimit)
    })
  })

  describe('lifecycle', () => {
    it('exposes reusable enemy views with legacy defaults', () => {
      const enemy = createEnemy({
        position: { x: 1, y: 2, z: 3 },
        radius: 0.6,
        height: 2,
      })
      const ctx = setup({
        enemies: [enemy, null],
      })

      const views = ctx.system.collectEnemyViews()

      expect(views).toHaveLength(1)
      expect(views[0]).toMatchObject({ actor: enemy, x: 1, y: 2, z: 3, radius: 0.6, height: 2, dead: false })
      expect(ctx.system.collectEnemyViews()).toBe(views)

      enemy.alive = false
      expect(ctx.system.collectEnemyViews()[0].dead).toBe(true)
    })

    it('accepts plain targets exposing position only', () => {
      const ctx = setup({
        enemies: [
          {
            position: { x: 4, y: 5, z: 6 },
          },
        ],
      })

      const views = ctx.system.collectEnemyViews()

      expect(views[0]).toMatchObject({ x: 4, y: 5, z: 6, radius: 0.4, height: 1.8 })
    })

    it('resets its per-shot state', () => {
      const ctx = setup({
        weapons: ['pistol'],
      })
      pressFire(ctx)
      expect(ctx.system.fx.beams.length).toBeGreaterThan(0)

      ctx.system.reset()

      expect(ctx.system.fx.beams).toHaveLength(0)
      expect(ctx.system.fx.particles).toHaveLength(0)
      expect(ctx.system.enemyViews).toHaveLength(0)
      expect(ctx.system.dynamicModifiers).toHaveLength(0)
    })

    it('stops updating and releases its references once disposed', () => {
      const ctx = setup({
        weapons: ['pistol'],
      })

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
