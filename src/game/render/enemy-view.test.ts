import { expect, it } from "vitest"
import { EnemyView, type EnemyViewSource } from "@/game/render/enemy-view"

it("stands a box in until the model is there, out of the ground", () => {
  const view = new EnemyView({
    heightAt: () => 0,
  })
  const zombie: EnemyViewSource = {
    id: 1000,
    kind: "zombie-standard",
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

it("digs out again, with a new hole, when its spawn time rises", () => {
  const view = new EnemyView({
    heightAt: () => 0,
  })
  const zombie: EnemyViewSource = {
    id: 1000,
    kind: "zombie-standard",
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

  // On its feet, its first hole closed: only the dirt of the effects remains.
  zombie.spawnT = 0
  view.update(3, [zombie])
  expect(box.position.length()).toBeCloseTo(0)
  expect(view.effects.group.children).toHaveLength(1)

  // Brought back within sight of the player: under the ground again, somewhere else, over a new hole.
  zombie.spawnT = 1.8
  zombie.position = { x: 5, y: 0, z: 5 }
  view.update(0.05, [zombie])
  expect(box.position.y).toBeLessThan(-2)
  expect(view.effects.group.children).toHaveLength(2)
  expect(view.effects.group.children[1]!.position.x).toBe(5)
  expect(view.effects.group.children[1]!.position.z).toBe(5)

  // Still emerging the frame after: no hole but for the one it digs out of.
  view.update(0.05, [zombie])
  expect(view.effects.group.children).toHaveLength(2)

  zombie.spawnT = 0
  view.update(3, [zombie])
  expect(box.position.length()).toBeCloseTo(0)
  expect(view.effects.group.children).toHaveLength(1)
  view.dispose()
})
