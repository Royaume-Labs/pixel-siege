import * as THREE from "three"
import { describe, expect, it, vi } from "vitest"

import { bareArms, dressArms, dressSoldier, MOUTH, MOUTH_NAME } from "@/game/render/soldier-look"
import { ASSET_IDS } from "@/game/render/asset-registry"
import { DEFAULT_LOOK, type SoldierLook } from "@/game/data/wardrobe"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import type { ModelSource } from "@/game/render/model-factory"

function collection() {
  const object = new THREE.Group()

  for (const name of ["casque_01__head", "casque_02__head"]) {
    const node = new THREE.Object3D()
    node.name = name
    object.add(node)
  }

  return object
}

const models = {
  create: async () => ({ object: collection() }),
} as unknown as ModelSource

/** A head alone, as the soldier has it: the bone and its mesh. */
function soldier() {
  const root = new THREE.Group()
  const head = new THREE.Object3D()
  head.name = "head"
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))
  body.name = "body_head"
  head.add(body)
  root.add(head)
  return { root, head }
}

const mouths = (head: THREE.Object3D) => head.children.filter(({ name }) => name === MOUTH_NAME) as THREE.Mesh[]

describe("dressSoldier", () => {
  it("hangs the chosen piece and takes the former one off", async () => {
    const { root, head } = soldier()
    const names = () => head.children.map(({ name }) => name).filter((name) => name !== MOUTH_NAME && name !== "body_head")

    await dressSoldier(root, {}, models)
    expect(names()).toEqual(["casque_01__head"])
    const slow = dressSoldier(root, { casque: "casque_01" }, models)
    await dressSoldier(root, { casque: "casque_02" }, models)
    await slow
    expect(names()).toEqual(["casque_02__head"])
    await dressSoldier(root, { casque: "" }, models)
    expect(names()).toEqual([])
  })

  it("gives the bare face one mouth under the eyes, wherever the head goes", async () => {
    const { root, head } = soldier()
    await dressSoldier(root, { casque: "", visage: "" }, models)

    const [mouth, ...others] = mouths(head)
    expect(others).toEqual([])
    expect(mouth!.parent).toBe(head)
    expect(mouth!.position.toArray()).toEqual([MOUTH.x, MOUTH.y, MOUTH.z])
    expect(mouth!.visible).toBe(true)

    // Under the eyes (y .238 to .299), on the chin (y .019 to .1875), in front of its plane (z -.2969).
    expect(mouth!.position.y + MOUTH.height / 2).toBeLessThan(0.238)
    expect(mouth!.position.y - MOUTH.height / 2).toBeGreaterThan(0.019)
    expect(mouth!.position.z - MOUTH.depth / 2).toBeLessThan(-0.2969)

    await dressSoldier(root, { casque: "casque_02", visage: "" }, models)
    await dressSoldier(root, { casque: "", visage: "" }, models)
    expect(mouths(head)).toEqual([mouth])
    expect(head.children.map(({ name }) => name)).toEqual(["body_head", MOUTH_NAME])
  })

  it("hides the mouth under a piece that has a face of its own there", async () => {
    const { root, head } = soldier()
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.03))
    mask.name = "visage_01__head"
    mask.position.set(0, MOUTH.y, -0.32)
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5))
    cap.name = "casque_03__head"
    cap.position.y = 0.45
    const dressed = {
      create: async () => ({ object: new THREE.Group().add(mask, cap) }),
    } as unknown as ModelSource

    await dressSoldier(root, { casque: "", visage: "visage_01" }, dressed)
    expect(mouths(head)[0]!.visible).toBe(false)

    // A helmet over the eyes leaves the chin bare.
    await dressSoldier(root, { casque: "casque_03", visage: "" }, dressed)
    expect(mouths(head)[0]!.visible).toBe(true)
    expect(head.children.map(({ name }) => name)).toEqual(["body_head", MOUTH_NAME, "casque_03__head"])
  })

  it("follows a head the clips turn", async () => {
    const { root, head } = soldier()
    await dressSoldier(root, { casque: "", visage: "" }, models)
    const mouth = mouths(head)[0]!

    root.position.set(1, 2, 3)
    root.scale.setScalar(0.9)
    head.rotation.set(0.2, 1.1, 0)
    root.updateMatrixWorld(true)

    const world = mouth.getWorldPosition(new THREE.Vector3())
    expect(world.distanceTo(head.localToWorld(new THREE.Vector3(MOUTH.x, MOUTH.y, MOUTH.z)))).toBeLessThan(1e-6)
  })
})

