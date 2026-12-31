import * as THREE from "three"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

// No image loader in Node: every skin file loads as a texture that remembers its file.
vi.mock("three", async (original) => {
  const actual = await original<typeof import("three")>()
  return {
    ...actual,
    TextureLoader: class {
      loadAsync(url: string) {
        return Promise.resolve(new actual.Texture(url))
      }
    },
  }
})

import { DROP } from "@/game/data/drop"
import { COMMON_SKIN, skinFile, skinsOf } from "@/game/data/skins"
import { WARDROBE_COLLECTIONS, WARDROBE_SLOTS, type SoldierLook } from "@/game/data/wardrobe"
import { DropSystem } from "@/game/systems/drop/drop-system"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import { DropView, type DropActor } from "@/game/render/drop-view"
import { QUALITY } from "@/game/render/quality"

let pipeline: Awaited<ReturnType<typeof createTestModelFactory>>

beforeAll(async () => {
  pipeline = await createTestModelFactory()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

const [KINGDOM, GENDARMERIE] = WARDROBE_COLLECTIONS
const PISTOL_SKIN = skinsOf("pistol").find((skin) => skin.id !== COMMON_SKIN)!.id
const WORN = skinFile("pistol", PISTOL_SKIN)
const LOCAL = 0
const GUEST = 1
/** The models of the arrival take their time, the first time. */
const MINUTE = 60_000

/** The first outfit of a collection, each piece in its slot. */
const outfitOf = (collection: (typeof WARDROBE_COLLECTIONS)[number]): SoldierLook =>
  Object.fromEntries(WARDROBE_SLOTS.map((slot) => [slot, collection.pieces.find(({ slot: of }) => of === slot)!.id]))

/** The pieces hung on the models of the arrival, whatever their bone. */
const wornOn = (object: THREE.Object3D) => {
  const pieces = new Set<string>()
  object.traverse(({ name }) => {
    if (name.includes("__")) pieces.add(name.split("__")[0]!)
  })
  return pieces
}

/** The meshes of the arrival painted with a skin of the sidearm. */
const skinnedSidearms = (object: THREE.Object3D) => {
  const meshes: THREE.Mesh[] = []
  object.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (mesh.isMesh && String((mesh.material as THREE.MeshStandardMaterial).map?.source.data) === WORN) meshes.push(mesh)
  })
  return meshes
}

const actors = (local: SoldierLook, guest: SoldierLook, localSkins?: DropActor["skins"]): DropActor[] => [
  {
    id: LOCAL,
    position: { x: 0, y: 0, z: 0 },
    look: local,
    skins: localSkins,
  },
  {
    id: GUEST,
    position: { x: 3, y: 0, z: 3 },
    look: guest,
    skins: { pistol: PISTOL_SKIN },
  },
]

