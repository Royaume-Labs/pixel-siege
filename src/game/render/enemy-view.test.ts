import * as THREE from "three"
import { expect, it, vi } from "vitest"
import { ZOMBIES } from "@/game/data/zombies/index"
import { EnemyView, type EnemyViewSource } from "@/game/render/enemy-view"
import type { GltfResource } from "@/game/render/model-loader"
import { createStubModelSource } from "@/game/render/model-test-helper"
import { QUALITY } from "@/game/render/quality"

const DT = 0.05
const KIND = "zombie-standard"
/** Metres from the player: within `near`, past it, and past `far` too, on every tier. */
const NEAR = 5
const FAR = QUALITY.high.zombieAnimation.near + 10
const VERY_FAR = QUALITY.high.zombieAnimation.far + 10
/** Past the farthest band of the low tier, where the high tier still halves. */
const PAST_LOW = QUALITY.low.zombieAnimation.far + 10
const viewer = { x: 0, z: 0 }

/** A kind as the loader hands it over: cubes under a body, for the view to join, and a head the clips move. */
const model = () => {
  const material = new THREE.MeshBasicMaterial()
  const body = new THREE.Group()
  body.name = "body"
  body.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material), new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material))
  const head = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material)
  head.name = "head"
  head.position.y = 1.6
  const scene = new THREE.Group()
  scene.add(body, head)
  const sway = new THREE.NumberKeyframeTrack("head.position[x]", [0, 1.8], [-0.1, 0.1])
  const fall = new THREE.NumberKeyframeTrack("head.position[y]", [0, 1], [1.6, 0.2])
  const { idle, death } = ZOMBIES[KIND].clips

  return {
    scene,
    animations: [...idle.map((name) => new THREE.AnimationClip(name, 1.8, [sway])), ...death.map((name) => new THREE.AnimationClip(name, 1, [fall]))],
  }
}

/** A zombie on its feet, `x` metres from the player. */
const spawned = (id: number, x: number, kind = KIND): EnemyViewSource => ({
  id,
  kind,
  alive: true,
  maxHp: 100,
  hp: 100,
  position: { x, y: 0, z: 0 },
  yaw: 0,
  radius: 0.5,
  height: 2,
  spawnT: 0,
  spawnDuration: 1.8,
  definition: ZOMBIES[KIND],
})

/** The view once the models it asked for are in. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

/** The zombies shown, in the order they came. */
const shown = (view: EnemyView) => view.group.children.slice(2)

/** The kind of a zombie from the id its model is filed under by the view. */
const kindOf = (id: string) =>
  id
    .replace(/^ENEMIES_/, "")
    .toLowerCase()
    .replaceAll("_", "-")

const meshesOf = (group: THREE.Object3D) => {
  const meshes: THREE.Mesh[] = []
  group.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) meshes.push(node as THREE.Mesh)
  })
  return meshes
}

/** The heads the clips move: a zombie still on its box has none. */
const heads = (view: EnemyView) =>
  shown(view)
    .map((group) => group.getObjectByName("head") as THREE.Mesh | undefined)
    .filter((head) => !!head)

/** Draws `frame`, and says which zombie shown moved along `axis`: a skipped one holds its pose. */
const moved = (view: EnemyView, axis: "x" | "y", frame: () => void) => {
  const before = heads(view).map((head) => head.position[axis])

  frame()

  return heads(view).map((head, index) => head.position[axis] !== before[index])
}

it("stands a box in until the model is there, out of the ground", () => {
  const view = new EnemyView({
    heightAt: () => 0,
  })
  const zombie: EnemyViewSource = {
    id: 1000,
    kind: "zombie-standard",
    alive: true,
    maxHp: 100,
    hp: 10,
    position: { x: 1, y: 0, z: 2 },
    yaw: 0,
    radius: 0.5,
    height: 2,
    spawnT: 1.8,
    spawnDuration: 1.8,
    definition: { col: 1, eye: 2 },
  }
  view.update(0.05, [zombie])
  const box = view.group.children[2]!.children[0]!.children[0]!
  expect(box.position.y).toBeLessThan(-2)

  zombie.spawnT = 0
  view.update(0.05, [zombie])
  expect(box.position.length()).toBeCloseTo(0)

  view.update(0.05, [])
  expect(view.group.children).toHaveLength(2)
  view.dispose()
})

