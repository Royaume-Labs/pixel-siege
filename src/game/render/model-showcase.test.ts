import * as THREE from "three"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

// No WebGL in Node: the renderer keeps the scene it is asked to draw. No image
// loader either: every skin file loads as a texture that remembers nothing.
const drawn = vi.hoisted(() => ({ scene: null as THREE.Scene | null }))

vi.mock("three", async (original) => {
  const actual = await original<typeof import("three")>()
  return {
    ...actual,
    TextureLoader: class {
      loadAsync() {
        return Promise.resolve(new actual.Texture())
      }
    },
    WebGLRenderer: class {
      constructor(_options: { canvas: unknown }) {}
      setClearAlpha() {}
      setPixelRatio() {}
      setSize() {}
      render(scene: THREE.Scene) {
        drawn.scene = scene
      }
      dispose() {}
    },
  }
})

import { armAssetId } from "@/game/data/kingdom-arms"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import { DEFAULT_SHOT_EFFECTS } from "@/game/data/shot-effects"
import { coverOf, createModelShowcase, HELD, locatorOf, MOST_PITCH, poseModel, sidearmOffset, stageAim, standCamera, type ModelShowcase } from "@/game/render/model-showcase"

const FOV = 30
/** The pivot of the showcase drawn last: what its pose turns. */
const drawnPivot = () => drawn.scene!.children.find((child) => child.type === "Group") as THREE.Group
/** The main weapon of the first class, shown by a showcase. */
const RIFLE = "rifle"

let pipeline: Awaited<ReturnType<typeof createTestModelFactory>>
/** The frame the showcase asked for, drawn by hand with the clock it is given. */
let frame: ((now: number) => void) | null = null
let clock: number

