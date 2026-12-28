import { expect, test } from "vitest"
import { ZONES } from "@/game/data/kingdom-map"
import { CHEST_STYLES } from "@/game/data/loot-models"
import { chestStyleAt } from "@/game/world/royaume/chests"

test("gives each quarter its chest", () => {
  expect(chestStyleAt(0, 0)).toBe("kingdom")
  expect(chestStyleAt(0, -475)).toBe("royal")
  expect(chestStyleAt(-400, -90)).toBe("zombie")
  expect(chestStyleAt(-250, -60)).toBe("noble")
  expect(chestStyleAt(-400, 300)).toBe("military")
  expect(chestStyleAt(0, 400)).toBe("supply")
})

test("leaves the common chest to the town, the mills and outside the walls", () => {
  expect(chestStyleAt(0, 200)).toBe("ordinary")
  expect(chestStyleAt(400, 620)).toBe("ordinary")
  expect(chestStyleAt(1500, 0)).toBe("ordinary")
})

test("uses every chest of the owner in the quarters of the map", () => {
  const styles = new Set(ZONES.map(({ rect: [x0, z0, x1, z1] }) => chestStyleAt((x0! + x1!) / 2, (z0! + z1!) / 2)))

  for (const style of CHEST_STYLES) expect(styles.has(style), style).toBe(true)
})
