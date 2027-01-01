import * as THREE from "three"
import { describe, expect, it } from "vitest"

import { RANGE, StaticScene, type StaticStream } from "@/game/render/royaume/static-scene"

/** A cube of four metres, as a piece of a model is; the castle a cube of sixty. */
const PIECE = new THREE.BoxGeometry(4, 4, 4)
PIECE.setAttribute("color", new THREE.BufferAttribute(new Float32Array(PIECE.getAttribute("position").count * 3).fill(1), 3))
const CASTLE = PIECE.clone().scale(15, 15, 15)
const WALL = new THREE.MeshStandardMaterial()
const FURNITURE = new THREE.MeshStandardMaterial()
const LAMP = new THREE.MeshBasicMaterial()

const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z)

/** A house standing at `place`: its walls cast a shadow, the room of its furniture does not. */
const house = (scene: StaticScene, place: THREE.Vector3) => {
  scene.add("large", WALL, PIECE, at(place.x, place.y, place.z))
  scene.add("room", FURNITURE, PIECE, at(place.x + 3, place.y, place.z))
}

/** Where a run starts, in the south, and the end of the nave of the castle, in the north: the two ends of the map. */
const SOUTH = new THREE.Vector3(-32, 0, 440)
const NORTH = new THREE.Vector3(28, 46, -430)
const CASTLE_AT = new THREE.Vector3(28, 40, -347)
const EYE = 1.6

/** What a machine makes of the placements: a stream of its own, as another machine makes another. */
const client = (casters: boolean, reach: number) => {
  const root = new THREE.Group()
  const scene = new StaticScene()
  house(scene, SOUTH)
  house(scene, NORTH)
  scene.add("large", WALL, CASTLE, at(CASTLE_AT.x, CASTLE_AT.y, CASTLE_AT.z), true)
  const stream = scene.stream(root, { casters, reach })
  return { root, stream }
}

/** The meshes melted of what is placed by `place`, known by the corner their geometry starts with: `within` metres of it. */
const meshesAt = (root: THREE.Group, place: THREE.Vector3, within = 6) =>
  root.children.filter((mesh) => {
    const position = (mesh as THREE.Mesh).geometry.getAttribute("position")
    return position && Math.abs(position.getX(0) - place.x) < within && Math.abs(position.getZ(0) - place.z) < within
  })

/** Runs `images` images from `eye`: enough for a stream to melt what is near under its budget. */
const settle = (stream: StaticStream, eye: THREE.Vector3, images = 40) => {
  for (let i = 0; i < images; i++) stream.update(eye)
  return { ...stream.count }
}

const feet = (place: THREE.Vector3) => new THREE.Vector3(place.x, place.y + EYE, place.z)

