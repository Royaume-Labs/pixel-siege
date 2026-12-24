import * as THREE from 'three'
import { MATERIALS } from '../data/materials.ts'
import { LIGHT_SOURCES } from '../data/light-sources.ts'
import type { Collider } from '../world/collision/collider.ts'
import { CELL_SIZE, ROAD_LINKS, STEPS } from '../world/scenario/roads.ts'
import {
  VERTEX_COUNT,
  VERTEX_SPACING,
  noise,
  type Terrain,
} from '../world/scenario/terrain.ts'
import { PANE_GROUPS, isSwitchedOn } from '../world/scenario/occupancy.ts'
import type { RoadPiece, Side, WorldLayout } from '../world/scenario/types.ts'
import { APRON, GROUND_BASE, HALF_EXTENT } from '../world/scenario/bounds.ts'
import { outlineRadius } from '../world/scenario/boundary.ts'
import {
  placement,
  planModels,
  type Model,
  type Placed,
} from './environment-models.ts'
import { compactGeometry } from './compact-geometry.ts'
import type { Emitter } from './lights-view.ts'
import { SiteView } from './site-view.ts'
import {
  BOXES,
  GROUNDS,
  LAKE_TEXTURE,
  PATH_TEXTURE,
  SEA_TEXTURE,
  worldTextured,
} from './surfaces.ts'

/** What the browser can load; without it the map is drawn in flat colours. */
export interface ViewAssets {
  model(id: string): Promise<Model>
  texture(name: string): THREE.Texture
}

/** Change of an instance, from the ground point it stands on. */
/** Metres the pool of a swinging stage spot travels each way. */
const SPOT_REACH = 2

export type Reshape = (foot: THREE.Vector3) => THREE.Matrix4

const ROAD_WIDTH = 5
/** Side of a render chunk: meshes outside the camera view are skipped. */
const CHUNK = 128
const DOME_HEIGHT = HALF_EXTENT * 0.74
/** Segments per icosahedron edge, minus one: triangles about 30 m wide. */
const DOME_DETAIL = 29
/** Ground chunks farther than this are lost in the fog: not drawn. */
const DRAW_DISTANCE = 700
/** Buildings and trees, then furniture and street clutter, end sooner. */
const MODEL_DISTANCE = 450
const DETAIL_DISTANCE = 120
const DETAIL = /furniture\/|street-furniture|environment-props/
/** Marks the models of the interiors, grouped apart from those outside. */
const INDOORS = 'indoors:'
/** Above this height the whole map is looked at, as in the overview. */
const OVERVIEW_HEIGHT = 200
/** Vertex spacing of the scenery past the playable map. */
const APRON_STEP = 32
const BURNT = new THREE.Color(0x1b1512)
/** A tint over the model texture: darkened, still readable. */
const BURNT_MODEL = 0x6b5d52
/** How far out of its pane the light of a room shines. */
const PANE_REACH = 0.8
/** One light stands for all the lit panes closer than this. */
const ROOM_SPACING = 10
const DOOR_COLOR = 0x6b4226
/** How far a breached door swings, in radians. */
const DOOR_SWING = (Math.PI * 5) / 9

/** Phase of the group named by a `window-lit-<n>` decor. */
const panePhase = (kind: string) =>
  (Number(kind.split('-')[2]) + 0.5) / PANE_GROUPS

/**
 * Geodesic force field: a subdivided icosahedron (near equal triangles), its
 * upper half, widened from a circle to the collision outline of the map.
 */
function domeGeometry(): THREE.BufferGeometry {
  const sphere = new THREE.IcosahedronGeometry(1, DOME_DETAIL)
  // Put a vertex on top, so the facets meet at the zenith.
  sphere.rotateZ(Math.atan(2 / (1 + Math.sqrt(5))))
  const source = sphere.getAttribute('position')
  const positions: number[] = []
  for (let face = 0; face < source.count; face += 3) {
    const corners = [face, face + 1, face + 2]
    const height = corners.reduce((sum, i) => sum + source.getY(i), 0)
    if (height <= 0) continue
    for (const i of corners) {
      const x = source.getX(i)
      const z = source.getZ(i)
      const reach = outlineRadius(Math.atan2(z, x))
      positions.push(
        x * reach,
        Math.max(0, source.getY(i)) * DOME_HEIGHT,
        z * reach,
      )
    }
  }
  sphere.dispose()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  return geometry
}
/** Lift of the road surface above the ground, against z-fighting. */
const ROAD_LIFT = 0.04
const ROAD_SEGMENT = VERTEX_SPACING / 2

