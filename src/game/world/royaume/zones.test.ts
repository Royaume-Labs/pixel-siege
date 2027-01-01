import { expect, test } from "vitest"
import { PLAY } from "@/game/world/royaume/config"
import { chestStyleAt } from "@/game/world/royaume/chests"
import { zoneAt } from "@/game/world/royaume/zones"
import { ZONE_KINDS } from "@/shared/types/telemetry"

test("names the places of Operation Royaume as the minimap shows them", () => {
  expect(zoneAt(-32, 440)).toMatchObject({ kind: "military", name: "Zone d'arrivée" })
  expect(zoneAt(-32, 340)).toMatchObject({ kind: "military", name: "Pont et porte" })
  expect(zoneAt(-32, 200)).toMatchObject({ kind: "market", name: "Marché royal" })
  expect(zoneAt(200, 20)).toMatchObject({ kind: "town", name: "Quartier des habitations" })
  expect(zoneAt(-150, -60)).toMatchObject({ kind: "industry", name: "Usine d'armement" })
  expect(zoneAt(-186, -100)).toMatchObject({ kind: "station", name: "Gare de l'usine" })
  expect(zoneAt(-300, 0)).toMatchObject({ kind: "military", name: "Zone militaire" })
  expect(zoneAt(-18, 0)).toMatchObject({ kind: "town", name: "La Montée" })
  expect(zoneAt(28, -300)).toMatchObject({ kind: "castle", name: "Château royal" })
  expect(zoneAt(28, -430)).toMatchObject({ kind: "cathedral", name: "Cimetière royal" })
  expect(zoneAt(-100, -250)).toMatchObject({ kind: "square", name: "Jardins du Royaume" })
  expect(zoneAt(600, 600)).toMatchObject({ kind: "forest", name: "Hors du Royaume" })
  expect(zoneAt(-200, 350)).toMatchObject({ kind: "forest", name: "Hors du Royaume" })
})

test("gives every kind the statistics keep a place of the map, none removed nor renamed", () => {
  const kinds = new Set<string>()

  for (let x = -PLAY; x < PLAY; x += 10) for (let z = -PLAY; z < PLAY; z += 10) kinds.add(zoneAt(x, z).kind)

  expect([...kinds].sort()).toEqual([...ZONE_KINDS].sort())
})

test("gives each place its chest, and never a crate of the shop", () => {
  expect(chestStyleAt(-32, 440)).toBe("supply")
  expect(chestStyleAt(-32, 340)).toBe("military")
  expect(chestStyleAt(-32, 200)).toBe("supply")
  expect(chestStyleAt(200, 20)).toBe("ordinary")
  expect(chestStyleAt(-150, -60)).toBe("zombie")
  expect(chestStyleAt(-186, -100)).toBe("supply")
  expect(chestStyleAt(-300, 0)).toBe("military")
  expect(chestStyleAt(-18, 0)).toBe("ordinary")
  expect(chestStyleAt(28, -300)).toBe("military")
  expect(chestStyleAt(28, -430)).toBe("zombie")
  expect(chestStyleAt(-100, -250)).toBe("ordinary")
})
