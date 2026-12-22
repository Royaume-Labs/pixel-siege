import * as THREE from 'three'
import type { Collider } from '../world/collision/collider.js'
import { CELL_SIZE, ROAD_LINKS, STEPS } from '../world/scenario/roads.ts'
import {
  VERTEX_COUNT,
  VERTEX_SPACING,
  type Terrain,
} from '../world/scenario/terrain.ts'
import type { RoadPiece, Side, WorldLayout } from '../world/scenario/types.ts'
import { WORLD_HALF_EXTENT } from '../world/world-constants.js'

const ROAD_WIDTH = 5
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
  layout: WorldLayout
  theme: ViewTheme
  colliders: readonly Collider[]
}

function terrainGeometry(terrain: Terrain, palette: readonly string[]) {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const shades = palette.map((hex) => new THREE.Color(hex))
  for (let iz = 0; iz < VERTEX_COUNT; iz++) {
    for (let ix = 0; ix < VERTEX_COUNT; ix++) {
      positions.push(
        ix * VERTEX_SPACING - WORLD_HALF_EXTENT,
        terrain.vertex(ix, iz),
        iz * VERTEX_SPACING - WORLD_HALF_EXTENT,
      )
      const shade = shades[(ix * 7 + iz * 13 + ix * iz) % shades.length]
      colors.push(shade.r, shade.g, shade.b)
      if (ix === VERTEX_COUNT - 1 || iz === VERTEX_COUNT - 1) continue
      // Same diagonal as `Terrain.heightAt`.
      const a = iz * VERTEX_COUNT + ix
      const b = a + 1
      const c = a + VERTEX_COUNT
      indices.push(a, c, b, b, c, c + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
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

/**
 * Grey-box representation of a scenario world: relief, road pieces and one box
 * per collider. Final models replace the boxes once they are registered.
 */
export class WorldView {
  readonly group = new THREE.Group()
  private readonly disposables: { dispose(): void }[] = []

  constructor(world: ViewWorld) {
    const { layout, theme, colliders } = world
    this.add(terrainGeometry(layout.terrain, theme.ground), {
      vertexColors: true,
    })
    this.add(roadGeometry(layout.terrain, layout.roads), { color: theme.road })

    const colorOf: Record<string, THREE.ColorRepresentation> = {
      wall: theme.walls[0],
      roof: theme.walls[3],
      furniture: theme.walls[2],
      board: theme.trim,
      prop: theme.trim,
      border: theme.walls[1],
    }
    const box = this.track(new THREE.BoxGeometry(1, 1, 1))
    const material = this.track(new THREE.MeshLambertMaterial())
    const boxes = new THREE.InstancedMesh(box, material, colliders.length)
    const matrix = new THREE.Matrix4()
    const color = new THREE.Color()
    colliders.forEach((c, index) => {
      matrix.makeScale(c.maxx - c.minx, c.maxy - c.miny, c.maxz - c.minz)
      matrix.setPosition(
        (c.minx + c.maxx) / 2,
        (c.miny + c.maxy) / 2,
        (c.minz + c.maxz) / 2,
      )
      boxes.setMatrixAt(index, matrix)
      boxes.setColorAt(index, color.set(colorOf[c.kind] ?? theme.accent))
    })
    this.track(boxes)
    this.group.add(boxes)
  }

  dispose(): void {
    this.group.removeFromParent()
    for (const resource of this.disposables) resource.dispose()
    this.disposables.length = 0
  }

  private add(
    geometry: THREE.BufferGeometry,
    options: THREE.MeshLambertMaterialParameters,
  ) {
    const material = this.track(new THREE.MeshLambertMaterial(options))
    this.group.add(new THREE.Mesh(this.track(geometry), material))
  }

  private track<T extends { dispose(): void }>(resource: T): T {
    this.disposables.push(resource)
    return resource
  }
}
