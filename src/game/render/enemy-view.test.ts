import { describe, expect, it } from 'vitest'
import { SPAWN_DURATIONS, type SpawnStyle } from '../data/spawn-styles.ts'
import { EnemyView, type EnemyViewSource } from './enemy-view.ts'

function enemy(kind: string, duration: number): EnemyViewSource {
  return {
    id: 1000,
    kind,
    alive: true,
    maxHp: 100,
    hp: 10,
    position: { x: 1, y: 0, z: 2 },
    yaw: 0,
    radius: 0.5,
    height: 2,
    spawnT: duration,
    spawnDuration: duration,
    attackCd: 1,
    fireCd: 1,
    definition: { col: 1, eye: 2 },
  }
}

const KINDS: Record<SpawnStyle, string> = {
  ground: 'shambler',
  portal: 'necromancer',
  rift: 'sniper',
  web: 'giant-spider',
  'sky-drop': 'hulk',
  beam: 'saw-bot',
  swoop: 'drone',
  smoke: 'shadow',
  burrow: 'snake',
  splash: 'diver',
  leap: 'hound',
  lightning: 'gravedigger',
}

describe('EnemyView', () => {
  it.each(Object.entries(KINDS))(
    'plays the %s entrance and lands on the ground',
    (style, kind) => {
      const view = new EnemyView({ heightAt: () => 0 })
      const source = enemy(kind, SPAWN_DURATIONS[style as SpawnStyle])
      while (source.spawnT > 0) {
        view.update(0.05, [source])
        source.spawnT -= 0.05
      }
      view.update(0.05, [source])
      const body = view.group.children[2].children[0]
      expect(body.visible).toBe(true)
      expect(body.position.length()).toBeCloseTo(0)
      expect(body.scale.toArray()).toEqual([1, 1, 1])
      view.update(0.05, [])
      expect(view.group.children).toHaveLength(2)
      view.dispose()
    },
  )
})
