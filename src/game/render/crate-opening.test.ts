import * as THREE from "three"
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CHEST_SHAPE } from "@/game/data/loot-models"
import type { GltfResource } from "@/game/render/model-loader"
import { parseAssetGlb } from "@/game/render/model-test-helper"
import { FACING, loaded, loadedCrate, node, OPEN, roomOf, run } from "@/game/render/crate-test-helper"
import { afterglow, BONUS_SECONDS, bonusFlash, boltDrop, boltFlicker, boltLevel, boltOffset, createCrateOpening, createCrateStage, crateYaw, fallHeight, frameTop, placeCamera, risen, RISEN, SETTLED_SECONDS, SHAKE_SECONDS, WAITING, type CrateStage } from "@/game/render/crate-opening"

/** What the room needs from its page, fake: a renderer that only records what it is asked (the room is drawn without a GPU), an observer of sizes, the frames asked for. */
const fakes = vi.hoisted(() => {
  const renderers: Renderer[] = []
  const observers: Observer[] = []
  const frames: FrameRequestCallback[] = []
  const loading = { loadAsync: vi.fn<(url: string) => Promise<GLTF>>() }
  class Renderer {
    toneMapping = 0
    readonly shadowMap = { enabled: false }
    readonly setPixelRatio = vi.fn()
    readonly setSize = vi.fn()
    readonly setClearAlpha = vi.fn()
    readonly render = vi.fn()
    readonly dispose = vi.fn()
    readonly forceContextLoss = vi.fn()
    constructor(readonly options: THREE.WebGLRendererParameters) {
      renderers.push(this)
    }
  }
  class Observer {
    readonly observe = vi.fn()
    readonly disconnect = vi.fn()
    constructor(readonly changed: () => void) {
      observers.push(this)
    }
  }
  return { renderers, observers, frames, loading, Renderer, Observer }
})

vi.mock("three", async (original) => ({ ...(await original<typeof import("three")>()), WebGLRenderer: fakes.Renderer }))
// The real loader still parses the models of `public/`; only what goes over the network is answered from here.
vi.mock("three/examples/jsm/loaders/GLTFLoader.js", async (original) => ({
  GLTFLoader: class extends (await original<typeof import("three/examples/jsm/loaders/GLTFLoader.js")>()).GLTFLoader {
    loadAsync = fakes.loading.loadAsync
  },
}))

const SIDES = [-1, 1, -1, 1, -1, 1, -1, 1, -1, 1, -1]

const boltOn = (stage: CrateStage) => (node<THREE.Mesh>(stage, "bolt").material as THREE.MeshBasicMaterial).opacity

const pictureOf = (camera: THREE.PerspectiveCamera) => {
  camera.updateMatrixWorld()
  return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
}

const cornersOf = (box: THREE.Box3) =>
  [box.min, box.max].flatMap((x) => [box.min, box.max].flatMap((y) => [box.min, box.max].map((z) => new THREE.Vector3(x.x, y.y, z.z))))

/** Where a box stands on the picture of the stage: top, bottom, sides, as shares of the height and of the width. */
const onPicture = (stage: CrateStage, box: THREE.Box3) => {
  const projected = cornersOf(box).map((corner) => corner.clone().project(stage.camera))
  const tops = projected.map((point) => (1 - point.y) / 2)
  const sides = projected.map((point) => (point.x + 1) / 2)
  return {
    top: Math.min(...tops),
    bottom: Math.max(...tops),
    left: Math.min(...sides),
    right: Math.max(...sides),
  }
}

type Disposable = { addEventListener(type: "dispose", listener: (event: { target: unknown }) => void): unknown }

const watch = (root: THREE.Object3D, ...extra: Disposable[]) => {
  const seen = new Set<Disposable>(extra)
  root.traverse((child) => {
    const mesh = child as THREE.Mesh

    if (!mesh.isMesh) return

    seen.add(mesh.geometry)

    for (const material of [mesh.material].flat()) {
      seen.add(material)
      const map = (material as THREE.MeshStandardMaterial).map
      if (map) seen.add(map)
    }
  })
  return seen
}

/** What of `seen` gets disposed, read as it happens: three clears the target of an event once told. */
const disposalsOf = (seen: Set<Disposable>) => {
  const gone = new Set<unknown>()

  for (const resource of seen) resource.addEventListener("dispose", (event) => gone.add(event.target))

  return gone
}

