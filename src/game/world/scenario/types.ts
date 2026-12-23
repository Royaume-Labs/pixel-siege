import type { Collider } from '../collision/collider.js'
import type { Terrain } from './terrain.ts'

/** Side of the map a building front faces. North is `-z`. */
export type Side = 'n' | 'e' | 's' | 'w'

export interface Point {
  x: number
  z: number
}

export type RoadShape = 'end' | 'straight' | 'corner' | 'tee' | 'cross'

export interface RoadPiece {
  /** Grid cell of the piece. */
  i: number
  j: number
  /** World centre of the cell. */
  x: number
  z: number
  /** Connected neighbours, a combination of the `ROAD_LINKS` bits. */
  links: number
  shape: RoadShape
}

/** A room divider of an enterable building, in fractions of its body. */
export interface Partition {
  axis: 'u' | 'v'
  /** Position of the wall along the other axis. */
  at: number
  /** Centre of each doorway along the wall, in order. */
  doors: readonly number[]
}

export interface Furniture {
  kind: string
  width: number
  depth: number
  height: number
  /** Centre, in fractions of the body: `u` along the front, `v` from it. */
  u: number
  v: number
}

export interface InteriorPlan {
  partitions: readonly Partition[]
  furniture: readonly Furniture[]
  loot: readonly { u: number; v: number }[]
}

export interface BuildingSpec {
  id: string
  /** Player-facing name (French). */
  name: string
  /** Real size in metres: along the front, away from it, and up. */
  width: number
  depth: number
  height: number
  /** `null` marks a decorative building that can never be entered. */
  interior: InteriorPlan | null
}

export interface ScenarioSpec {
  id: string
  name: string
  landmark: string
  buildings: readonly string[]
  props: readonly string[]
}

export interface Doorway {
  structureId: string
  side: Side
  /** Waypoints on both sides of the door, for enemy steering. */
  outside: Point
  inside: Point
}

export interface Station {
  /** Centre of the platform along the line, and the track centre. */
  x: number
  z: number
}

export interface RailLine {
  z: number
  height: number
  stations: readonly Station[]
}

export interface TrainCar {
  kind: 'locomotive' | 'wagon'
  structureId: string
  /** Position along the line, from the centre of the train. */
  offset: number
}

export interface Train {
  /** Ends of the shuttle: the train centre waits there. */
  from: number
  to: number
  /** Track centre, track bed height and platform direction. */
  z: number
  height: number
  side: 1 | -1
  /** True when the line dips under a lake. */
  lake: boolean
  cars: readonly TrainCar[]
}

/** A box that is drawn and never collided with. */
export interface Decor {
  kind: string
  /** Structure the box is part of: it goes down with it. */
  structureId?: string
  min: readonly [number, number, number]
  max: readonly [number, number, number]
}

/** One environment model standing on a site. */
export interface SiteItem {
  /** `<category>/<slug>` of the environment manifest. */
  model: string
  x: number
  y: number
  z: number
  yaw: number
  /** Its light bar flashes. */
  flash?: boolean
}

export interface Site {
  id: string
  x: number
  z: number
  items: readonly SiteItem[]
}

export interface District {
  scenario: ScenarioSpec
  /** World centre, where its landmark stands nearby. */
  x: number
  z: number
}

export interface WorldLayout {
  /** Kind of world; `sea` is the height of its surface, if it has one. */
  biome: { id: string; name: string }
  sea: number | null
  /** Named places; `scenario` is the one of the first. */
  districts: readonly District[]
  rail: RailLine
  /** Water surface, or null on maps without a lake. */
  water: {
    minx: number
    maxx: number
    minz: number
    maxz: number
    level: number
  } | null
  train: Train
  /** Dirt paths from the stations to the roads, as cell centres. */
  paths: readonly (readonly Point[])[]
  decor: readonly Decor[]
  /** Crime scenes, themed compounds and police patrols. */
  sites: readonly Site[]
  /** Foot of the missile launcher, null when no site was free. */
  launcher: { x: number; y: number; z: number } | null
  /** Half side of the square map, in metres. */
  halfExtent: number
  /** Seed of the scenery drawn past the playable map. */
  scenerySeed: string
  /** Lowest natural ground height. */
  groundBase: number
  scenario: ScenarioSpec
  terrain: Terrain
  roads: readonly RoadPiece[]
  doors: readonly Doorway[]
}

export interface ChestSpot extends Point {
  inside: boolean
}

export interface KeyLocation extends Point {
  id: string
}

export interface GeneratedStructure {
  id: string
  definitionId: string
  category: 'building' | 'prop'
  colliders: readonly Collider[]
  metadata: Readonly<Record<string, unknown>>
  dispose(): void
}
