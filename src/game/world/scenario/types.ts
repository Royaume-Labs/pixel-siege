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
  /** Centre of the doorway along the wall. */
  door: number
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

export interface WorldLayout {
  /** Half side of the square map, in metres. */
  halfExtent: number
  /** Lowest natural ground height. */
  groundBase: number
  scenario: ScenarioSpec
  terrain: Terrain
  roads: readonly RoadPiece[]
  doors: readonly Doorway[]
}

export interface GeneratedStructure {
  id: string
  definitionId: string
  category: 'building' | 'prop'
  colliders: Collider[]
  metadata: Readonly<Record<string, unknown>>
  dispose(): void
}