it("digs out again, with a new hole, when its spawn time rises", () => {
  const view = new EnemyView({
    heightAt: () => 0,
  })
  const zombie: EnemyViewSource = {
    id: 1000,
    kind: "zombie-standard",
    alive: true,
    maxHp: 100,
    hp: 10,
    position: { x: 1, y: 0, z: 2 },
    yaw: 0,
    radius: 0.5,
    height: 2,
    spawnT: 1.8,
    spawnDuration: 1.8,
    definition: { col: 1, eye: 2 },
  }
  view.update(0.05, [zombie])
  const box = view.group.children[2]!.children[0]!.children[0]!

  // On its feet, its first hole closed: only the dirt of the effects remains.
  zombie.spawnT = 0
  view.update(3, [zombie])
  expect(box.position.length()).toBeCloseTo(0)
  expect(view.effects.group.children).toHaveLength(1)

  // Brought back within sight of the player: under the ground again, somewhere else, over a new hole.
  zombie.spawnT = 1.8
  zombie.position = { x: 5, y: 0, z: 5 }
  view.update(0.05, [zombie])
  expect(box.position.y).toBeLessThan(-2)
  expect(view.effects.group.children).toHaveLength(2)
  expect(view.effects.group.children[1]!.position.x).toBe(5)
  expect(view.effects.group.children[1]!.position.z).toBe(5)

  // Still emerging the frame after: no hole but for the one it digs out of.
  view.update(0.05, [zombie])
  expect(view.effects.group.children).toHaveLength(2)

  zombie.spawnT = 0
  view.update(3, [zombie])
  expect(box.position.length()).toBeCloseTo(0)
  expect(view.effects.group.children).toHaveLength(1)
  view.dispose()
})

it("casts a shadow as the quality says, the zombies shown and those to come", async () => {
  let release: (gltf: GltfResource) => void = () => {}
  const slow = new Promise<GltfResource>((resolve) => {
    release = resolve
  })
  const models = createStubModelSource((id) => (kindOf(id) === "zombie-slow" ? slow : Promise.resolve(model())))
  const view = new EnemyView({
    heightAt: () => 0,
    models,
  })
  const squad = [
    spawned(0, NEAR),
    spawned(1, NEAR, "zombie-slow"),
  ]
  view.update(DT, squad, 0, viewer)
  await settled()
  view.update(DT, squad, 0, viewer)

  const shadowsOf = (index: number) => meshesOf(shown(view)[index]!).map((mesh) => mesh.castShadow)
  // The highest quality until told otherwise; the box of the one still waiting never casts one.
  expect(shadowsOf(0)).toEqual([true, true])
  expect(shadowsOf(1)).toEqual([false, false])

  view.setQuality(QUALITY.medium)
  expect(shadowsOf(0)).toEqual([false, false])

  // A model that comes after follows the quality it comes into, and so does a zombie that comes then.
  release(model())
  await settled()
  view.update(DT, [...squad, spawned(2, NEAR)], 0, viewer)
  expect(shadowsOf(1)).toEqual([false, false])
  expect(shadowsOf(2)).toEqual([false, false])

  view.setQuality(QUALITY.high)

  for (let index = 0; index < 3; index += 1) expect(shadowsOf(index)).toEqual([true, true])

  // Culling is on: no model is skinned, the bounds of a mesh follow its pose.
  for (const group of shown(view)) {
    for (const mesh of meshesOf(group)) expect(mesh.frustumCulled).toBe(true)
  }

  view.dispose()
})

it("lets the clips of the zombies follow less often far from the player, each on its own frames", async () => {
  const view = new EnemyView({
    heightAt: () => 0,
    models: createStubModelSource(() => Promise.resolve(model())),
  })
  const squad = [0, 1, 2, 3].map((id) => spawned(id, FAR))
  view.update(DT, squad, 0, viewer)
  await settled()

  // The frame the clips start, every zombie follows: the first frame is never skipped.
  expect(moved(view, "x", () => view.update(DT, squad, 0, viewer))).toEqual([true, true, true, true])

  // Past the near band: half of them a frame, and the other half the frame after.
  const first = moved(view, "x", () => view.update(DT, squad, 0, viewer))
  const second = moved(view, "x", () => view.update(DT, squad, 0, viewer))
  expect(first.filter(Boolean)).toHaveLength(2)
  expect(second).toEqual(first.map((followed) => !followed))

  // Near the player, every frame counts again.
  for (const enemy of squad) enemy.position.x = NEAR

  expect(moved(view, "x", () => view.update(DT, squad, 0, viewer))).toEqual([true, true, true, true])

  // Past the farthest band, a quarter of them a frame: all four over four frames, never together.
  for (const enemy of squad) enemy.position.x = VERY_FAR

  const overFour = [0, 1, 2, 3].map(() => moved(view, "x", () => view.update(DT, squad, 0, viewer)))
  expect(overFour.map((followed) => followed.filter(Boolean).length)).toEqual([1, 1, 1, 1])
  expect(overFour.flat().filter(Boolean)).toHaveLength(4)

  // Without the player's position, nothing is skipped.
  expect(moved(view, "x", () => view.update(DT, squad, 0))).toEqual([true, true, true, true])

  // A corpse follows at the cadence of the living: it falls the frame it dies, wherever it lies.
  for (const enemy of squad) enemy.alive = false

  expect(moved(view, "y", () => view.update(DT, [], 0, viewer))).toEqual([true, true, true, true])
  const corpse = [0, 1, 2, 3].map(() => moved(view, "y", () => view.update(DT, [], 0, viewer)))
  expect(corpse.map((followed) => followed.filter(Boolean).length)).toEqual([1, 1, 1, 1])

  view.dispose()
})