describe("the fall of the crate", () => {
  it("goes with gravity from above, hops once, is still by 0.9 s, facing the player, and turns no more on the floor", () => {
    const from = 2.5
    expect(fallHeight(0, from)).toBe(from)
    // Half the time to the floor, a quarter of the way down.
    expect(fallHeight(0.31, from)).toBeCloseTo(from * 0.75, 6)
    expect(fallHeight(0.62, from)).toBe(0)
    expect(fallHeight(0.62 + (SETTLED_SECONDS - 0.62) / 2, from)).toBeCloseTo(from * 0.05, 6)
    expect(SETTLED_SECONDS).toBeCloseTo(0.9, 1)
    expect(fallHeight(0.9, from)).toBe(0)
    // A tumble in the air, from a share of a turn aside into the pose of the shop.
    expect(crateYaw(0)).toBeCloseTo(FACING - 0.45, 6)
    expect(crateYaw(0.62)).toBe(FACING)
    expect(crateYaw(30)).toBe(FACING)
  })

  it("waits low over the crate, then rises to look down at it in an ease-out over the time its lid takes, ahead of the lid", () => {
    const camera = new THREE.PerspectiveCamera()
    const wide = placeCamera(camera, 16 / 9)
    expect(camera.fov).toBe(36)
    // The top of the waiting picture: a finger under it is in sight, a finger over it is not.
    for (const z of [-0.6, 0, 0.97, 1.5]) {
      const top = frameTop(wide, 0, z)
      expect(pictureOf(camera).containsPoint(new THREE.Vector3(0, top - 0.01, z)), `${z}`).toBe(true)
      expect(pictureOf(camera).containsPoint(new THREE.Vector3(0, top + 0.01, z)), `${z}`).toBe(false)
    }

    expect(placeCamera(camera, 9 / 16)).toBeGreaterThan(wide)
    // The share of the move: nothing before the opening, 7 eighths at its half, whole at its end over the 0.9 s of the lid, never more.
    expect(risen(-1, 0.9)).toBe(0)
    expect(risen(0.45, 0.9)).toBeCloseTo(0.875, 6)
    expect(risen(0.9, 0.9)).toBe(1)
    expect(risen(5, 0.9)).toBe(1)
    // Risen, the camera stands farther, 45° over the horizon against 16° waiting.
    expect(WAITING.elevation).toBeCloseTo(THREE.MathUtils.degToRad(16), 6)
    expect(RISEN.elevation).toBeCloseTo(THREE.MathUtils.degToRad(45), 6)
    expect(placeCamera(camera, 16 / 9, 1)).toBeGreaterThan(wide)
  })
})

describe("the strike of a bonus", () => {
  it("flashes the room to its peak at 0.08 s and back by 0.6 s, its bolt gone by 0.45 s, and keeps the light of an open crate low after its flare", () => {
    expect(bonusFlash(0)).toBe(0)
    expect(bonusFlash(0.08)).toBeCloseTo(1, 6)
    expect(bonusFlash(BONUS_SECONDS)).toBe(0)
    // From its peak, it only ebbs: read in order, it is what it would be sorted from the whole to nothing.
    const flash = Array.from({ length: 51 }, (_, at) => bonusFlash(0.1 + at * 0.01))
    expect(flash).toEqual([...flash].sort((a, b) => b - a))
    expect(boltLevel(0)).toBe(0)
    expect(boltLevel(0.02)).toBe(1)
    expect(boltLevel(0.3)).toBeCloseTo(0.75, 6)
    expect(boltLevel(0.45)).toBe(0)
    expect(afterglow(0)).toBe(1)
    expect(afterglow(1)).toBe(1)
    expect(afterglow(2.2)).toBeCloseTo(0.4, 6)
    expect(afterglow(10)).toBe(0.4)
  })

  it("is jagged, from one side to the other, falls at uneven lengths, and flickers", () => {
    for (let frame = 0; frame < 20; frame++) {
      const offsets = Array.from({ length: SIDES.length }, (_, at) => boltOffset(at + 1, frame))
      expect(offsets.map(Math.sign)).toEqual(SIDES)
      expect(boltFlicker(frame)).toBeGreaterThanOrEqual(0.35)
      expect(boltFlicker(frame)).toBeLessThanOrEqual(1)
    }
    // It quivers: never the same from one frame to the next.
    expect(new Set([0, 1, 2, 3].map((frame) => boltOffset(3, frame))).size).toBe(4)
    expect(new Set([0, 1, 2, 3].map(boltFlicker)).size).toBe(4)
    // It falls from its top to its foot, each section lower than the last, no two as long.
    const drops = Array.from({ length: SIDES.length }, (_, at) => boltDrop(at + 1))
    expect(drops).toEqual([...drops].sort((a, b) => a - b))
    expect(new Set(drops.map((drop, at) => drop - (at ? drops[at - 1]! : 0))).size).toBeGreaterThan(1)
  })
})

