import { expect, it } from "vitest"
import { Fixtures } from "@/game/world/royaume/fixtures"
import { turned } from "@/game/world/royaume/model-data"

const settle = (f: Fixtures) => {
  for (let i = 0; i < 400; i++) f.update(1 / 60)
}

it("breaks one pane at a time, and never the same twice", () => {
  const f = new Fixtures()
  const heard: string[] = []
  f.onEvent = (what) => heard.push(what)
  const pane = f.panes.find((p) => !p.broken)!
  const [nx, nz] = turned(0, 1, pane.turn)
  const [x, y, z] = [pane.x + nx, pane.y + pane.h / 2, pane.z + nz]
  expect(f.shoot(x, y, z, -nx, 0, -nz, 0.5), "out of reach").toBeNull()
  expect(f.shoot(x, y, z, -nx, 0, -nz, 1.5)).toBe(pane)
  expect(pane.broken).toBe(true)
  expect(f.shoot(x, y, z, -nx, 0, -nz, 1.5)).toBeNull()
  expect(heard).toEqual(["glass"])
})

it("opens a door before the body that pushes it, and shuts it with the key", () => {
  const f = new Fixtures()
  const door = f.doors.find((d) => !d.goal)!
  const [a, b] = turned(door.w / 2, 0.5, door.turn)
  const [x, z] = [door.x + a, door.z + b]
  expect(door.box.alive).toBe(true)
  f.push(x, z)
  settle(f)
  expect([door.open, door.box.alive]).toEqual([1, false])
  expect(f.use(x, z, door.y)).toBe(true)
  settle(f)
  expect([door.open, door.box.alive]).toEqual([0, true])
})

it("works every gate from its lever, and shuts the kingdom behind the squad", () => {
  const f = new Fixtures()
  const gate = f.gates.find((g) => g.lever)!
  const before = gate.goal
  f.use(gate.lever!.x, gate.lever!.z, gate.lever!.y)
  settle(f)
  expect(gate.up).toBe(1 - before)
  expect(f.entrance.box.alive).toBe(false)
  f.setEntrance(false)
  settle(f)
  expect([f.entrance.up, f.entrance.box.alive]).toEqual([0, true])
})
