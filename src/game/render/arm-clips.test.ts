import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { KINGDOM_ARMS } from '../data/kingdom-arms.ts'
import { WEAPONS } from '../data/weapons.ts'
import { ArmAnimator, reloadSteps } from './arm-clips.ts'

function clipsOf(file: string): Set<string> {
  const data = readFileSync(`public/assets/models/arms/${file}.glb`)
  const { animations = [] } = JSON.parse(
    data.toString('utf8', 20, 20 + data.readUInt32LE(12)),
  ) as { animations?: { name: string }[] }
  return new Set(animations.map(({ name }) => name))
}

const actionsOf = (id: string): string[] => {
  const { melee, shells, model } = KINGDOM_ARMS[id]!
  const own = melee
    ? ['attack', 'attack_heavy', 'guard']
    : [
        'aim',
        'fire',
        'aim_fire',
        ...(shells
          ? ['reload_start', 'reload_shell', 'reload_end']
          : ['reload']),
      ]
  return ['hold', 'equip', 'sprint', ...own].map(
    (action) => `${model}__${action}`,
  )
}

describe('the arms of the kingdom', () => {
  it('has 32 weapons, each known to the weapon table', () => {
    const ids = Object.keys(KINGDOM_ARMS)
    expect(ids).toHaveLength(32)
    const known = new Set(WEAPONS.map(({ id }) => id))
    expect(ids.filter((id) => !known.has(id))).toEqual([])
  })

  it('has every clip the game asks for, in both views', () => {
    const wanted = Object.keys(KINGDOM_ARMS).flatMap(actionsOf)
    for (const file of ['fps-arms', 'soldier-clips']) {
      const clips = clipsOf(file)
      expect(wanted.filter((name) => !clips.has(name))).toEqual([])
    }
  })

  it('feeds a pump gun one shell at a time within the reload', () => {
    const steps = reloadSteps(3, 4)
    expect(steps.map(({ action }) => action)).toEqual([
      'reload_start',
      'reload_shell',
      'reload_end',
    ])
    expect(steps.reduce((sum, { seconds }) => sum + seconds, 0)).toBeCloseTo(3)
    expect(steps[1]!.seconds / steps[1]!.cycle!).toBeCloseTo(4)
  })

  it('goes back to its stance once an action is done', () => {
    const arms = new ArmAnimator()
    arms.stance = 'aim'
    arms.shoot()
    expect(arms.update(0.05).action).toBe('aim_fire')
    expect(arms.update(0.1).action).toBe('aim')
  })
})