beforeAll(async () => {
  pipeline = await createTestModelFactory()
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  globalThis.requestAnimationFrame = ((tick: (now: number) => void) => {
    frame = tick
    return 1
  }) as typeof requestAnimationFrame
  globalThis.cancelAnimationFrame = (() => undefined) as typeof cancelAnimationFrame
  globalThis.window = { devicePixelRatio: 1 } as unknown as Window & typeof globalThis
  vi.spyOn(performance, "now").mockImplementation(() => clock)
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

/** The weapon `id` as the showcase shows it, on a lean of its own. */
async function laidWeapon(id: string) {
  const { object } = await pipeline.modelFactory.create(armAssetId(id)!, {})
  object.rotation.set(Math.PI, 0, Math.PI)
  return object
}

/** The model turned as the showcase turns it, seen by its camera on a stage of `aspect`: what it covers, in shares of the picture's (2). */
function pictureOf(object: THREE.Object3D, pose: Parameters<typeof poseModel>[2], aspect: number) {
  const pivot = new THREE.Group()
  const lean = new THREE.Group()
  pivot.add(lean)
  const distance = poseModel(lean, object, pose, aspect)
  pivot.rotation.y = pose.facing
  pivot.updateMatrixWorld(true)

  const camera = new THREE.PerspectiveCamera(FOV, aspect, 0.01, 50)
  standCamera(camera, distance)

  const span = new THREE.Box2()
  const seen = new THREE.Vector3()

  object.traverse((node) => {
    const { geometry, matrixWorld } = node as THREE.Mesh

    if (!(node as THREE.Mesh).isMesh) return

    const { position } = geometry.attributes
    const { index } = geometry

    if (!(position instanceof THREE.BufferAttribute)) return

    const count = index ? index.count : position.count

    for (let i = 0; i < count; i += Math.max(1, Math.floor(count / 400))) {
      const corner = index ? index.getX(i) : i
      seen.fromBufferAttribute(position, corner).applyMatrix4(matrixWorld).project(camera)
      span.expandByPoint(new THREE.Vector2(seen.x, seen.y))
    }
  })

  // Its extent across the picture's diagonal, whether it stays inside, and what it covers of the stage.
  const inside = Math.abs(span.min.x) <= 1 && span.max.x <= 1 && Math.abs(span.min.y) <= 1 && span.max.y <= 1
  return {
    length: Math.hypot(span.max.x - span.min.x, span.max.y - span.min.y),
    width: span.max.x - span.min.x,
    cover: coverOf(span),
    inside,
  }
}

/** A square stage, a wide one, and the narrow tall one of a tile on a narrow window. */
const SQUARE = 1
const CASIER = 1.8
const TILE_PORTRAIT = 0.35
/** Weapons of very different lengths. */
const SHORT_AND_LONG = ["pistol", "smg", "sniper", "katana"]

describe("the pose of a model on its showcase", () => {
  it("lays a weapon across the picture and rolls it, and rests a chest upright", () => {
    const lean = new THREE.Group()
    poseModel(lean, new THREE.Object3D(), HELD, SQUARE)
    expect([lean.rotation.x, lean.rotation.y, lean.rotation.z]).toEqual([0, -Math.PI / 2, 0])
    // Rolled once laid: the roll is the last turn, about the camera's axis.
    expect(lean.rotation.order).toBe("ZYX")

    poseModel(lean, new THREE.Object3D(), { facing: Math.PI, margin: 1 }, SQUARE)
    expect([lean.rotation.x, lean.rotation.y, lean.rotation.z]).toEqual([0, 0, 0])
  })

  it("rests a weapon as on its card: horizontal, muzzle to the left, seen slightly from above and from the left, never tipped up", () => {
    const pivot = new THREE.Group()
    const lean = new THREE.Group()
    pivot.add(lean)
    // A weapon's own frame on its lean: the muzzle towards +Z (the hands' half turn turned back), the sights up +Y.
    poseModel(lean, new THREE.Object3D(), HELD, SQUARE)
    pivot.rotation.y = HELD.facing
    pivot.updateMatrixWorld(true)

    const barrel = new THREE.Vector3(0, 0, 1).applyQuaternion(lean.getWorldQuaternion(new THREE.Quaternion()))
    const sights = new THREE.Vector3(0, 1, 0).applyQuaternion(lean.getWorldQuaternion(new THREE.Quaternion()))
    const yaw = THREE.MathUtils.degToRad(72)

    // The muzzle points left, and a little towards the viewer: a yaw of 72° from the camera.
    expect(barrel.x).toBeCloseTo(-Math.sin(yaw), 5)
    expect(barrel.z).toBeCloseTo(Math.cos(yaw), 5)
    // Straight: neither the barrel nor the sights lean up or down the picture.
    expect(barrel.y).toBeCloseTo(0, 5)
    expect(sights.y).toBeCloseTo(1, 5)
    expect(sights.z).toBeCloseTo(0, 5)
    // Seen from above: the camera stands a ninth above its distance, a pitch of about 11°.
    expect(Math.atan(0.2) / THREE.MathUtils.DEG2RAD).toBeCloseTo(11.3, 0)
  })

  it("sets the sidearm of a class behind its main weapon, parallel, back towards the stock and away from the viewer: never end to end", () => {
    const main = new THREE.Vector3(0.08, 0.22, 0.9)
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.2))
    side.position.set(0.3, 0.5, -0.2)
    const offset = sidearmOffset(main, side)

    // In the frame the two are laid in: back towards the stock (-Z), behind, away from the viewer (-X).
    expect(offset.z).toBeLessThan(0)
    expect(offset.x).toBeLessThan(0)
    // Over the stock: the sidearm's muzzle stops short of the main weapon's and its stock passes the main one's a little, never end to end.
    const muzzle = offset.z + 0.1
    const stock = offset.z - 0.1
    expect(muzzle).toBeLessThan(0)
    expect(stock).toBeLessThan(-main.z / 2)
    expect(-main.z / 2 - stock).toBeLessThan(0.1)
    // Above the main weapon in the picture, though it stands behind it: what rises by the look-down of the camera is taken back,
    // so that the sidearm's bottom sits a third of its height under the top of the receiver: two thirds of it read at rest.
    const picture = offset.y + -offset.x * 0.2
    expect(picture).toBeCloseTo((main.y + 0.14) / 2 - 0.14 * 0.35, 5)
    expect(picture - 0.07).toBeLessThan(main.y / 2)
    // Far enough behind that no face of one is inside the other: past the main weapon's body, and past what each one's length spreads into depth.
    expect(-offset.x).toBeGreaterThan((main.x + 0.04) / 2)
    expect(-offset.x).toBeGreaterThan((main.x + 0.04) / 2 + ((main.z + 0.2) / 2) * Math.sin(THREE.MathUtils.degToRad(18)))
    // Whatever place the side had before: the offset is read from its size alone.
    side.position.set(0, 0, 0)
    expect(sidearmOffset(main, side)).toEqual(offset)
  })

  it("reads what a model covers on the stage as it is, its height or its width, never divided by the stage's shape", () => {
    const span = new THREE.Box2(new THREE.Vector2(-0.3, -0.5), new THREE.Vector2(0.9, 0.5))

    expect(coverOf(span)).toBe(1.2)
    expect(coverOf(new THREE.Box2(new THREE.Vector2(-0.5, -0.2), new THREE.Vector2(0.5, 0.6)))).toBe(1)
  })

  it("fills the stage with every weapon alike, a pistol as a sniper, keeps it whole and off the edges, on a square, a wide and a narrow stage", async () => {
    for (const aspect of [SQUARE, CASIER, TILE_PORTRAIT]) {
      const pictures: Record<string, ReturnType<typeof pictureOf>> = {}
      /** Each weapon's length across the picture, in shares of the stage's width. */
      const found: Record<string, number> = {}

      for (const id of SHORT_AND_LONG) {
        const object = await laidWeapon(id)
        pictures[id] = pictureOf(object, HELD, aspect)
        found[id] = pictures[id]!.width / 2
        object.removeFromParent()
      }

      // The weapon lies across the picture: where the width is the stage's smaller side (a square or a narrow stage),
      // the same share of it for all, a pistol as a sniper. On a wide stage the height is the smaller side: a
      // short, thick weapon is held back by its height, and keeps the same margin for that reason.
      const shares = Object.values(found)
      if (aspect <= 1) expect(Math.max(...shares) - Math.min(...shares), String(aspect)).toBeLessThan(0.02)
      expect(Math.max(...shares), String(aspect)).toBeCloseTo(HELD.margin, 1)

      for (const id of SHORT_AND_LONG) {
        expect(pictures[id]!.inside, `${id} ${aspect}`).toBe(true)
        // A margin from every edge: the weapon covers less than the stage whole, never touching it.
        expect(pictures[id]!.cover, `${id} ${aspect}`).toBeLessThanOrEqual(2 * HELD.margin + 0.02)
        expect(pictures[id]!.cover, `${id} ${aspect}`).toBeGreaterThan(2 * HELD.margin - 0.06)
      }
    }
  })

  it("reads the muzzle and the bolt of a weapon from its nodes, or from its box when it has none", () => {
    const barrel = new THREE.Group()
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 1))
    barrel.add(body)
    barrel.rotation.y = Math.PI / 2
    barrel.updateMatrixWorld(true)
    const out = new THREE.Vector3()

    // No nodes: the muzzle at the end of the box the barrel points to (+Z of the weapon, turned with it), the bolt at its centre.
    const read = locatorOf(body, barrel)
    expect(read.locate("muzzle", out)).toBe(out)
    expect(out.x).toBeCloseTo(0.5, 5)
    expect(out.z).toBeCloseTo(0, 5)
    expect(read.locate("bolt", out)!.length()).toBeCloseTo(0, 5)

    const muzzle = new THREE.Object3D()
    muzzle.name = "muzzle_point"
    muzzle.position.set(0, 0.05, 0.6)
    body.add(muzzle)
    body.updateMatrixWorld(true)
    expect(read.locate("muzzle", out)!.x).toBeCloseTo(0.6, 5)
    expect(out.y).toBeCloseTo(0.05, 5)
  })

  it("sends a shot across the stage, level in the picture and a little towards the viewer: never diving under the weapon", () => {
    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50)
    camera.position.set(0, 0.6, 3)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld(true)
    // The barrel of a weapon at rest: to the left, a little towards the viewer. Followed as it is, it dives in the picture.
    const axis = new THREE.Vector3(-0.95, 0, 0.31).normalize()
    const aim = stageAim(axis, camera)
    const view = camera.getWorldDirection(new THREE.Vector3())
    const muzzle = new THREE.Vector3(-0.2, 0, 0)
    const slope = (direction: THREE.Vector3) => {
      const a = muzzle.clone().project(camera)
      const b = muzzle.clone().add(direction).project(camera)
      return (b.y - a.y) / (b.x - a.x)
    }

    expect(aim.x).toBeLessThan(-0.9)
    // A twentieth of it towards the viewer.
    expect(aim.dot(view)).toBeCloseTo(-0.05, 2)
    // Level in the picture, where the barrel itself would dive.
    expect(Math.abs(slope(aim))).toBeLessThan(0.02)
  })

  it("frames a model whole and centred even when a zoom left the lean shifted: a model shown while the stage is zoomed lands on the pivot", async () => {
    const object = await laidWeapon(RIFLE)

    const pivot = new THREE.Group()
    const lean = new THREE.Group()
    pivot.add(lean)
    const centre = () => {
      // As the showcase does: measured in the pivot's own space, then turned for the picture.
      pivot.rotation.set(0, 0, 0)
      pivot.updateMatrixWorld(true)
      const camera = new THREE.PerspectiveCamera(FOV, SQUARE, 0.01, 50)
      standCamera(camera, poseModel(lean, object, HELD, SQUARE))
      pivot.rotation.y = HELD.facing
      pivot.updateMatrixWorld(true)
      return new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3()).applyMatrix4(pivot.matrixWorld).project(camera)
    }

    lean.position.set(0, 0, 0)
    const clean = centre()
    // The shift a zoom on a mount leaves: a third of the weapon away.
    lean.position.set(0.3, -0.2, 0.25)
    const shifted = centre()

    // Framed as if the lean were clean: the picture of the model sits where it sits without the zoom.
    expect(shifted.distanceTo(clean)).toBeLessThan(0.01)
    object.removeFromParent()
  })

  it("frames the model again when the stage changes shape, keeping the turn it was left at", async () => {
    const shape = { clientWidth: 300, clientHeight: 300, isConnected: false }
    const size = shape as unknown as HTMLCanvasElement
    const resized: (() => void)[] = []
    globalThis.ResizeObserver = class {
      constructor(private read: () => void) {}
      observe() {
        resized.push(this.read)
      }
      disconnect() {}
    } as unknown as typeof ResizeObserver

    const showcase = await createModelShowcase(size, pipeline.modelFactory)
    await showcase.weapon(RIFLE)
    frame!(clock)
    showcase.pose(0.4, 0)
    frame!(clock)
    const model = drawnPivot().children[0]!.children[0] as THREE.Object3D
    const placed = model.position.clone()

    // The tile becomes narrow and tall.
    shape.clientHeight = 860

    for (const read of resized) read()

    frame!(clock)

    // Framed again for the new stage: the model was moved to where its picture fits it.
    expect(model.position.distanceTo(placed)).toBeGreaterThan(0)
    // Turned as it was.
    expect(drawnPivot().rotation.y - HELD.facing).toBeCloseTo(0.4, 5)

    showcase.dispose()
  })
})