describe("the arrival", () => {
  /** Plays the arrival frame by frame until `done` holds: a rig is dressed on the frame after it loaded. */
  const playUntil = async (view: DropView, squad: DropActor[], camera: THREE.PerspectiveCamera, done: () => void, firstPerson = true) => {
    await vi.waitFor(
      () => {
        view.update(0.016, squad, { yaw: 0, pitch: 0 }, camera, firstPerson)
        done()
      },
      { timeout: 20_000 },
    )
  }

  const arrival = async () => {
    const system = new DropSystem({
      mode: "online",
      seed: "kingdom",
      localId: LOCAL,
      skippable: false,
      zone: { x: 0, y: 0, z: 0 },
    })
    system.add(GUEST)
    const view = new DropView({
      modelFactory: pipeline.modelFactory,
      system,
      heightAt: () => 0,
    })
    await view.load()
    return {
      view,
      system,
      camera: new THREE.PerspectiveCamera(),
    }
  }

  it(
    "dresses every jumper with the look of its player",
    async () => {
      const { view, camera } = await arrival()

      const localLook = outfitOf(KINGDOM!)
      const guestLook = outfitOf(GENDARMERIE!)

      await playUntil(view, actors(localLook, guestLook), camera, () => {
        expect(wornOn(view.group)).toEqual(new Set([...Object.values(localLook), ...Object.values(guestLook)]))
      })

      // A player who changed in the wardrobe is seen with the new look.
      const changed = { ...guestLook, helmet: KINGDOM!.pieces.find(({ slot }) => slot === "helmet")!.id }
      await playUntil(view, actors(localLook, changed), camera, () => {
        expect(wornOn(view.group)).toEqual(new Set([...Object.values(localLook), ...Object.values(changed)]))
      })

      view.dispose()
    },
    MINUTE,
  )

  it(
    "puts the skin of the sidearm in the hand of those who wear it, and of them alone",
    async () => {
      const { view, camera } = await arrival()

      const look = outfitOf(KINGDOM!)

      await playUntil(view, actors(look, look), camera, () => {
        expect(wornOn(view.group)).toEqual(new Set(Object.values(look)))
        expect(skinnedSidearms(view.group).length).toBeGreaterThan(0)
      })
      const guestAlone = skinnedSidearms(view.group).length

      // The local player wears it too: one more sidearm painted, the crew keeps the base look.
      await playUntil(view, actors(look, look, { pistol: PISTOL_SKIN }), camera, () => {
        expect(skinnedSidearms(view.group).length).toBe(guestAlone * 2)
      })

      view.dispose()
    },
    MINUTE,
  )

  it(
    "shows the local player their outfit under the canopy, from the eyes or from behind",
    async () => {
      const { view, system, camera } = await arrival()
      // The crew wears the kingdom: the local player is told by the other collection.
      const localLook = outfitOf(GENDARMERIE!)
      const guestLook = outfitOf(KINGDOM!)

      system.time = system.opening + DROP.online.green + 0.1
      expect(system.stand(LOCAL)).toBe(true)
      system.time += DROP.standUp
      expect(system.jump(LOCAL)).toBe(true)
      system.time += DROP.standUp + DROP.jumpExit + DROP.freefall + 1
      expect(system.stage(LOCAL).stage).toBe("canopy")

      /** The first node hung for a piece of the look. */
      const pieceOf = (root: THREE.Object3D, id: string) => {
        let found: THREE.Object3D | null = null
        root.traverse((node) => {
          if (!found && node.name.startsWith(id)) found = node
        })
        return found!
      }
      /** The rig of the local player, found by a piece of their outfit. */
      const rig = () => {
        let node = pieceOf(view.group, localLook.top!).parent!

        while (node.parent!.parent !== view.group) node = node.parent!

        return node
      }
      const lines = () => {
        const parts: THREE.Object3D[] = []
        rig().traverse((part) => {
          if (/^(lines$|riser_)/.test(part.name)) parts.push(part)
        })
        return parts
      }
      const squad = actors(localLook, guestLook)

      // Through the eyes: the body and its outfit, no head, no lines across the view.
      await playUntil(view, squad, camera, () => {
        expect(wornOn(view.group)).toEqual(new Set([...Object.values(localLook), ...Object.values(guestLook)]))
      })
      view.update(0.016, squad, { yaw: 0, pitch: 0 }, camera, true)
      const eye = camera.position.clone()
      const head = rig().getObjectByName("head")!

      expect(head.visible).toBe(false)
      expect(pieceOf(rig(), localLook.top!).visible).toBe(true)
      expect(camera.position.distanceTo(head.getWorldPosition(new THREE.Vector3()))).toBeLessThan(0.6)
      expect(lines().length).toBeGreaterThan(0)
      expect(lines().every((part) => !part.visible)).toBe(true)

      // Third person: behind the soldier, whole, hanging from their lines.
      view.update(0.016, squad, { yaw: 0, pitch: 0 }, camera, false)

      expect(head.visible).toBe(true)
      expect(lines().every((part) => part.visible)).toBe(true)
      expect(camera.position.distanceTo(eye)).toBeGreaterThan(3)

      view.dispose()
    },
    MINUTE,
  )

  it(
    "shows its lights from the start, dark, and its models once they came",
    async () => {
      const system = new DropSystem({
        mode: "online",
        seed: "kingdom",
        localId: LOCAL,
        skippable: false,
        zone: { x: 0, y: 0, z: 0 },
      })
      const view = new DropView({
        modelFactory: pipeline.modelFactory,
        system,
        heightAt: () => 0,
      })
      /** The lamp, the fill, then the glow, as they stand in the scene. */
      const lights = () => {
        const found: THREE.PointLight[] = []
        view.group.traverse((node) => {
          if (node instanceof THREE.PointLight) found.push(node)
        })
        return found
      }
      const strengths = () => lights().map((light) => light.intensity)
      const squad: DropActor[] = [
        {
          id: LOCAL,
          position: { x: 0, y: 0, z: 0 },
        },
        {
          id: GUEST,
          position: { x: 3, y: 0, z: 3 },
        },
      ]
      const camera = new THREE.PerspectiveCamera()
      const play = (secondsAfterBoarding: number) => {
        system.time = system.opening + secondsAfterBoarding
        view.update(0.016, squad, { yaw: 0, pitch: 0 }, camera, false)
      }

      // The models are on their way: the view and its lights are in the scene, dark.
      expect(view.group.visible).toBe(true)
      expect(lights()).toHaveLength(3)
      expect(strengths()).toEqual([0, 0, 0])

      const loaded = view.load()
      expect(view.loaded).toBe(false)
      await loaded
      expect(view.loaded).toBe(true)

      play(-1)
      expect(strengths()).toEqual([0, 0, 0])

      play(1)
      expect(strengths()).toEqual([6, 2.2, 0])

      play(16)
      expect(strengths().slice(0, 2)).toEqual([6, 2.2])
      expect(lights()[2]!.intensity).toBeGreaterThan(0)

      // Everyone is down: the cabin goes dark, the flare stays to light the ground.
      view.clear()
      expect(strengths().slice(0, 2)).toEqual([0, 0])
      expect(lights()[2]!.intensity).toBeGreaterThan(0)
      expect(lights().every((light) => light.visible)).toBe(true)

      view.setQuality(QUALITY.medium)
      expect(lights()).toHaveLength(0)
      view.dispose()
    },
    MINUTE,
  )
})