it("follows the animation the quality sets, as soon as it is told", async () => {
  const view = new EnemyView({
    heightAt: () => 0,
    models: createStubModelSource(() => Promise.resolve(model())),
  })
  const squad = [0, 1, 2, 3].map((id) => spawned(id, PAST_LOW))
  view.update(DT, squad, 0, viewer)
  await settled()
  view.update(DT, squad, 0, viewer)

  const half = moved(view, "x", () => view.update(DT, squad, 0, viewer))
  expect(half.filter(Boolean)).toHaveLength(2)

  // The low tier updates every sixth frame from there: each of the four once in six frames.
  view.setQuality(QUALITY.low)
  const overSix = [0, 1, 2, 3, 4, 5].map(() => moved(view, "x", () => view.update(DT, squad, 0, viewer)))
  expect(overSix.flat().filter(Boolean)).toHaveLength(4)

  view.dispose()
})

it("loads and joins the kinds of the next wave before any of them shows up", async () => {
  const warned = vi.spyOn(console, "warn").mockImplementation(() => {})
  let release: (gltf: GltfResource) => void = () => {}
  const slow = new Promise<GltfResource>((resolve) => {
    release = resolve
  })
  const load = vi.fn((id: string) => {
    const kind = kindOf(id)

    if (kind === "zombie-lost") return Promise.reject(new Error("404"))
    if (kind === "zombie-slow") return slow

    return Promise.resolve(model())
  })
  const view = new EnemyView({
    heightAt: () => 0,
    models: createStubModelSource(load),
  })
  const asked = () => load.mock.calls.map(([id]) => kindOf(id))

  await view.preload(["zombie-a", "zombie-b", "zombie-a"])
  expect(asked()).toEqual(["zombie-a", "zombie-b"])
  expect(shown(view)).toHaveLength(0)

  // The first of a kind to show up finds its model, joined already: the two cubes of its body are one mesh, the head the clip moves stays; and asks for nothing.
  const quick = spawned(0, NEAR, "zombie-a")
  view.update(DT, [quick], 0, viewer)
  await settled()
  expect(heads(view)).toHaveLength(1)
  expect(meshesOf(shown(view)[0]!)).toHaveLength(2)
  expect(asked()).toEqual(["zombie-a", "zombie-b"])
  await view.preload(["zombie-a", "zombie-b"])
  expect(asked()).toEqual(["zombie-a", "zombie-b"])

  // A zombie already waiting for its model shares the load of the preload.
  const waiting = spawned(1, NEAR, "zombie-slow")
  view.update(DT, [quick, waiting], 0, viewer)
  const preloading = view.preload(["zombie-slow"])
  expect(asked()).toEqual(["zombie-a", "zombie-b", "zombie-slow"])
  release(model())
  await preloading
  view.update(DT, [quick, waiting], 0, viewer)
  expect(heads(view)).toHaveLength(2)

  // One that fails keeps its boxes, and is not asked for again: in a fight as in a break.
  await view.preload(["zombie-lost"])
  expect(warned).toHaveBeenCalledTimes(1)
  const lost = spawned(2, NEAR, "zombie-lost")
  view.update(DT, [quick, waiting, lost], 0, viewer)
  await settled()
  await view.preload(["zombie-lost"])
  view.update(DT, [quick, waiting, lost], 0, viewer)
  expect(heads(view)).toHaveLength(2)
  expect(shown(view)[2]!.children[0]!.children[0]!.children).toHaveLength(2)
  expect(asked()).toEqual(["zombie-a", "zombie-b", "zombie-slow", "zombie-lost"])

  warned.mockRestore()
  view.dispose()
})

it("preloads nothing without a browser", async () => {
  const view = new EnemyView({
    heightAt: () => 0,
  })

  await expect(view.preload([KIND])).resolves.toBeUndefined()
  view.dispose()
})
