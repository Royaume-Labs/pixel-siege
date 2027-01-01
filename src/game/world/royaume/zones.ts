/*
 * The named places of Operation Royaume, as the minimap and the quests know
 * them. A place is read from the grid of the map (its sector), then from a few
 * rectangles where a sector holds more than one. The kinds are those the
 * statistics keep: none is removed nor renamed, each has its place.
 */
import { GATE, type Rect } from "@/game/world/royaume/config"
import { kindAt } from "@/game/world/royaume/grid"
import { PLACED } from "@/game/world/royaume/models"
import type { Zone } from "@/shared/types/telemetry"

export type { Zone }

const zone = (kind: Zone["kind"], name: string): Zone => Object.freeze({ kind, name })

export const ZONES = Object.freeze({
  landing: zone("military", "Zone d'arrivée"),
  bridge: zone("military", "Pont et porte"),
  market: zone("market", "Marché royal"),
  city: zone("town", "Quartier des habitations"),
  factory: zone("industry", "Usine d'armement"),
  yard: zone("station", "Gare de l'usine"),
  garrison: zone("military", "Zone militaire"),
  climb: zone("town", "La Montée"),
  castle: zone("castle", "Château royal"),
  cemetery: zone("cathedral", "Cimetière royal"),
  gardens: zone("square", "Jardins du Royaume"),
  outside: zone("forest", "Hors du Royaume"),
})

/** The castle as it stands: its model brings its own ground, so its boxes say where it begins and ends. */
const castle: Rect = PLACED.find(({ model }) => model === "castle") ?? { x0: 0, x1: 0, z0: 0, z1: 0 }
/** The royal cemetery, north of the walk that rounds the castle. */
const CEMETERY: Rect = { x0: -42, x1: 98, z0: -472, z1: -400 }
/** The armament works east of the parade ground, and the siding that serves it. */
const FACTORY: Rect = { x0: -200, x1: -84, z0: -130, z1: -16 }
const YARD: Rect = { x0: -196, x1: -176, z0: -127, z1: -88 }

const inside = ({ x0, x1, z0, z1 }: Rect, x: number, z: number) => x >= x0 && x <= x1 && z >= z0 && z <= z1

/** Where the gate and its bridge begin: south of the market, through the fortified gate and over the moat. */
const GATEWAY = GATE.z - 8

export const zoneAt = (x: number, z: number): Zone => {
  switch (kindAt(x, z)) {
    case "g":
      return ZONES.landing
    case "b":
      return ZONES.bridge
    case "1":
      return z >= GATEWAY ? ZONES.bridge : ZONES.market
    case "2":
      return ZONES.city
    case "3":
      if (inside(YARD, x, z)) return ZONES.yard

      return inside(FACTORY, x, z) ? ZONES.factory : ZONES.garrison
    case "4":
      if (inside(CEMETERY, x, z)) return ZONES.cemetery

      return inside(castle, x, z) ? ZONES.castle : ZONES.gardens
    case "c":
    case "r":
    case "5":
      return ZONES.climb
    default:
      return ZONES.outside
  }
}
