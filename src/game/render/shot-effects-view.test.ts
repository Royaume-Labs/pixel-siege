import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { SHOT_EFFECTS } from '@/game/data/shot-effects'
import { WEAPONS } from '@/game/data/weapons'
import { ShotEffectsView } from '@/game/render/shot-effects-view'
import { WeaponRecoil } from '@/game/render/weapon-recoil'

const AIM = { x: 0, y: 0, z: -1 }
const MUZZLE = new THREE.Vector3(0, 1.5, -1)
const held = {
  locate: (_: string, out: THREE.Vector3) => out.copy(MUZZLE),
}

const beam = (z: number) => ({
  from: MUZZLE,
  to: { x: 0, y: 1.5, z },
  color: 0xffffff,
  life: 0.06,
  thickness: 0.035,
})

const lights = (view: ShotEffectsView) => view.group.children.filter((child) => child instanceof THREE.PointLight && child.intensity > 0)

const drawn = (view: ShotEffectsView) => view.group.children.filter((child) => child instanceof THREE.Mesh && child.visible)

describe('shot effects', () => {
  it('gives every weapon a look, without any entry to write', () => {
    for (const { id } of WEAPONS) expect(SHOT_EFFECTS[id]).toBeDefined()

    expect(SHOT_EFFECTS.axe!.flash).toBeNull()
    expect(SHOT_EFFECTS.rifle!.tracer).not.toBeNull()
  })

  it('flashes briefly and sends a round from the muzzle to the wall', () => {
    const surfaceAt = vi.fn(() => 'stone' as const)
    const view = new ShotEffectsView({ surfaceAt })
    const count = view.group.children.length
    view.fire({
      effects: SHOT_EFFECTS.rifle!,
      beams: [beam(-30)],
      particles: [],
      aim: AIM,
    })
    view.update(1 / 60, held)
    expect(lights(view)).toHaveLength(1)
    expect(drawn(view).length).toBeGreaterThan(0)

    for (let i = 0; i < 120; i++) view.update(1 / 60, held)

    expect(lights(view)).toHaveLength(0)
    expect(drawn(view)).toHaveLength(0)
    expect(surfaceAt).toHaveBeenCalledOnce()
    // Everything comes from the pools.
    expect(view.group.children).toHaveLength(count)
    view.dispose()
  })

  it('kicks back, stacks within a limit and comes home', () => {
    const recoil = new WeaponRecoil()
    const look = SHOT_EFFECTS.rifle!.kick

    for (let shot = 0; shot < 20; shot++) {
      recoil.kick(look, false, 0)
      recoil.update(1 / 60)
    }

    expect(recoil.back).toBeGreaterThan(0)
    expect(recoil.back).toBeLessThanOrEqual(look.back * 1.8)

    for (let i = 0; i < 90; i++) recoil.update(1 / 60)

    expect(recoil.back).toBeCloseTo(0, 3)
    expect(recoil.bolt).toBe(0)
  })

  it('draws the Tesla shot as a ragged bolt, even with nobody in reach', () => {
    const surfaceAt = vi.fn(() => 'stone' as const)
    const view = new ShotEffectsView({ surfaceAt })
    const fire = (beams: ReturnType<typeof beam>[]) => {
      view.fire({
        effects: SHOT_EFFECTS.tesla!,
        beams,
        particles: [],
        aim: AIM,
      })
      view.update(1 / 60, held)
    }
    const flashOnly = 1 + SHOT_EFFECTS.tesla!.flash!.petals
    fire([])
    expect(drawn(view).length).toBeGreaterThan(flashOnly)
    expect(surfaceAt).not.toHaveBeenCalled()
    fire([beam(-8)])
    // One impact per struck body, not one per piece of the bolt.
    expect(surfaceAt).toHaveBeenCalledOnce()
    view.dispose()
  })
})