describe("the room of a crate", () => {
  it("waits with the real crates of the shop about half the height in the middle of the picture, then, as they open, rises to a third of it in the lower two thirds without a cut, on any canvas", async () => {
    for (const style of ["kingdom", "noble", "royal"] as const) {
      const { halfX, halfZ, height } = CHEST_SHAPE[style]
      const reach = Math.hypot(halfX, halfZ)

      for (const aspect of [16 / 9, 64 / 27, 9 / 16]) {
        const said = `${style} ${aspect.toFixed(2)}`
        const stage = createCrateStage(style, (file) => parseAssetGlb(file))
        stage.frame(aspect)
        await loaded()
        stage.tick(0)
        const crate = node<THREE.Group>(stage, "crate")
        // Above the picture: its nearest corner, low or high, is out of sight.
        for (const y of [crate.position.y, crate.position.y + height])
          expect(pictureOf(stage.camera).containsPoint(new THREE.Vector3(0, y, reach)), said).toBe(false)

        const landed = vi.fn()
        stage.settled().then(landed)
        run(stage, 1)
        await loaded()
        expect(landed, said).toHaveBeenCalledOnce()
        // On the floor, in the pose of the shop, and there for good: nothing turns it any more, and the whole crate is in sight.
        expect(crate.position.y, said).toBe(0)
        run(stage, 3)
        expect(crate.rotation.y, said).toBe(FACING)
        const shut = onPicture(stage, new THREE.Box3().setFromObject(crate))
        expect(Math.min(shut.top, shut.left, 1 - shut.bottom, 1 - shut.right), said).toBeGreaterThan(0)
        stage.open()
        // The move, frame by frame against the real clip: the crate never leaves the picture, and the camera never jumps: a frame carries it at most a twelfth of the whole way, and at least a fortieth.
        const low = stage.camera.position.clone()
        let last = low
        let jump = 0

        for (let frame = 0; frame < 54; frame++) {
          stage.tick(1 / 60)
          jump = Math.max(jump, stage.camera.position.distanceTo(last))
          last = stage.camera.position.clone()

          for (const corner of cornersOf(new THREE.Box3().setFromObject(crate)))
            expect(pictureOf(stage.camera).containsPoint(corner), `${said} frame ${frame}`).toBe(true)
        }

        const whole = low.distanceTo(stage.camera.position)
        expect(jump, said).toBeGreaterThan(whole / 40)
        expect(jump, said).toBeLessThan(whole / 12)
        run(stage, 2)
        stage.scene.updateMatrixWorld(true)
        // Risen, the picture is all floor: even its top edge looks down. The lid is up, the crate on the floor, its plate found by name.
        expect(new THREE.Vector3(0, 1, 0.5).unproject(stage.camera).sub(stage.camera.position).y, said).toBeLessThan(0)
        const body = new THREE.Box3().setFromObject(node<THREE.Object3D>(stage, "body"))
        const lid = new THREE.Box3().setFromObject(node<THREE.Object3D>(stage, "lid"))
        expect(body.min.y, said).toBeCloseTo(0, 5)
        expect(lid.max.y, said).toBeGreaterThan(height * 1.4)
        expect(node(stage, "glow"), said).toBeDefined()

        for (const corner of [...cornersOf(body), ...cornersOf(lid)]) expect(pictureOf(stage.camera).containsPoint(corner), said).toBe(true)
        // Wide canvases, 16:9 as 21:9: half the height waiting, its middle at the centre; a third once risen, its middle under 60 %, the top third free; a tenth of the width from the middle at most, that the ring of the page turn clear around it.
        if (aspect > 2) {
          const open = onPicture(stage, body.union(lid))
          expect(shut.bottom - shut.top, said).toBeGreaterThan(0.45)
          expect(shut.bottom - shut.top, said).toBeLessThan(0.55)
          expect(Math.abs((shut.top + shut.bottom) / 2 - 0.5), said).toBeLessThan(0.07)
          expect(open.bottom - open.top, said).toBeGreaterThan(0.3)
          expect(open.bottom - open.top, said).toBeLessThan(0.36)
          expect((open.top + open.bottom) / 2, said).toBeLessThan(0.6)
          expect(open.top, said).toBeGreaterThan(0.34)
          expect(Math.max(0.5 - open.left, open.right - 0.5), said).toBeLessThan(0.1)
        }

        stage.dispose()
      }
    }
  })

  it("opens on the clip of the model, the idle letting go: the light flares and the beam rises to whole at 0.8 s as the camera rises with the lid", async () => {
    const stage = await roomOf(loadedCrate())

    const lid = node<THREE.Object3D>(stage, "lid")
    const light = node<THREE.PointLight>(stage, "seam-light")
    const beam = node<THREE.Group>(stage, "beam")
    const brightness = () => (beam.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial
    run(stage, 1)
    // A second in, the idle has the body a sixth over its size, on its way to a fifth.
    expect(node<THREE.Object3D>(stage, "body").scale.x).toBeCloseTo(1 + 1 / 6, 5)
    const waiting = light.intensity
    const low = stage.camera.position.clone()
    // Where the camera ends once risen on this canvas: the top of its framing, over the point it looks at.
    const high = RISEN.aim + (RISEN.height / (2 * Math.tan(THREE.MathUtils.degToRad(18)))) * Math.sin(RISEN.elevation)
    const lifted = vi.fn()
    const opening = stage.open()
    opening.then(lifted)
    // The shake first: the lid shut, the camera still.
    run(stage, SHAKE_SECONDS)
    expect(lid.quaternion.x).toBe(0)
    expect(stage.camera.position.y).toBe(low.y)
    // A third of the way into the clip: the lid turns, the seam is at its flare, the beam barely shows, and the camera has already risen most of the way.
    run(stage, 0.3)
    expect(lid.quaternion.x).toBeGreaterThan(0.2)
    expect(light.intensity).toBeGreaterThan(waiting)
    expect(brightness().opacity).toBeLessThan(0.1)
    expect(stage.camera.position.y).toBeGreaterThan(low.y + (high - low.y) * 0.6)
    expect(lifted).not.toHaveBeenCalled()
    run(stage, 0.55)
    expect(brightness().opacity).toBeCloseTo(1, 6)
    expect(beam.scale.y).toBeGreaterThan(0.9)
    // The clip is over: the lid is up, the idle has let go, and the camera stands at its risen framing.
    run(stage, 1)
    expect(lid.quaternion.x).toBeCloseTo(OPEN[0]!, 3)
    expect(stage.camera.position.y).toBeCloseTo(high, 5)
    await loaded()
    expect(lifted).toHaveBeenCalledOnce()
    // Asked again, it answers with the same opening, over.
    expect(stage.open()).toBe(opening)
    await expect(stage.open()).resolves.toBeUndefined()
    stage.dispose()
  })

  it("waits for the crate to stand before opening and to be open before it strikes, however early each is asked, and answers twice with the same promise", async () => {
    const stage = await roomOf(loadedCrate())

    const lid = node<THREE.Object3D>(stage, "lid")
    const lifted = vi.fn()
    const struck = vi.fn()
    const opening = stage.open()
    const striking = stage.bonus()
    opening.then(lifted)
    striking.then(struck)
    expect(stage.open()).toBe(opening)
    expect(stage.bonus()).toBe(striking)
    // Half a second in, the crate is still falling: the lid is shut and nothing strikes.
    run(stage, 0.5)
    expect(lid.quaternion.x).toBe(0)
    expect(boltOn(stage)).toBe(0)
    expect(lifted).not.toHaveBeenCalled()
    expect(struck).not.toHaveBeenCalled()
    // Shaken as it stood, then 0.9 s for its lid: the bolt is on the crate, and the strike is over 0.6 s later.
    run(stage, 1.4 + SHAKE_SECONDS)
    expect(lid.quaternion.x).toBeCloseTo(OPEN[0]!, 3)
    expect(boltOn(stage)).toBeGreaterThan(0)
    await loaded()
    expect(lifted).toHaveBeenCalledOnce()
    run(stage, BONUS_SECONDS)
    expect(boltOn(stage)).toBe(0)
    await loaded()
    expect(struck).toHaveBeenCalledOnce()
    stage.dispose()
  })

  it("never adds nor takes a light away once the room is drawn, a strike included", async () => {
    const stage = await roomOf(loadedCrate())

    const lights = () => {
      const found: THREE.Light[] = []
      stage.scene.traverse((child) => {
        if ((child as THREE.Light).isLight) found.push(child as THREE.Light)
      })
      return found
    }
    const first = lights()
    expect(first).toHaveLength(4)
    stage.open()
    run(stage, 3.1)
    stage.bonus()
    run(stage, 1.1)
    expect(lights()).toEqual(first)
    stage.dispose()
  })

  it("strikes an open crate without moving the camera: the room flashes, the seam and the beam flare again, and all is back in 0.6 s", async () => {
    const stage = await roomOf(loadedCrate())
    const lights = ["key-light", "sky-light", "fill-light", "seam-light"].map((name) => node<THREE.Light>(stage, name))

    const boltMesh = node<THREE.Mesh>(stage, "bolt")
    const beam = node<THREE.Group>(stage, "beam")
    const struck = vi.fn()
    run(stage, 1)
    stage.open()
    run(stage, 2.5)
    const calm = lights.map((light) => light.intensity)

    const camera = stage.camera.position.clone()
    const striking = stage.bonus()
    striking.then(struck)
    expect(boltOn(stage)).toBe(0)
    // Six frames in, the flash is at its peak: every light of the room and the seam is over its calm, the bolt is on, the beam swollen.
    run(stage, 0.1)
    lights.forEach((light, at) => expect(light.intensity).toBeGreaterThan(calm[at]!))
    expect(boltOn(stage)).toBeGreaterThan(0.3)
    const swollen = beam.scale.x
    expect(swollen).toBeGreaterThan(1)
    expect(struck).not.toHaveBeenCalled()
    // The bolt is jagged, from over the top of the picture as the camera stands risen, down onto the seam.
    const line = boltMesh.geometry.getAttribute("position").array as Float32Array
    expect(Array.from({ length: SIDES.length }, (_, at) => Math.sign(line[(at + 1) * 9 + 3]!))).toEqual(SIDES)
    expect(pictureOf(stage.camera).containsPoint(new THREE.Vector3(0, line[1]!, 0))).toBe(false)
    expect(line[(boltMesh.geometry.getAttribute("position").count / 3 - 1) * 9 + 1]).toBeCloseTo(beam.position.y, 6)
    // Over: the lights of the room are back and the bolt is gone; the beam ebbs with the flare of the seam, as at the opening; the camera has not moved.
    run(stage, BONUS_SECONDS)
    lights.slice(0, 3).forEach((light, at) => expect(light.intensity).toBe(calm[at]))
    expect(boltOn(stage)).toBe(0)
    expect(beam.scale.x).toBeLessThan(swollen)
    expect(stage.camera.position.equals(camera)).toBe(true)
    await loaded()
    expect(struck).toHaveBeenCalledOnce()
    stage.dispose()
  })

  it("lets the page show through where it draws nothing when asked to: no backdrop of clear colour, no fog, a floor that fades out behind the crate", async () => {
    const opaque = await roomOf(loadedCrate())
    expect(opaque.scene.background).toBeInstanceOf(THREE.Color)
    const clear = createCrateStage("kingdom", () => Promise.resolve(loadedCrate()), { transparent: true })
    clear.frame(16 / 9)
    await loaded()
    expect(clear.scene.background).toBeNull()
    expect(clear.scene.fog).toBeNull()
    // The floor is whole before the crate and nothing a metre and a half behind it: read where the crate stands (z), on a plane six metres either way.
    const fade = ((node<THREE.Mesh>(clear, "floor").material as THREE.MeshStandardMaterial).alphaMap as THREE.DataTexture).image.data as Uint8Array
    expect(fade[Math.round(((6 - 0.6) / 12) * 255) * 16 + 1]).toBe(255)
    expect(fade[Math.round(((6 + 1.5) / 12) * 255) * 16 + 1]).toBe(0)
    opaque.dispose()
    clear.dispose()
  })

  it("does not keep the player waiting for a model that fails or never comes", async () => {
    vi.useFakeTimers()
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    const failed = createCrateStage("noble", () => Promise.reject(new Error("404")))
    const never = createCrateStage("royal", () => new Promise(() => {}))
    const steps = (stage: CrateStage) => [
      stage.settled(),
      stage.open(),
      stage.bonus(),
    ]
    const done = vi.fn()

    for (const step of steps(failed)) step.then(done)

    await vi.advanceTimersByTimeAsync(100)
    expect(done).toHaveBeenCalledTimes(3)

    for (const step of steps(never)) step.then(done)

    await vi.advanceTimersByTimeAsync(5800)
    expect(done).toHaveBeenCalledTimes(3)
    await vi.advanceTimersByTimeAsync(200)
    expect(done).toHaveBeenCalledTimes(6)
    expect(warn).toHaveBeenCalledTimes(2)
    failed.dispose()
    never.dispose()
  })

  it("frees all it created, the crate it showed with the glow it copied, and a model that comes once the room is gone", async () => {
    let give!: (gltf: GltfResource) => void
    const late = loadedCrate()
    const first = createCrateStage("kingdom", () => new Promise<GltfResource>((resolve) => (give = resolve)))
    // The floor, the ledge, the beam and the bolt: four geometries, four materials and the two maps of their light.
    const room = watch(first.scene)
    const gone = disposalsOf(room)
    expect(room.size).toBe(10)
    first.dispose()
    expect(gone.size).toBe(10)
    const neverShown = watch(late.scene)
    const lateGone = disposalsOf(neverShown)
    give(late)
    await loaded()
    expect(lateGone).toEqual(neverShown)
    const gltf = loadedCrate(true)
    const own = (gltf.scene.getObjectByName("glow") as THREE.Mesh).material as THREE.Material
    const shown = await roomOf(gltf)

    const all = watch(shown.scene, own)
    const allGone = disposalsOf(all)
    expect(all.size).toBe(17)
    shown.dispose()
    expect(allGone.size).toBe(17)
  })
})

describe("createCrateOpening", () => {
  /** A page for a canvas of 1280 × 720 on a screen of ratio 3, where no model can come. */
  const enter = () => {
    fakes.frames.length = 0
    vi.stubGlobal("ResizeObserver", fakes.Observer)
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => fakes.frames.push(callback))
    vi.stubGlobal("cancelAnimationFrame", vi.fn())
    vi.stubGlobal("window", { devicePixelRatio: 3 })
    fakes.loading.loadAsync.mockRejectedValue(new Error("No network"))
    vi.spyOn(console, "warn").mockImplementation(() => {})
    return { clientWidth: 1280, clientHeight: 720 } as unknown as HTMLCanvasElement
  }

  it("draws on the canvas it is given at the ratio of the screen capped at 2, follows its size, gives its context back, and lets every step go without a model", async () => {
    const canvas = enter()
    const opening = createCrateOpening(canvas, "kingdom")
    const renderer = fakes.renderers.at(-1)!
    const observer = fakes.observers.at(-1)!
    expect(renderer.options.alpha).toBe(false)
    expect(renderer.setClearAlpha).not.toHaveBeenCalled()
    expect(renderer.setPixelRatio).toHaveBeenCalledWith(2)
    expect(renderer.setSize).toHaveBeenCalledWith(1280, 720, false)
    expect(renderer.toneMapping).toBe(THREE.NeutralToneMapping)
    fakes.frames.shift()!(performance.now() + 16)
    expect(renderer.render).toHaveBeenCalledOnce()
    // The page reaches the cue of the waiting crate through the opening: a function, not the pair the stage spreads over itself.
    expect(opening.cue).toBeTypeOf("function")
    expect(() => opening.cue(true)).not.toThrow()
    ;(canvas as { clientWidth: number }).clientWidth = 390
    observer.changed()
    expect(renderer.setSize).toHaveBeenLastCalledWith(390, 720, false)
    opening.dispose()
    expect(renderer.dispose).toHaveBeenCalledOnce()
    expect(renderer.forceContextLoss).toHaveBeenCalledOnce()
    expect(observer.disconnect).toHaveBeenCalledOnce()
    await expect(opening.settled()).resolves.toBeUndefined()
    await expect(opening.open()).resolves.toBeUndefined()
    await expect(opening.bonus()).resolves.toBeUndefined()
  })

  it("lets the page through when asked: a renderer with an alpha channel, cleared to nothing", async () => {
    const opening = createCrateOpening(enter(), "royal", { transparent: true })
    const renderer = fakes.renderers.at(-1)!
    expect(renderer.options.alpha).toBe(true)
    expect(renderer.setClearAlpha).toHaveBeenCalledWith(0)
    opening.dispose()
    await expect(opening.settled()).resolves.toBeUndefined()
  })
})

afterEach(() => {
  fakes.loading.loadAsync.mockReset()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})
