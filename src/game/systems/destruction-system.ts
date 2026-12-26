/*
 * What shots and explosions break: fragile props wear down then disappear
 * from the world, and glass shatters. Facts only; the render layer shows them.
 */
import { SAVED_BLASTS, type SavedBlast } from '../../shared/types/saved-game.ts'
import type { CraterSurface } from '../data/craters.ts'
import {
  FractureSystem,
  type Damage,
  type FractureWorld,
} from './fracture-system.ts'
import { DestructibleRegistry } from './destructible-registry.ts'
import { rayAABB } from '../world/collision/collision-queries.ts'
import { ColliderGrid } from '../world/collision/collider-grid.ts'
import type { Collider } from '../world/collision/collider.ts'
import type { Box, Pane } from '../world/glass-panes.ts'

export const DESTRUCTION_EVENTS = Object.freeze({
  /** `{ structureId, definitionId, state }`: hit and still standing. */
  PROP_DAMAGED: 'prop-damaged',
  /**
   * `{ structureId, definitionId, cause, direction }`, cause `shot`, `blast`
   * or `collapse` (a building or solid prop levelled by a huge blast).
   */
  PROP_DESTROYED: 'prop-destroyed',
  /** `{ structureId, box, direction }`; `direction` is null for a blast. */
  GLASS_BROKEN: 'glass-broken',
  /** `{ x, z, radius }`: a blast levelled the scenery there. */
  AREA_LEVELLED: 'area-levelled',
  /** `{ x, z, radius, surface, dug }`: a blast marked the ground there. */
  GROUND_CRATERED: 'ground-cratered',
  /** `{ x, z, radius }`: something exploded there. */
  BLAST: 'blast',
  /** `{ hole, points }`: a blast cut into the boxes of the kingdom. */
  KINGDOM_CARVED: 'kingdom-carved',
})

/** Smaller blasts, or blasts higher above the ground, leave it whole. */
const CRATER = { minBlast: 3, maxRadius: 12, depthShare: 0.15, maxDepth: 0.7 }

/** No blast levels these: the line and the launcher stay usable. */
const INDESTRUCTIBLE = [
  'missile-launcher',
  'train-car',
  'platform',
  'gallery',
  'glass-tube',
]
/** Explosions at least this wide punch holes in buildings. */
const HOLE = { minBlast: 3, share: 0.45, max: 3 }
/** Blasts levelling this far also shear what stands further out. */
const SHEAR = { minLevel: 15, low: 1.5, high: 7 }

const RANGE = 120
/** Glass sits on its wall, or a little inside the collider of its own model. */
const SURFACE_MARGIN = 0.15
const RECESS = 1.5

interface Vector {
  x: number
  y: number
  z: number
}

export interface AimPose {
  mode: string
  position: Vector
  /** Target of a `lookAt` pose. */
  lookAt: Vector
  /** Camera angles of a `rotation` pose. */
  rotation: { x: number; y: number }
}

interface Structure {
  id: string
  definitionId: string
  colliders: readonly Collider[]
}

export interface DestructibleWorld {
  props: readonly Structure[]
  buildings: readonly Structure[]
  getStructure(id: string): Structure | null
  removeStructure(structure: Structure): boolean
  collidersOfKind(kind: string): readonly object[]
  removeCollider(collider: Collider): boolean
  heightAt(x: number, z: number): number
  crater(x: number, z: number, radius: number, depth: number): boolean
  surfaceAt(x: number, z: number): CraterSurface | null
  rayWorld(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxT: number,
  ): { t: number; col: { structureId: string | null } | null } | null
}

/** Structures a blast takes down per frame; the rest wait for the next ones. */
export const DESTRUCTION_BUDGET = 40

const boundsOf = ([minx, miny, minz, maxx, maxy, maxz]: Box) =>
  ({ minx, miny, minz, maxx, maxy, maxz }) as Collider

interface Glazing {
  pane: Pane
  bounds: Collider
}

/** Middle of the first box of a structure. */
const centreOf = ([c]: readonly Collider[]) =>
  c && {
    x: (c.minx + c.maxx) / 2,
    y: (c.miny + c.maxy) / 2,
    z: (c.minz + c.maxz) / 2,
  }

/** Distance from a point to a box. */
const gap = (c: Collider, x: number, y: number, z: number) =>
  Math.hypot(
    Math.max(c.minx - x, 0, x - c.maxx),
    Math.max(c.miny - y, 0, y - c.maxy),
    Math.max(c.minz - z, 0, z - c.maxz),
  )

/** What the rest of the game asks of the destruction of any map. */
export type Destruction = Pick<
  DestructionSystem,
  'blast' | 'fire' | 'update' | 'history'
>

export class DestructionSystem {
  private readonly world: DestructibleWorld
  private readonly events: { emit(name: string, payload: unknown): void }
  /** A map holds some 150 000 panes: bucketed like the colliders. */
  private readonly grid: ColliderGrid
  private readonly byBounds = new Map<Collider, Glazing>()
  private readonly byStructure = new Map<string, Glazing[]>()
  private readonly broken = new Set<Pane>()
  /** Explosions strong enough to mark the town, oldest first. */
  readonly history: SavedBlast[] = []
  private readonly damage = new Map<string, number>()
  private readonly definitions: DestructibleRegistry
  private readonly pending: [Structure, 'blast' | 'collapse'][] = []
  private budget = DESTRUCTION_BUDGET
  private readonly fracture: FractureSystem

