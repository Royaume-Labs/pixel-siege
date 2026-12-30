import { expect, test } from "vitest"
import { ZONES } from "@/game/data/kingdom-map"
import { CHEST_STYLES } from "@/game/data/loot-models"
import { PLAY } from "@/game/world/royaume/ground"
import { chestStyleAt } from "@/game/world/royaume/chests"

test("gives each quarter its chest", () => {
  expect(chestStyleAt(0, -475)).toBe("military")
  expect(chestStyleAt(-430, -435)).toBe("military")
  expect(chestStyleAt(-405, -90)).toBe("zombie")
  expect(chestStyleAt(-250, -60)).toBe("supply")
  expect(chestStyleAt(200, 25)).toBe("supply")
  expect(chestStyleAt(-400, 300)).toBe("military")
  expect(chestStyleAt(0, 400)).toBe("supply")
})

test("leaves the common chest to the lion's square, the town, the mills and outside the walls", () => {
  // The arrival stands in the lion's square: the chests that hand the weapons of the start are the common ones.
  expect(chestStyleAt(0, 0)).toBe("ordinary")
  expect(chestStyleAt(0, 200)).toBe("ordinary")
  expect(chestStyleAt(400, 620)).toBe("ordinary")
  expect(chestStyleAt(1500, 0)).toBe("ordinary")
})

test("uses on the map the four chests that stay there, each in a quarter", () => {
  const styles = new Set(ZONES.map(({ rect: [x0, z0, x1, z1] }) => chestStyleAt((x0! + x1!) / 2, (z0! + z1!) / 2)))

  expect([...styles].sort()).toEqual(["military", "ordinary", "supply", "zombie"])
  expect(CHEST_STYLES).toHaveLength(7)
})

test("never gives a crate of the shop, in no quarter of the kingdom nor over the field", () => {
  const crates = ["kingdom", "noble", "royal"]
  // Every quarter, at its centre and its corners.
  for (const {
    name,
    rect: [x0, z0, x1, z1],
  } of ZONES) {
    for (const x of [x0!, (x0! + x1!) / 2, x1!]) {
      for (const z of [z0!, (z0! + z1!) / 2, z1!]) expect(crates, `${name} at ${x},${z}`).not.toContain(chestStyleAt(x, z))
    }
  }

  // And the whole field, where the chests are placed.
  for (let x = -PLAY; x <= PLAY; x += 20) {
    for (let z = -PLAY; z <= PLAY; z += 20) expect(crates).not.toContain(chestStyleAt(x, z))
  }
})