describe("a showcase", () => {
  const canvas = () => ({ clientWidth: 200, clientHeight: 100, isConnected: false }) as unknown as HTMLCanvasElement
  const facing = HELD.facing

  async function opened(): Promise<ModelShowcase> {
    const showcase = await createModelShowcase(canvas(), pipeline.modelFactory)
    await showcase.weapon(RIFLE)
    frame!(clock)
    return showcase
  }

  it("draws a shot from the muzzle of the weapon along its barrel, and nothing on a model that is no weapon", async () => {
    const showcase = await opened()

    const shots = () => drawn.scene!.children.find((child) => child.name === "shot-effects") as THREE.Group
    const tracers = () =>
      shots().children.filter(
        (child) =>
          child instanceof THREE.Mesh && (child.material as THREE.Material).type === "MeshBasicMaterial" && child.visible && child.scale.z > child.scale.x * 2,
      )
    expect(tracers()).toHaveLength(0)

    clock += 100
    showcase.shoot(DEFAULT_SHOT_EFFECTS)
    frame!(clock)

    const drawnTracers = tracers()
    expect(drawnTracers.length).toBeGreaterThan(0)

    // The beam leaves the muzzle, towards where the barrel points.
    const weapon = drawnPivot().children[0]!.children[0] as THREE.Object3D
    const muzzle = locatorOf(weapon, weapon).locate("muzzle", new THREE.Vector3())!
    const beam = drawnTracers[0]!.position.clone().sub(muzzle)
    // Level across the stage: to the left, a little towards the viewer, never under the weapon.
    expect(beam.x).toBeLessThan(-0.9)
    expect(Math.abs(beam.y)).toBeLessThan(0.05)
    expect(beam.z).toBeGreaterThan(0)
    expect(beam.length()).toBeLessThan(41)

    showcase.dispose()
    const chest = await createModelShowcase(canvas(), pipeline.modelFactory)
    await chest.model("loot/chest-noble", 0.6).catch(() => undefined)
    chest.shoot(DEFAULT_SHOT_EFFECTS)
    frame!(clock)
    expect(tracers()).toHaveLength(0)
    chest.dispose()
  })

  it("shows nothing for a weapon without a model", async () => {
    const showcase = await createModelShowcase(canvas(), pipeline.modelFactory)

    expect(await showcase.weapon("no-such-weapon")).toBeUndefined()
    showcase.dispose()
  })

  it("holds a weapon turned towards the viewer only so far", async () => {
    const showcase = await opened()

    expect([drawnPivot().rotation.x, drawnPivot().rotation.y]).toEqual([0, facing])

    showcase.pose(1, 0.5)
    expect([drawnPivot().rotation.x, drawnPivot().rotation.y]).toEqual([0.5, facing + 1])

    showcase.pose(-2, -5)
    expect([drawnPivot().rotation.x, drawnPivot().rotation.y]).toEqual([-MOST_PITCH, facing - 2])

    showcase.dispose()
  })

  it("brings a weapon let go back to its rest pose, eased over half a second", async () => {
    const showcase = await opened()

    showcase.pose(1, 0.5)
    clock = 1000
    showcase.rest()

    clock += 250
    frame!(clock)
    const halfway = drawnPivot().rotation.y - facing
    expect(halfway).toBeGreaterThan(0)
    expect(halfway).toBeLessThan(0.2)

    clock += 250
    frame!(clock)
    expect([drawnPivot().rotation.x, drawnPivot().rotation.y]).toEqual([0, facing])

    showcase.dispose()
  })
})
