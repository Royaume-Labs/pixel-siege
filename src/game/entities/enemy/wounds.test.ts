import { describe, expect, it } from 'vitest'
import { anatomyOf } from '../../data/wounds.ts'
import { createWounds, inflict, locateHit, type WoundHit } from './wounds.ts'

const body = {
  position: { x: 0, y: 0, z: 0 },
  yaw: 0,
  height: 1.8,
  maxHp: 100,
  radius: 0.45,
}
const humanoid = anatomyOf('shambler')!
const at = (x: number, y: number, crawling = false) =>
  locateHit(body, crawling, { x, y, z: -5 }, { x: 0, y: 0, z: 1 }, humanoid)
    .zone
const hit = (zone: WoundHit['zone']): WoundHit => ({
  zone,
  x: 0,
  y: 1,
  z: -0.3,
})

describe('locateHit', () => {
  it('tells the zones apart', () => {
    expect(at(0, 1.65)).toBe('head')
    expect(at(0, 1.1)).toBe('torso')
    expect(at(0.3, 1.1)).toBe('armRight')
    expect(at(-0.3, 1.1)).toBe('armLeft')
    expect(at(0.1, 0.4)).toBe('legs')
  })

  it('follows the yaw of the body', () => {
    const turned = { ...body, yaw: Math.PI }
    const origin = { x: 0.3, y: 1.1, z: 5 }
    const towards = { x: 0, y: 0, z: -1 }
    const { zone } = locateHit(turned, false, origin, towards, humanoid)
    expect(zone).toBe('armLeft')
  })

  it('has no legs left to hit on a crawling body', () => {
    expect(at(0, 0.2, true)).toBe('torso')
    expect(at(0, 0.3 * 1.8, true)).toBe('torso')
    expect(at(0, 0.6 * 1.8, true)).toBe('head')
  })
})

describe('locateHit on other bodies', () => {
  const hound = { ...body, height: 0.9, radius: 0.5 }
  // From the right side: `z` is how far along the body the shot passes.
  const side = (kind: string, y: number, z: number) =>
    locateHit(
      hound,
      false,
      { x: 5, y, z },
      { x: -1, y: 0, z: 0 },
      anatomyOf(kind)!,
    ).zone

  it('finds the head of a beast in front of it', () => {
    expect(side('hound', 0.55, -0.5)).toBe('head')
    expect(side('hound', 0.55, 0.3)).toBe('torso')
    expect(side('hound', 0.15, 0.3)).toBe('legs')
  })

  it('counts a part the body lacks as the torso', () => {
    expect(side('snake', 0.15, 0.3)).toBe('torso')
  })
})

describe('inflict', () => {
  it('takes the head off only with the killing shot', () => {
    const wounds = createWounds()
    inflict(wounds, body, hit('head'), 40, false, 1)
    expect(wounds.head).toBe(false)
    inflict(wounds, body, hit('head'), 60, true, 2)
    expect(wounds.head).toBe(true)
  })

  it('tears an arm off once it has taken enough', () => {
    const wounds = createWounds()
    inflict(wounds, body, hit('armLeft'), 20, false, 1)
    expect(wounds.armLeft).toBe(false)
    inflict(wounds, body, hit('armLeft'), 20, false, 2)
    expect(wounds.armLeft).toBe(true)
  })

  it('reports the loss of the legs once', () => {
    const wounds = createWounds()
    expect(inflict(wounds, body, hit('legs'), 50, false, 1)).toBe(true)
    expect(inflict(wounds, body, hit('legs'), 50, false, 2)).toBe(false)
  })

  it('opens a hole for a heavy blast, not for scattered shots', () => {
    const wounds = createWounds()
    for (let shot = 0; shot < 5; shot++) {
      inflict(wounds, body, hit('torso'), 10, false, shot)
    }
    expect(wounds.holes).toHaveLength(0)
    for (let pellet = 0; pellet < 4; pellet++) {
      inflict(wounds, body, hit('torso'), 10, false, 'blast')
    }
    expect(wounds.holes).toHaveLength(1)
  })
})
