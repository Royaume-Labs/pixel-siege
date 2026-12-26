import { expect, it } from 'vitest'
import { EnemyView, type EnemyViewSource } from './enemy-view.ts'

it('stands a box in until the model is there, out of the ground', () => {
  const view = new EnemyView({
    heightAt: () => 0,
  })
  const zombie: EnemyViewSource = {
    id: 1000,
    kind: 'zombie-standard',
    alive: true,
    maxHp: 100,
    hp: 10,
    position: { x: 1, y: 0, z: 2 },
    yaw: 0,
    radius: 0.5,
    height: 2,
    spawnT: 1.8,
    spawnDuration: 1.8,
    definition: { col: 1, eye: 2 },
  }
  view.update(0.05, [zombie])
  const box = view.group.children[2]!.children[0]!.children[0]!
  expect(box.position.y).toBeLessThan(-2)

  zombie.spawnT = 0
  view.update(0.05, [zombie])
  expect(box.position.length()).toBeCloseTo(0)

  view.update(0.05, [])
  expect(view.group.children).toHaveLength(2)
  view.dispose()
})