describe("what never moves, streamed around the eye", () => {
  it("draws a mesh within the distance of its size and not past it, and keeps its geometry a while beyond", () => {
    const root = new THREE.Group()
    const scene = new StaticScene()
    house(scene, new THREE.Vector3())
    const stream = scene.stream(root, { casters: false, reach: 1500 })

    // Furniture is drawn from the doorstep, and the house from anywhere.
    expect(settle(stream, new THREE.Vector3(0, EYE, 0))).toEqual({ built: 2, shown: 2 })
    expect(settle(stream, new THREE.Vector3(RANGE.room + 10, EYE, 0))).toEqual({ built: 2, shown: 1 })

    // Past the distance it is kept for, its geometry is released; the house stays.
    stream.update(new THREE.Vector3(RANGE.room + 96 * 4, EYE, 0))
    expect(stream.count).toEqual({ built: 1, shown: 1 })
    expect(meshesAt(root, new THREE.Vector3(5, 0, 0), 2)).toHaveLength(0)

    // The eye comes back: it is melted again, and drawn.
    expect(settle(stream, new THREE.Vector3(0, EYE, 0))).toEqual({ built: 2, shown: 2 })
  })

  it("melts what casts a shadow from the first image wherever the eye is, draws all over the baking images, and never releases the castle", () => {
    const { root, stream } = client(true, 400)

    // Every caster stands before the eye is known: the bake takes them all.
    expect(stream.count).toEqual({ built: 3, shown: 0 })
    stream.update(feet(SOUTH))
    // The first image melts the rooms near too, and draws everything while the shadows bake.
    expect(root.children).toHaveLength(4)
    expect(root.children.every((mesh) => mesh.visible)).toBe(true)
    stream.update(feet(SOUTH))
    expect(root.children.every((mesh) => mesh.visible)).toBe(true)

    // Then the far house is released, the near one and the castle stay, and the castle shows from anywhere.
    expect(settle(stream, feet(SOUTH))).toEqual({ built: 3, shown: 3 })
    expect(meshesAt(root, NORTH)).toHaveLength(0)
    const castle = meshesAt(root, CASTLE_AT, 40)
    expect(castle).toHaveLength(1)
    expect(castle[0]!.visible).toBe(true)
    expect(castle[0]!.castShadow).toBe(true)
  })

  it("keeps a margin between the distance a mesh is kept for and the one it is released at", () => {
    const root = new THREE.Group()
    const scene = new StaticScene()
    house(scene, new THREE.Vector3())
    const stream = scene.stream(root, { casters: false, reach: 1500 })
    settle(stream, new THREE.Vector3(0, EYE, 0))
    let changes = 0
    let last = root.children.length

    // Walking back and forth along the frontier of a room: it is not released and melted again at every image.
    for (let i = 0; i < 200; i++) {
      stream.update(new THREE.Vector3(RANGE.room + 96 + Math.sin(i / 5) * 40, EYE, 0))
      if (root.children.length !== last) changes++
      last = root.children.length
    }
    expect(changes).toBeLessThan(4)
  })

  it("draws nothing of a room seen from far above, and melts a few meshes at a time once the first image is over", () => {
    const root = new THREE.Group()
    const scene = new StaticScene()
    // Forty rooms side by side, each of its own material: forty meshes under the eye.
    for (let i = 0; i < 40; i++) scene.add("room", new THREE.MeshStandardMaterial(), PIECE, at(i * 3, 0, 0))
    const stream = scene.stream(root, { casters: false, reach: 1500 })
    const ground = new THREE.Vector3(0, EYE, 0)
    // The rooms within 85 m of the doorstep: thirty of the forty, the others three metres apart further on.
    const near = { built: 40, shown: 30 }

    // The first image melts everything near at once: the start of a run is whole. The shadows bake over the two first, everything drawn.
    expect(settle(stream, ground, 1)).toEqual({ built: 40, shown: 40 })
    stream.update(ground)
    // From the air, a room holds nothing to show.
    stream.update(new THREE.Vector3(0, 170, 0))
    expect(root.children.filter((mesh) => mesh.visible)).toHaveLength(0)

    // Released, then wanted again: a few meshes an image, never none and never all at once.
    settle(stream, new THREE.Vector3(3000, EYE, 0))
    expect(stream.count.built).toBe(0)
    stream.update(ground)
    expect(stream.count.built).toBeGreaterThan(0)
    expect(stream.count.built).toBeLessThan(40)
    expect(settle(stream, ground)).toEqual(near)
  })

  it("draws what shines without a shadow, and releases what shows from afar once the map is drawn nearer than it", () => {
    const root = new THREE.Group()
    const scene = new StaticScene()
    scene.add("small", LAMP, PIECE, at(0, 0, 0))
    scene.add("large", WALL, PIECE, at(500, 0, 0))
    const stream = scene.stream(root, { casters: true, reach: 1500 })
    settle(stream, new THREE.Vector3(0, EYE, 0))
    const lamp = meshesAt(root, new THREE.Vector3())[0]!
    expect([lamp.castShadow, lamp.receiveShadow]).toEqual([false, false])
    expect(stream.count.built).toBe(2)

    stream.setReach(200)
    expect(settle(stream, new THREE.Vector3(0, EYE, 0)).built).toBe(1)
  })
})

describe("the chunks of two players in two opposite sectors", () => {
  it("each machine draws its own sector whole under its own feet, releases the other, and none of it depends on the other", () => {
    const here = client(false, 400)
    const there = client(false, 400)
    const south = settle(here.stream, feet(SOUTH))
    const north = settle(there.stream, feet(NORTH))

    // Under the feet of each: its own house and its room, drawn; and the castle, the horizon, drawn from both.
    for (const [own, place, count] of [
      [here, SOUTH, south],
      [there, NORTH, north],
    ] as const) {
      expect(count).toEqual({ built: 3, shown: 3 })
      const ownMeshes = meshesAt(own.root, place)
      expect(ownMeshes).toHaveLength(2)
      expect(ownMeshes.every((mesh) => mesh.visible)).toBe(true)
      expect(meshesAt(own.root, place === SOUTH ? NORTH : SOUTH)).toHaveLength(0)
      expect(meshesAt(own.root, CASTLE_AT, 40)[0]!.visible).toBe(true)
    }

    // What one machine releases was never what the other draws: its meshes are intact.
    here.stream.dispose()
    expect(there.stream.count).toEqual({ built: 3, shown: 3 })
    expect(meshesAt(there.root, NORTH)).toHaveLength(2)
  })

  it("a joiner melts around its own arrival, and the host's stream does not move for it", () => {
    const host = client(true, 400)
    const joiner = client(true, 400)
    const before = settle(host.stream, feet(SOUTH))

    expect(settle(joiner.stream, feet(NORTH))).toEqual({ built: 3, shown: 3 })
    expect(host.stream.count).toEqual(before)
    expect(meshesAt(host.root, NORTH)).toHaveLength(0)
    expect(meshesAt(joiner.root, SOUTH)).toHaveLength(0)
  })
})