  constructor({
    world,
    events,
    panes = [],
    definitions = new DestructibleRegistry(),
  }: {
    world: DestructibleWorld
    events: { emit(name: string, payload: unknown): void }
    panes?: readonly Pane[]
    definitions?: DestructibleRegistry
  }) {
    this.definitions = definitions
    this.world = world
    this.events = events
    this.fracture = new FractureSystem(
      world as unknown as FractureWorld,
      events,
    )
    for (const pane of panes) {
      const glazing = { pane, bounds: boundsOf(pane.box) }
      this.byBounds.set(glazing.bounds, glazing)
      const { structureId } = pane
      if (structureId === null) continue
      const list = this.byStructure.get(structureId)
      if (list) list.push(glazing)
      else this.byStructure.set(structureId, [glazing])
    }
    this.grid = new ColliderGrid([...this.byBounds.keys()], () => false)
  }

  /**
   * One shot or swing that left the weapon in hand.
   *
   * @param pose Camera pose of this frame: shots follow the screen centre.
   * @param range Reach from the camera, short for a melee weapon.
   */
  fire(pose: AimPose, range = RANGE): void {
    this.shoot(pose.position, directionOf(pose), range)
  }

  /** First pane of a structure (the bulb of a street lamp), if it has glass. */
  glassOf(structureId: string): Pane | undefined {
    return this.byStructure.get(structureId)?.[0].pane
  }

  /** True until the pane has been shattered. */
  isWhole(pane: Pane): boolean {
    return !this.broken.has(pane)
  }

  /**
   * An explosion: everything fragile it reaches goes to pieces. Within
   * `levelRadius`, whatever else stands there is levelled too.
   */
  blast(
    x: number,
    y: number,
    z: number,
    radius: number,
    levelRadius = 0,
  ): void {
    if (levelRadius > 0 || radius >= HOLE.minBlast) {
      this.history.push([x, y, z, radius, levelRadius])
      if (this.history.length > SAVED_BLASTS) this.history.shift()
    }
    const reached = this.world.props.filter(
      (prop) =>
        this.definitions.get(prop.definitionId) !== undefined &&
        prop.colliders.some((c) => gap(c, x, y, z) <= radius),
    )
    for (const prop of reached) this.queue(prop, 'blast')
    this.events.emit(DESTRUCTION_EVENTS.BLAST, { x, z, radius })
    if (levelRadius > 0) {
      const levelled = this.world.props.filter(
        (structure) =>
          !INDESTRUCTIBLE.includes(structure.definitionId) &&
          structure.colliders.some((c) => gap(c, x, y, z) <= levelRadius),
      )
      for (const structure of levelled) this.queue(structure, 'collapse')
      // Site items are not structures: their colliders go one by one.
      const sites = this.world.collidersOfKind('site') as readonly Collider[]
      const items = sites.filter((c) => gap(c, x, y, z) <= levelRadius)
      for (const item of items) this.world.removeCollider(item)
      this.events.emit(DESTRUCTION_EVENTS.AREA_LEVELLED, {
        x,
        z,
        radius: levelRadius,
      })
    }
    this.breakBuildings(x, y, z, radius, levelRadius)
    this.dig(x, y, z, radius)
    for (const bounds of this.grid.near(x, z, radius)) {
      const { pane } = this.byBounds.get(bounds)!
      if (gap(bounds, x, y, z) <= radius) this.shatter(pane, null)
    }
  }

  /**
   * Buildings come apart rather than vanish: gutted near the blast, holed by
   * a small one, and sheared off around a huge one.
   */
  private breakBuildings(
    x: number,
    y: number,
    z: number,
    radius: number,
    levelRadius: number,
  ): void {
    const hole =
      radius < HOLE.minBlast ? 0 : Math.min(HOLE.max, radius * HOLE.share)
    const carve = Math.max(levelRadius, hole)
    if (carve <= 0) return
    const shears = levelRadius >= SHEAR.minLevel
    const reach = shears ? radius : carve
    // Those already broken first: what falls now is not broken twice.
    this.fracture.again(x, y, z, { carve })
    for (const building of [...this.world.buildings]) {
      if (INDESTRUCTIBLE.includes(building.definitionId)) continue
      const away = Math.min(...building.colliders.map((c) => gap(c, x, y, z)))
      if (away > reach) continue
      const damage: Damage = { carve }
      if (shears && away > carve) {
        const share = (away - carve) / Math.max(1, reach - carve)
        damage.above = SHEAR.low + (SHEAR.high - SHEAR.low) * share
      }
      const centre = centreOf(building.colliders)
      if (!this.fracture.hit(building, x, y, z, damage)) continue
      // Lights and panes of the building go with its shell.
      this.events.emit(DESTRUCTION_EVENTS.PROP_DESTROYED, {
        structureId: building.id,
        definitionId: building.definitionId,
        cause: 'fracture',
        direction: null,
        position: centre,
      })
      this.shatterAll(building.id, null)
    }
  }

