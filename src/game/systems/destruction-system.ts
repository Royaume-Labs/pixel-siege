/*
 * What shots and explosions break: fragile props wear down then disappear
 * from the world, and glass shatters. Facts only; the render layer shows them.
 */
import { FRAGILE_PROPS, TOPPLING_PROPS } from '../data/fragile-props.js'
import { rayAABB } from '../world/collision/collision-queries.js'
import { ColliderGrid } from '../world/collision/collider-grid.ts'
import type { Collider } from '../world/collision/collider.js'
import type { Box, Pane } from '../world/glass-panes.ts'

export const DESTRUCTION_EVENTS = Object.freeze({
  /** `{ structureId, definitionId }`: hit and still standing. */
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
})

/** Seconds between two shots of a held trigger, as long as the muzzle flash. */
const SHOT_INTERVAL = 0.12
/** No blast levels these: the line and the launcher stay usable. */
const INDESTRUCTIBLE = [
  'missile-launcher',
  'train-car',
  'platform',
  'gallery',
  'glass-tube',
]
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

const hitPoints: Readonly<Record<string, number>> = FRAGILE_PROPS

const boundsOf = ([minx, miny, minz, maxx, maxy, maxz]: Box) =>
  ({ minx, miny, minz, maxx, maxy, maxz }) as Collider

interface Glazing {
  pane: Pane
  bounds: Collider
}

/** Distance from a point to a box. */
const gap = (c: Collider, x: number, y: number, z: number) =>
  Math.hypot(
    Math.max(c.minx - x, 0, x - c.maxx),
    Math.max(c.miny - y, 0, y - c.maxy),
    Math.max(c.minz - z, 0, z - c.maxz),
  )

export class DestructionSystem {
  private readonly world: DestructibleWorld
  private readonly events: { emit(name: string, payload: unknown): void }
  /** A map holds some 150 000 panes: bucketed like the colliders. */
  private readonly grid: ColliderGrid
  private readonly byBounds = new Map<Collider, Glazing>()
  private readonly byStructure = new Map<string, Glazing[]>()
  private readonly broken = new Set<Pane>()
  private readonly damage = new Map<string, number>()
  private cooldown = 0

  constructor({
    world,
    events,
    panes = [],
  }: {
    world: DestructibleWorld
    events: { emit(name: string, payload: unknown): void }
    panes?: readonly Pane[]
  }) {
    this.world = world
    this.events = events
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

  /** @param pose Camera pose of this frame: shots follow the screen centre. */
  update(dt: number, firing: boolean, pose: AimPose): void {
    this.cooldown -= dt
    if (!firing || this.cooldown > 0) return
    this.cooldown = SHOT_INTERVAL
    this.shoot(pose.position, directionOf(pose))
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
    const reached = this.world.props.filter(
      (prop) =>
        prop.definitionId in hitPoints &&
        prop.colliders.some((c) => gap(c, x, y, z) <= radius),
    )
    for (const prop of reached) this.destroy(prop, 'blast', null)
    if (levelRadius > 0) {
      const levelled = [...this.world.props, ...this.world.buildings].filter(
        (structure) =>
          !INDESTRUCTIBLE.includes(structure.definitionId) &&
          structure.colliders.some((c) => gap(c, x, y, z) <= levelRadius),
      )
      for (const structure of levelled) {
        this.destroy(structure, 'collapse', null)
      }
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
    for (const bounds of this.grid.near(x, z, radius)) {
      const { pane } = this.byBounds.get(bounds)!
      if (gap(bounds, x, y, z) <= radius) this.shatter(pane, null)
    }
  }

  private shoot(from: Vector, direction: Vector): void {
    const { x, y, z } = direction
    const hit = this.world.rayWorld(from.x, from.y, from.z, x, y, z, RANGE)
    const id = hit?.col?.structureId ?? null

    let glass: Pane | null = null
    let near = RANGE
    for (const bounds of this.grid.along(from.x, from.z, x, z, RANGE)) {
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
        TOPPLING_PROPS.includes(
          this.world.getStructure(structureId)?.definitionId ?? '',
        )
      if (!post) this.shatter(glass, direction)
      else this.shatterAll(structureId, direction)
      return
    }

    const prop = id === null ? null : this.world.getStructure(id)
    if (!prop || !(prop.definitionId in hitPoints)) return
    const taken = (this.damage.get(prop.id) ?? 0) + 1
    this.damage.set(prop.id, taken)
    if (taken >= hitPoints[prop.definitionId]) {
      this.destroy(prop, 'shot', direction)
    } else {
      this.events.emit(DESTRUCTION_EVENTS.PROP_DAMAGED, {
        structureId: prop.id,
        definitionId: prop.definitionId,
      })
    }
  }

  private destroy(
    { id, definitionId, colliders }: Structure,
    cause: 'shot' | 'blast' | 'collapse',
    direction: Vector | null,
  ): void {
    // Whatever still holds them, a light source above all, sees them gone.
    for (const collider of colliders) collider.alive = false
    this.world.removeStructure(this.world.getStructure(id)!)
    this.damage.delete(id)
    this.events.emit(DESTRUCTION_EVENTS.PROP_DESTROYED, {
      structureId: id,
      definitionId,
      cause,
      direction,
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
function directionOf({ mode, position, lookAt, rotation }: AimPose): Vector {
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