interface ViewTheme {
  ground: readonly string[]
  road: string
  walls: readonly string[]
  trim: number
  accent: number
}

export interface ViewWorld {
  getStructure(id: string): {
    colliders: readonly Collider[]
    metadata: Readonly<Record<string, unknown>>
  } | null
  layout: WorldLayout
  structures: readonly {
    id: string
    definitionId: string
    colliders: readonly Collider[]
    metadata: Readonly<Record<string, unknown>>
  }[]
  theme: ViewTheme
  colliders: readonly Collider[]
}

/**
 * Mountains past the playable map, or sea bed where the map ends in water. It
 * overlaps the edge from below, so no gap shows between the two grids.
 */
function apronGeometry(layout: WorldLayout): THREE.BufferGeometry {
  const outer = HALF_EXTENT + APRON
  const inner = HALF_EXTENT - APRON_STEP
  const cells = (outer * 2) / APRON_STEP
  const coordinate = (index: number) => index * APRON_STEP - outer
  const clamp = (value: number) =>
    Math.min(HALF_EXTENT, Math.max(-HALF_EXTENT, value))
  const positions: number[] = []
  const indices: number[] = []
  for (let iz = 0; iz <= cells; iz++) {
    for (let ix = 0; ix <= cells; ix++) {
      const x = coordinate(ix)
      const z = coordinate(iz)
      const out = Math.max(Math.abs(x), Math.abs(z)) - HALF_EXTENT
      const wet =
        layout.sea !== null &&
        layout.terrain.heightAt(clamp(x), clamp(z)) < layout.sea
      const peak = 30 + 130 * noise(layout.scenerySeed, x, z, 180)
      const y =
        out <= 0 || wet ? 0 : GROUND_BASE + Math.min(1, out / APRON) * peak
      positions.push(x, y, z)
      if (ix === cells || iz === cells) continue
      const covered = [x, x + APRON_STEP, z, z + APRON_STEP].every(
        (value) => Math.abs(value) <= inner,
      )
      if (covered) continue
      const a = iz * (cells + 1) + ix
      const c = a + cells + 1
      indices.push(a, c, a + 1, a + 1, c, c + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

/** One terrain mesh per chunk, sharing its border vertices with the next. */
function terrainGeometry(
  terrain: Terrain,
  palette: readonly string[],
  fromX: number,
  fromZ: number,
) {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const shades = palette.map((hex) => new THREE.Color(hex))
  // Share of the second ground texture at each vertex.
  const blends: number[] = []
  const cells = CHUNK / VERTEX_SPACING
  const stride = cells + 1
  for (let dz = 0; dz <= cells; dz++) {
    for (let dx = 0; dx <= cells; dx++) {
      const ix = fromX + dx
      const iz = fromZ + dz
      positions.push(
        ix * VERTEX_SPACING - HALF_EXTENT,
        terrain.vertex(ix, iz),
        iz * VERTEX_SPACING - HALF_EXTENT,
      )
      const x = ix * VERTEX_SPACING
      const z = iz * VERTEX_SPACING
      blends.push(
        THREE.MathUtils.smoothstep(noise('ground', x, z, 40), 0.4, 0.6),
      )
      const shade = shades[(ix * 7 + iz * 13 + ix * iz) % shades.length]
      colors.push(shade.r, shade.g, shade.b)
      if (dx === cells || dz === cells) continue
      // Same diagonal as `Terrain.heightAt`.
      const a = dz * stride + dx
      const b = a + 1
      const c = a + stride
      indices.push(a, c, b, b, c, c + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setAttribute(
    'blend',
    new THREE.BufferAttribute(
      Uint8Array.from(blends, (blend) => Math.round(blend * 255)),
      1,
      true,
    ),
  )
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

/**
 * Road surface: the centre square of each piece plus one arm per connected
 * neighbour, draped on the ground. That is what joins straight runs, corners,
 * junctions and dead ends.
 */
function roadGeometry(terrain: Terrain, roads: readonly RoadPiece[]) {
  const positions: number[] = []
  const vertex = (x: number, z: number) =>
    positions.push(x, terrain.heightAt(x, z) + ROAD_LIFT, z)
  const rectangle = (x0: number, x1: number, z0: number, z1: number) => {
    for (let x = x0; x < x1; x += ROAD_SEGMENT) {
      for (let z = z0; z < z1; z += ROAD_SEGMENT) {
        const xb = Math.min(x1, x + ROAD_SEGMENT)
        const zb = Math.min(z1, z + ROAD_SEGMENT)
        vertex(x, z)
        vertex(x, zb)
        vertex(xb, z)
        vertex(xb, z)
        vertex(x, zb)
        vertex(xb, zb)
      }
    }
  }
  const half = ROAD_WIDTH / 2
  for (const road of roads) {
    rectangle(road.x - half, road.x + half, road.z - half, road.z + half)
    for (const side of Object.keys(STEPS) as Side[]) {
      if (!(road.links & ROAD_LINKS[side])) continue
      const [dx, dz] = STEPS[side]
      const reach = (CELL_SIZE / 2 + half) / 2
      const span = (CELL_SIZE / 2 - half) / 2
      const x = road.x + dx * reach
      const z = road.z + dz * reach
      rectangle(
        x - (dx ? span : half),
        x + (dx ? span : half),
        z - (dz ? span : half),
        z + (dz ? span : half),
      )
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.computeVertexNormals()
  return geometry
}

const DIRT_WIDTH = 2
const DECOR_COLORS: Record<string, number> = {
  sleeper: 0x4a3426,
  rail: 0x9aa0a6,
  earth: 0x6b5a3c,
  lamp: 0xfff2b0,
  leaves: 0x2f7d3a,
  window: 0x1c2b3a,
  sidewalk: 0x9a9a96,
}

/** Dirt strips between consecutive cell centres of each path. */
function pathGeometry(
  terrain: Terrain,
  paths: WorldLayout['paths'],
): THREE.BufferGeometry {
  const positions: number[] = []
  const vertex = (x: number, z: number) =>
    positions.push(x, terrain.heightAt(x, z) + ROAD_LIFT / 2, z)
  const half = DIRT_WIDTH / 2
  for (const path of paths) {
    for (let index = 1; index < path.length; index++) {
      const from = path[index - 1]
      const to = path[index]
      const steps = Math.ceil(CELL_SIZE / ROAD_SEGMENT)
      // Across the walking direction.
      const ax = from.x === to.x ? half : 0
      const az = from.x === to.x ? 0 : half
      for (let step = 0; step < steps; step++) {
        const at = (t: number) => ({
          x: from.x + (to.x - from.x) * t,
          z: from.z + (to.z - from.z) * t,
        })
        const a = at(step / steps)
        const b = at((step + 1) / steps)
        const corners = [
          [a.x - ax, a.z - az],
          [b.x - ax, b.z - az],
          [a.x + ax, a.z + az],
          [a.x + ax, a.z + az],
          [b.x - ax, b.z - az],
          [b.x + ax, b.z + az],
        ]
        for (const [x, z] of corners) vertex(x, z)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.computeVertexNormals()
  return geometry
}

interface BoxEntry {
  /** Structure the instance stands for, to reshape it once broken. */
  id?: string | null
  x: number
  z: number
  matrix: THREE.Matrix4
  color: THREE.Color
}

/** Instance of the unit box filling `min` to `max`. */
function boxEntry(
  min: readonly number[],
  max: readonly number[],
  color: THREE.Color,
  id?: string | null,
): BoxEntry {
  const matrix = new THREE.Matrix4()
    .makeScale(max[0] - min[0], max[1] - min[1], max[2] - min[2])
    .setPosition(
      (min[0] + max[0]) / 2,
      (min[1] + max[1]) / 2,
      (min[2] + max[2]) / 2,
    )
  return { x: min[0], z: min[2], matrix, color, id }
}

/**
 * A scenario world: relief, road pieces, environment models, and boxes for what
 * has no model (walls of enterable buildings, rail, train) or has not loaded.
 */
export class WorldView {
  readonly group = new THREE.Group()
  /** Sources of light of the map; the models add theirs once loaded. */
  readonly emitters: Emitter[] = []
  /** One material per group of panes that switch together. */
  private readonly panes = new Map<number, THREE.MeshLambertMaterial>()
  private readonly disposables: { dispose(): void }[] = []
  private chunks: {
    mesh: THREE.Object3D
    x: number
    z: number
    range: number
  }[] = []
  private readonly moving: {
    collider: Collider
    mesh: THREE.Mesh
    start: number
    lift: number
  }[] = []

  /** Instances of each structure, with the matrix they were built with. */
  private readonly parts = new Map<
    string,
    { mesh: THREE.InstancedMesh; index: number; matrix: THREE.Matrix4 }[]
  >()
  private readonly reshaped = new Map<string, Reshape>()
  private readonly darkened = new Set<string>()

  private readonly doors = new Map<Collider, THREE.Group>()
  private disposed = false
  private readonly grounds: {
    mesh: THREE.Mesh
    x: number
    z: number
    build: () => THREE.BufferGeometry
  }[] = []
  private readonly waterDrift = new THREE.Vector2()
  private sites: SiteView | null = null
  private readonly field: { material: THREE.Material; opacity: number }[] = []

  constructor(world: ViewWorld, assets?: ViewAssets) {
    const { layout, theme } = world
    // What a model stands for is boxed apart, until the model has loaded.
    const dressed = new Map<string, Placed[]>()
    const covered = new Set<Collider>()
    if (assets) {
      for (const item of planModels(world.structures, layout.biome.id)) {
        const key = item.indoors ? `${INDOORS}${item.model}` : item.model
        const group = dressed.get(key)
        if (group) group.push(item)
        else dressed.set(key, [item])
        for (const c of item.colliders) covered.add(c)
      }
    }
    // Train cars move: they get their own meshes instead of an instance.
    const train = layout.train.cars.flatMap(
      (car) => world.getStructure(car.structureId)!.colliders,
    )
    const moving = new Set(train)
    const glass = world.colliders.filter((c) => c.kind === 'glass')
    const doors = world.colliders.filter((c) => c.kind === 'door')
    const colliders = world.colliders.filter(
      (c) =>
        !moving.has(c) &&
        // `site` colliders are drawn by their models alone.
        !['glass', 'border', 'launcher', 'site', 'door'].includes(c.kind),
    )
    if (assets) {
      this.sites = new SiteView(layout.sites, (id) => assets.model(id))
      this.group.add(this.sites.group)
    }
    const surfaces = GROUNDS[layout.biome.id] ?? GROUNDS.city
    const textured = <T extends THREE.Material>(
      mesh: { material: T },
      name: string,
      second?: string,
      drift?: THREE.Vector2,
    ) => {
      if (!assets) return
      worldTextured(
        mesh.material,
        assets.texture(name),
        second ? assets.texture(second) : undefined,
        drift,
      )
    }
    const [soil, patch] = surfaces.ground
    const step = CHUNK / VERTEX_SPACING
    // Every chunk has the same triangles: one index serves them all.
    let triangles: THREE.BufferAttribute | null = null
    for (let iz = 0; iz < VERTEX_COUNT - 1; iz += step) {
      for (let ix = 0; ix < VERTEX_COUNT - 1; ix += step) {
        const ground = this.add(
          terrainGeometry(layout.terrain, theme.ground, ix, iz),
          { vertexColors: !assets },
        )
        ground.geometry.setIndex((triangles ??= ground.geometry.index!))
        // The textures give the ground its colours.
        if (assets) ground.geometry.deleteAttribute('color')
        this.grounds.push({
          mesh: ground,
          x: ix * VERTEX_SPACING - HALF_EXTENT,
          z: iz * VERTEX_SPACING - HALF_EXTENT,
          build: () => {
            const geometry = compactGeometry(
              terrainGeometry(layout.terrain, theme.ground, ix, iz),
            )
            geometry.setIndex(ground.geometry.index)
            if (assets) geometry.deleteAttribute('color')
            return geometry
          },
        })
        textured(ground, soil, patch)
        this.chunked(
          ground,
          ix * VERTEX_SPACING - HALF_EXTENT,
          iz * VERTEX_SPACING - HALF_EXTENT,
        )
      }
    }
    textured(
      this.add(apronGeometry(layout), {
        color: assets ? 0xffffff : theme.ground[0],
      }),
      soil,
    )
    textured(
      this.add(roadGeometry(layout.terrain, layout.roads), {
        color: assets ? 0xffffff : theme.road,
      }),
      surfaces.road,
    )
    textured(
      this.add(pathGeometry(layout.terrain, layout.paths), {
        color: assets ? 0xffffff : 0x8a6a45,
        side: THREE.DoubleSide,
      }),
      PATH_TEXTURE,
    )

    const colorOf: Record<string, THREE.ColorRepresentation> = {
      wall: theme.walls[0],
      roof: theme.walls[3],
      furniture: theme.walls[2],
      board: theme.trim,
      prop: theme.trim,
      border: theme.walls[1],
      platform: theme.walls[2],
      tunnel: theme.walls[3],
      locomotive: theme.accent,
      train: theme.walls[1],
      'train-floor': theme.walls[3],
      'train-door': theme.accent,
      'train-roof': theme.walls[3],
      'train-crate': theme.trim,
    }
    const box = this.track(new THREE.BoxGeometry(1, 1, 1))
    const material = this.track(new THREE.MeshLambertMaterial())
    // One material per texture; boxes without one share the flat material.
    const skins = new Map<string, THREE.Material>()
    const skin = (kind: string) => {
      // Rooms with a light on: dark glass by day, warm at night.
      if (kind.startsWith('window-lit')) {
        const phase = panePhase(kind)
        let pane = this.panes.get(phase)
        if (!pane) {
          pane = this.track(
            new THREE.MeshLambertMaterial({
              color: 0x1c2b3a,
              emissive: 0xc9925a,
              emissiveIntensity: 0,
            }),
          )
          this.panes.set(phase, pane)
        }
        return pane
      }
      const name = assets && BOXES[kind]
      if (!name) return material
      let found = skins.get(name)
      if (!found) {
        found = this.track(
          worldTextured(new THREE.MeshLambertMaterial(), assets.texture(name)),
        )
        skins.set(name, found)
      }
      return found
    }
    const groups = new Map<THREE.Material, BoxEntry[]>()
    const place = (
      min: readonly number[],
      max: readonly number[],
      kind: string,
      hex: THREE.ColorRepresentation,
      id?: string | null,
    ) => {
      const look = skin(kind)
      // A textured box keeps its own colours.
      const color = new THREE.Color(look === material ? hex : 0xffffff)
      const group = groups.get(look)
      const entry = boxEntry(min, max, color, id)
      if (group) group.push(entry)
      else groups.set(look, [entry])
    }
    for (const c of colliders) {
      if (covered.has(c)) continue
      const color = new THREE.Color(colorOf[c.kind] ?? theme.walls[0])
      const owner = c.structureId ? world.getStructure(c.structureId) : null
      const condition = owner?.metadata.condition
      if (condition === 'burnt') color.lerp(BURNT, 0.8)
      const damaged = c.kind === 'wall' && condition !== 'intact'
      place(
        [c.minx, c.miny, c.minz],
        [c.maxx, c.maxy, c.maxz],
        damaged && condition ? `wall-${condition}` : c.kind,
        color,
        c.structureId,
      )
    }
    for (const { kind, min, max, structureId } of layout.decor) {
      // A lit pane takes its colour from its material.
      if (kind === 'lamp') continue
      place(min, max, kind, DECOR_COLORS[kind] ?? 0xffffff, structureId)
    }
    this.decorEmitters(layout)
    for (const [look, entries] of groups) this.instanced(box, look, entries)

    for (const [key, items] of dressed) {
      const id = key.replace(INDOORS, '')
      const range =
        key !== id || DETAIL.test(id) ? DETAIL_DISTANCE : MODEL_DISTANCE
      const boxed = items.flatMap((item) => item.colliders)
      const placeholders = this.instanced(
        box,
        material,
        boxed.map((c) =>
          boxEntry(
            [c.minx, c.miny, c.minz],
            [c.maxx, c.maxy, c.maxz],
            new THREE.Color(theme.trim),
            c.structureId,
          ),
        ),
      )
      assets!.model(id).then(
        (model) => {
          if (this.disposed) return
          this.remove(placeholders)
          const source = LIGHT_SOURCES[id]
          this.instanced(
            model.geometry,
            model.material,
            items.map((item) => {
              const matrix = placement(model, item)
              // Panes alone and parked vehicles shine only where `lit`.
              const always =
                source && source.lamps.length > 0 && source.kind !== 'vehicle'
              if (source && (always || item.lit > 0)) {
                const at = new THREE.Vector3(...source.at).applyMatrix4(matrix)
                const { color, intensity, range } = source
                const { colliders } = item
                const { x, y, z } = at
                this.emitters.push({
                  x,
                  y,
                  z,
                  color,
                  intensity,
                  range,
                  phase: item.phase,
                  flame: source.kind === 'fire' || source.kind === 'candle',
                  kind: source.kind,
                  // Across the truss, whichever way the rig is turned.
                  sweep: source.lamps.includes('spots')
                    ? [
                        SPOT_REACH * Math.sin(item.yaw),
                        SPOT_REACH * Math.cos(item.yaw),
                      ]
                    : undefined,
                  colliders,
                })
              }
              return {
                id: item.id,
                x: item.x,
                z: item.z,
                matrix,
                color: new THREE.Color(item.burnt ? BURNT_MODEL : 0xffffff),
                lit: item.lit,
                phase: item.phase,
              }
            }),
            range,
          )
        },
        // The placeholders stay: the map remains playable without the model.
        (error: unknown) => console.warn(error),
      )
    }

    // Unlit material: the lamps stay bright inside the dark gallery.
    const light = this.track(
      new THREE.MeshBasicMaterial({ color: DECOR_COLORS.lamp }),
    )
    for (const { kind, min, max } of layout.decor) {
      if (kind !== 'lamp') continue
      const mesh = new THREE.Mesh(box, light)
      mesh.scale.set(max[0] - min[0], max[1] - min[1], max[2] - min[2])
      mesh.position.set(
        (min[0] + max[0]) / 2,
        (min[1] + max[1]) / 2,
        (min[2] + max[2]) / 2,
      )
      this.group.add(mesh)
    }

    // Two faint passes, a lattice and a sheen, visible through the fog.
    const field = this.track(domeGeometry())
    for (const options of [
      { wireframe: true, opacity: 0.22 },
      { wireframe: false, opacity: 0.05 },
    ]) {
      const material = this.track(
        new THREE.MeshBasicMaterial({
          ...options,
          color: 0xbfeaff,
          transparent: true,
          depthWrite: false,
          fog: false,
          side: THREE.DoubleSide,
        }),
      )
      this.group.add(new THREE.Mesh(field, material))
      this.field.push({ material, opacity: options.opacity })
    }

    if (layout.sea !== null) {
      const side = (HALF_EXTENT + APRON) * 2
      const sea = new THREE.PlaneGeometry(side, side)
      sea.rotateX(-Math.PI / 2)
      sea.translate(0, layout.sea, 0)
      textured(
        this.add(sea, {
          color: assets ? 0xffffff : 0x1f8fb8,
          transparent: true,
          opacity: 0.8,
        }),
        SEA_TEXTURE,
        undefined,
        this.waterDrift,
      )
    }

    const { water } = layout
    if (water) {
      const surface = new THREE.PlaneGeometry(
        water.maxx - water.minx,
        water.maxz - water.minz,
      )
      surface.rotateX(-Math.PI / 2)
      surface.translate(
        (water.minx + water.maxx) / 2,
        water.level,
        (water.minz + water.maxz) / 2,
      )
      textured(
        this.add(surface, {
          color: assets ? 0xffffff : 0x1f6fa8,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
        LAKE_TEXTURE,
        undefined,
        this.waterDrift,
      )
    }

    const pane = this.track(
      new THREE.MeshLambertMaterial({
        color: 0x9fe8ff,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    )
    for (const c of glass) {
      const mesh = new THREE.Mesh(box, pane)
      mesh.scale.set(c.width, c.height, c.depth)
      mesh.position.set(
        (c.minx + c.maxx) / 2,
        (c.miny + c.maxy) / 2,
        (c.minz + c.maxz) / 2,
      )
      this.group.add(mesh)
    }

    const leaf = this.track(
      new THREE.MeshLambertMaterial({ color: DOOR_COLOR }),
    )
    for (const c of doors) this.hangDoor(box, leaf, c)

    const materials = new Map<string, THREE.Material>()
    for (const c of train) {
      let body = materials.get(c.kind)
      if (!body) {
        const look = skin(c.kind)
        body =
          look === material
            ? this.track(
                new THREE.MeshLambertMaterial({ color: colorOf[c.kind] }),
              )
            : look
        materials.set(c.kind, body)
      }
      const mesh = new THREE.Mesh(box, body)
      mesh.scale.set(c.width, c.height, c.depth)
      mesh.position.set(
        (c.minx + c.maxx) / 2,
        (c.miny + c.maxy) / 2,
        (c.minz + c.maxz) / 2,
      )
      mesh.visible = c.alive
      mesh.castShadow = mesh.receiveShadow = true
      this.moving.push({
        collider: c,
        mesh,
        start: c.minx - mesh.position.x,
        lift: c.miny - mesh.position.y,
      })
      this.group.add(mesh)
    }
  }

  /**
   * Follow the colliders that moved since the last frame, and draw only the
   * chunks around the viewer.
   */
  update(viewer?: { x: number; y: number; z: number }): void {
    const [dx, dz] = MATERIALS.water.states.flowing.drift
    const seconds = performance.now() / 1000
    this.waterDrift.set((dx * seconds) % 1, (dz * seconds) % 1)
    if (viewer) {
      this.sites?.update(viewer, performance.now() / 1000)
      for (const { mesh, x, z, range } of this.chunks) {
        mesh.visible =
          viewer.y > OVERVIEW_HEIGHT ||
          Math.hypot(x - viewer.x, z - viewer.z) < range
      }
    }
    for (const { collider, mesh, start, lift } of this.moving) {
      mesh.position.x = collider.minx - start
      mesh.position.y = collider.miny - lift
      mesh.visible = collider.alive
    }
  }

  // The leaf hangs from a hinge at one end, so a breach can swing it.
  private hangDoor(
    box: THREE.BufferGeometry,
    material: THREE.Material,
    door: Collider,
  ) {
    const alongX = door.width > door.depth
    const hinge = new THREE.Group()
    hinge.position.set(
      alongX ? door.minx : (door.minx + door.maxx) / 2,
      (door.miny + door.maxy) / 2,
      alongX ? (door.minz + door.maxz) / 2 : door.minz,
    )
    const mesh = new THREE.Mesh(box, material)
    mesh.scale.set(door.width, door.height, door.depth)
    mesh.position.set(
      alongX ? door.width / 2 : 0,
      0,
      alongX ? 0 : door.depth / 2,
    )
    mesh.castShadow = mesh.receiveShadow = true
    hinge.add(mesh)
    this.group.add(hinge)
    this.chunked(hinge, door.minx - CHUNK / 2, door.minz - CHUNK / 2)
    this.doors.set(door, hinge)
  }

  /** Swing a broken door away from the charge that broke it. */
  burstDoor(door: Collider, direction: { x: number; z: number }): void {
    const hinge = this.doors.get(door)
    if (!hinge) return
    hinge.rotation.y =
      door.width > door.depth
        ? -Math.sign(direction.z) * DOOR_SWING
        : Math.sign(direction.x) * DOOR_SWING
  }

  /** Light of the lamps of the tunnel and of the rooms left on. */
  private decorEmitters(layout: WorldLayout) {
    const rooms: { x: number; z: number }[] = []
    for (const { kind, min, max } of layout.decor) {
      if (kind !== 'lamp' && !kind.startsWith('window-lit')) continue
      const x = (min[0] + max[0]) / 2
      const y = (min[1] + max[1]) / 2
      const z = (min[2] + max[2]) / 2
      // A pane lies flat against its wall: step out across its thin side.
      const thin = max[0] - min[0] < max[2] - min[2]
      const pane = kind !== 'lamp'
      if (pane) {
        const near = (room: { x: number; z: number }) =>
          Math.hypot(room.x - x, room.z - z) < ROOM_SPACING
        if (rooms.some(near)) continue
        rooms.push({ x, z })
      }
      this.emitters.push({
        x: x + (pane && thin ? PANE_REACH : 0),
        y,
        z: z + (pane && !thin ? PANE_REACH : 0),
        color: pane ? 0xffc98a : DECOR_COLORS.lamp,
        intensity: pane ? 12 : 20,
        range: 10,
        phase: pane ? panePhase(kind) : 0,
        colliders: [],
      })
    }
  }

  /** Switch the rooms of enterable buildings on or off. */
  switchPanes(hour: number): void {
    for (const [phase, material] of this.panes) {
      material.emissiveIntensity = isSwitchedOn(hour, phase) ? 1 : 0
    }
  }

  /** Redraw the ground after a crater dug it. */
  deform(x: number, z: number, radius: number): void {
    const reach = radius + VERTEX_SPACING
    for (const ground of this.grounds) {
      const near = (at: number, from: number) =>
        at > from - reach && at < from + CHUNK + reach
      if (!near(x, ground.x) || !near(z, ground.z)) continue
      const geometry = this.track(ground.build())
      ground.mesh.geometry.dispose()
      ground.mesh.geometry = geometry
    }
  }

  /** Flatten the site models a blast reaches; structures are reshaped. */
  levelSites(x: number, z: number, radius: number): void {
    this.sites?.level(x, z, radius)
  }

  /** Put out what glows on the models of a structure. */
  darken(id: string): void {
    this.darkened.add(id)
    for (const part of this.parts.get(id) ?? []) this.unlight(part)
  }

  private unlight({
    mesh,
    index,
  }: {
    mesh: THREE.InstancedMesh
    index: number
  }) {
    const lit = mesh.geometry.getAttribute('lit')
    if (!lit) return
    // Below zero: not even the lamp parts shine, see the glow shader.
    lit.setX(index, -1)
    lit.needsUpdate = true
  }

  /**
   * Move what stands for a structure, now and when its model arrives.
   * `change` gets the foot of the instance.
   */
  reshape(id: string, change: Reshape): void {
    this.reshaped.set(id, change)
    for (const part of this.parts.get(id) ?? []) this.apply(part, change)
  }

  private apply(
    {
      mesh,
      index,
      matrix,
    }: { mesh: THREE.InstancedMesh; index: number; matrix: THREE.Matrix4 },
    change: Reshape,
  ) {
    mesh.geometry.computeBoundingBox()
    const box = mesh.geometry.boundingBox!
    const foot = box.getCenter(new THREE.Vector3()).setY(box.min.y)
    const moved = change(foot.applyMatrix4(matrix)).multiply(matrix)
    mesh.setMatrixAt(index, moved)
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }

  /**
   * The force field is plain by day and barely there once it gets dark.
   * @param dark 0 in full daylight, 1 at night.
   */
  dim(dark: number): void {
    for (const { material, opacity } of this.field) {
      material.opacity = opacity * (1 - 0.94 * dark)
    }
  }

  dispose(): void {
    this.disposed = true
    this.sites?.dispose()
    this.group.removeFromParent()
    for (const resource of this.disposables) resource.dispose()
    this.disposables.length = 0
  }

  /** One instanced mesh per chunk, so that far chunks are not drawn. */
  private instanced(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    entries: readonly (BoxEntry & { lit?: number; phase?: number })[],
    range = DRAW_DISTANCE,
  ): THREE.InstancedMesh[] {
    const byChunk = new Map<string, (typeof entries)[number][]>()
    for (const entry of entries) {
      const key = `${Math.floor(entry.x / CHUNK)}:${Math.floor(entry.z / CHUNK)}`
      const chunk = byChunk.get(key)
      if (chunk) chunk.push(entry)
      else byChunk.set(key, [entry])
    }
    return [...byChunk].map(([key, chunk]) => {
      const mesh = new THREE.InstancedMesh(
        geometry.hasAttribute('glow')
          ? this.withLit(geometry, chunk)
          : geometry,
        material,
        chunk.length,
      )
      chunk.forEach(({ matrix, color, id }, index) => {
        mesh.setMatrixAt(index, matrix)
        mesh.setColorAt(index, color)
        if (!id) return
        const part = { mesh, index, matrix }
        const parts = this.parts.get(id)
        if (parts) parts.push(part)
        else this.parts.set(id, [part])
        const change = this.reshaped.get(id)
        if (change) this.apply(part, change)
        if (this.darkened.has(id)) this.unlight(part)
      })
      mesh.castShadow = mesh.receiveShadow = true
      // Stays at the origin: thousands of matrices not recomputed each frame.
      mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
      this.track(mesh)
      this.group.add(mesh)
      const [i, j] = key.split(':').map(Number)
      this.chunked(mesh, i * CHUNK, j * CHUNK, range)
      return mesh
    })
  }

  /** The same vertex buffers, plus who is lit and when, per instance. */
  private withLit(
    geometry: THREE.BufferGeometry,
    chunk: readonly { lit?: number; phase?: number }[],
  ) {
    const own = new THREE.BufferGeometry()
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
      own.setAttribute(name, attribute)
    }
    own.setIndex(geometry.index)
    own.setAttribute(
      'lit',
      new THREE.InstancedBufferAttribute(
        Float32Array.from(chunk, ({ lit = 0 }) => lit),
        1,
      ),
    )
    own.setAttribute(
      'phase',
      new THREE.InstancedBufferAttribute(
        Float32Array.from(chunk, ({ phase = 0 }) => phase),
        1,
      ),
    )
    return this.track(own)
  }

  private remove(meshes: readonly THREE.InstancedMesh[]) {
    const gone = new Set<THREE.Object3D>(meshes)
    for (const mesh of meshes) mesh.removeFromParent()
    this.chunks = this.chunks.filter(({ mesh }) => !gone.has(mesh))
  }

  private add(
    geometry: THREE.BufferGeometry,
    options: THREE.MeshLambertMaterialParameters,
  ) {
    const material = this.track(new THREE.MeshLambertMaterial(options))
    const mesh = new THREE.Mesh(this.track(compactGeometry(geometry)), material)
    mesh.receiveShadow = true
    this.group.add(mesh)
    return mesh
  }

  /** Register what lies in the chunk starting at `(x, z)`. */
  private chunked(
    mesh: THREE.Object3D,
    x: number,
    z: number,
    range = DRAW_DISTANCE,
  ) {
    this.chunks.push({ mesh, x: x + CHUNK / 2, z: z + CHUNK / 2, range })
  }

  private track<T extends { dispose(): void }>(resource: T): T {
    this.disposables.push(resource)
    return resource
  }
}