describe("the mouth on the real soldier", () => {
  it("shows wherever the pieces of the kingdom leave the chin bare", async () => {
    const { modelFactory } = await createTestModelFactory()

    const { object } = await modelFactory.create(ASSET_IDS.PLAYER_SOLDIER!)

    const head = object.getObjectByName("head")!
    const shown = async (look: SoldierLook) => {
      await dressSoldier(object, look, modelFactory)
      const [mouth, ...others] = mouths(head)
      expect(others).toEqual([])
      expect(mouth!.position.toArray()).toEqual([MOUTH.x, MOUTH.y, MOUTH.z])
      return mouth!.visible
    }

    // The default cagoule has a band over the chin, so has the surgical mask; the heavy helmet sits above it.
    expect(await shown(DEFAULT_LOOK)).toBe(false)
    expect(await shown({ casque: "", visage: "" })).toBe(true)
    expect(await shown({ casque: "casque_01", visage: "" })).toBe(true)
    expect(await shown({ casque: "casque_06", visage: "" })).toBe(true)
    expect(await shown({ casque: "", visage: "visage_05" })).toBe(false)
    expect(await shown({ casque: "", visage: "" })).toBe(true)
  })
})

describe("dressArms", () => {
  const BONES = ["arm", "forearm", "hand", "fingers", "fingertips", "thumb"]
  /** What every soldier wearing the piece shares. */
  const SHARED = { geometry: new THREE.BoxGeometry(1, 1, 1), material: new THREE.MeshStandardMaterial() }

  /** The arms as exported, under their bones. */
  function arms() {
    const root = new THREE.Group()

    for (const side of ["left", "right"]) {
      for (const bone of BONES) {
        const joint = new THREE.Object3D()
        joint.name = `${bone}_${side}`
        const own = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial())
        own.name = `${bone}_${side}_cubes`
        joint.add(own)
        root.add(joint)
      }
    }

    return root
  }

  const models = {
    create: async () => ({
      object: new THREE.Group().add(
        ...["haut_01__arm_right", "haut_01__arm_left", "haut_01__torso", "haut_02__torso", "gants_01__hand_right", "gants_02__hand_right"].map((name) => {
          const node = new THREE.Mesh(SHARED.geometry, SHARED.material)
          node.name = name
          return node
        }),
      ),
    }),
  } as unknown as ModelSource

  const visible = (root: THREE.Object3D, bone: string) => root.getObjectByName(`${bone}_cubes`)!.visible
  const under = (root: THREE.Object3D, bone: string) => root.getObjectByName(bone)!.children.map(({ name }) => name)

  it("hangs the sleeves and gloves on the bones, over the arm as exported", async () => {
    const root = arms()

    const worn = await dressArms(root, {}, models)

    expect(worn!.map(({ name }) => name)).toEqual(["haut_01__arm_right", "haut_01__arm_left", "gants_01__hand_right"])
    expect(under(root, "arm_right")).toEqual(["arm_right_cubes", "haut_01__arm_right"])
    expect(visible(root, "arm_right")).toBe(false)
    expect(visible(root, "hand_right")).toBe(false)
    expect(visible(root, "forearm_right")).toBe(true)
    expect(visible(root, "hand_left")).toBe(true)
    expect(root.getObjectByName("torso")).toBeUndefined()
  })

  it("gives the view copies of what it changes, and frees them", async () => {
    const root = arms()
    await dressArms(root, {}, models)
    const sleeve = root.getObjectByName("haut_01__arm_right") as THREE.Mesh
    const copies = [sleeve.geometry, sleeve.material as THREE.Material]

    expect(copies).not.toContain(SHARED.geometry)
    expect(copies).not.toContain(SHARED.material)
    const freed = [...copies, SHARED.geometry, SHARED.material].map((copy) => vi.spyOn(copy, "dispose"))

    bareArms(root)

    expect(root.getObjectByName("haut_01__arm_right")).toBeUndefined()
    expect(freed.map((spy) => spy.mock.calls.length)).toEqual([1, 1, 0, 0])
    expect(visible(root, "arm_right")).toBe(true)
  })

  it("leaves the arm as exported where the look has no piece", async () => {
    const root = arms()

    await dressArms(root, { haut: "haut_02", gants: "" }, models)

    expect(under(root, "arm_right")).toEqual(["arm_right_cubes"])
    expect(visible(root, "arm_right")).toBe(true)
    expect(visible(root, "hand_right")).toBe(true)
  })

  it("drops the dressing a newer look replaced", async () => {
    const root = arms()

    const slow = dressArms(root, { gants: "gants_01" }, models)
    await dressArms(root, { gants: "gants_02" }, models)
    expect(await slow).toBeUndefined()

    expect(under(root, "hand_right")).toEqual(["hand_right_cubes", "gants_02__hand_right"])
  })
})