  private dig(x: number, y: number, z: number, blast: number): void {
    if (blast < CRATER.minBlast) return
    if (y - this.world.heightAt(x, z) > blast / 2) return
    const radius = Math.min(CRATER.maxRadius, blast * 0.8)
    const depth = Math.min(CRATER.maxDepth, blast * CRATER.depthShare)
    const surface = this.world.surfaceAt(x, z)
    if (!surface) return
    // Roads stay level: they are only broken and littered.
    const dug = this.world.crater(x, z, radius, depth)
    const mark = { x, z, radius, surface, dug }
    this.events.emit(DESTRUCTION_EVENTS.GROUND_CRATERED, mark)
  }

  /** Start of a frame: take down what earlier blasts left waiting. */
  update(): void {
    this.budget = DESTRUCTION_BUDGET
    const waiting = this.pending.splice(0)
    for (const [structure, cause] of waiting) this.queue(structure, cause)
  }

  private queue(structure: Structure, cause: 'blast' | 'collapse'): void {
    // Already gone, or listed twice by one blast.
    if (!this.world.getStructure(structure.id)) return
    if (this.budget === 0) {
      this.pending.push([structure, cause])
      return
    }
    this.budget -= 1
    this.destroy(structure, cause, null)
  }

  private shoot(from: Vector, direction: Vector, range: number): void {
    const { x, y, z } = direction
    const hit = this.world.rayWorld(from.x, from.y, from.z, x, y, z, range)
    const id = hit?.col?.structureId ?? null

    let glass: Pane | null = null
    let near = range
    for (const bounds of this.grid.along(from.x, from.z, x, z, range)) {
      const { pane } = this.byBounds.get(bounds)!
      if (!this.isWhole(pane)) continue
      const t = rayAABB(from.x, from.y, from.z, x, y, z, bounds)
      if (t < 0 || t >= near) continue
      const recess =
        id !== null && pane.structureId === id ? RECESS : SURFACE_MARGIN
      if (hit && t > hit.t + recess) continue
      near = t
      glass = pane
    }
    if (glass) {
      const { structureId } = glass
      // A lamp head is two nested boxes of glass: they give way together.
      const post =
        structureId !== null &&
        this.definitions.get(
          this.world.getStructure(structureId)?.definitionId ?? '',
        )?.topples
      if (!post) this.shatter(glass, direction)
      else this.shatterAll(structureId, direction)
      return
    }

    const prop = id === null ? null : this.world.getStructure(id)
    const definition = prop && this.definitions.get(prop.definitionId)
    if (!prop || !definition) return
    const { durability, resistance = 0, states = [] } = definition
    const taken = (this.damage.get(prop.id) ?? 0) + 1 - resistance
    this.damage.set(prop.id, taken)
    if (taken >= durability) {
      this.destroy(prop, 'shot', direction)
    } else {
      this.events.emit(DESTRUCTION_EVENTS.PROP_DAMAGED, {
        structureId: prop.id,
        definitionId: prop.definitionId,
        position: centreOf(prop.colliders),
        state: states.filter((share) => taken >= share * durability).length,
      })
    }
  }

  private destroy(
    { id, definitionId, colliders }: Structure,
    cause: 'shot' | 'blast' | 'collapse',
    direction: Vector | null,
  ): void {
    const position = centreOf(colliders)
    // Whatever still holds them, a light source above all, sees them gone.
    for (const collider of colliders) collider.alive = false
    this.world.removeStructure(this.world.getStructure(id)!)
    this.damage.delete(id)
    this.events.emit(DESTRUCTION_EVENTS.PROP_DESTROYED, {
      structureId: id,
      definitionId,
      cause,
      direction,
      position,
    })
    this.shatterAll(id, direction)
  }

  private shatterAll(structureId: string, direction: Vector | null): void {
    for (const { pane } of this.byStructure.get(structureId) ?? []) {
      this.shatter(pane, direction)
    }
  }

  private shatter(pane: Pane, direction: Vector | null): void {
    if (!this.isWhole(pane)) return
    this.broken.add(pane)
    this.events.emit(DESTRUCTION_EVENTS.GLASS_BROKEN, {
      structureId: pane.structureId,
      box: pane.box,
      direction,
    })
  }
}

/** Unit vector the camera looks along. */
export function directionOf({
  mode,
  position,
  lookAt,
  rotation,
}: AimPose): Vector {
  if (mode === 'lookAt') {
    const x = lookAt.x - position.x
    const y = lookAt.y - position.y
    const z = lookAt.z - position.z
    const length = Math.hypot(x, y, z)
    return { x: x / length, y: y / length, z: z / length }
  }
  const level = Math.cos(rotation.x)
  return {
    x: -Math.sin(rotation.y) * level,
    y: Math.sin(rotation.x),
    z: -Math.cos(rotation.y) * level,
  }
}
