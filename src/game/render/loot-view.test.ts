import { existsSync, readFileSync, readdirSync } from "node:fs"
import * as THREE from "three"
import { describe, expect, it } from "vitest"
import { LOOT_CONTAINERS } from "@/game/data/loot-containers"
import { CHEST_SHAPE, CHEST_STYLES, chestModel, chestStyle, ITEM_MODELS, type ChestStyle } from "@/game/data/loot-models"
import { glow, GLOW, LootView } from "@/game/render/loot-view"

const FOLDER = "public/assets/models/loot/"
const SOURCES = "art/loot/chests"

const chest = (state: string, type = "ammo", style: ChestStyle = "ordinary") => ({
  id: 2,
  x: 0,
  z: 0,
  style,
  content: { type, weaponId: "rifle" },
  container: { state, definition: LOOT_CONTAINERS.chest },
})

const viewer = { x: 0, z: 0 }
const nothing = {
  pickups: [],
  chests: [],
}

/** What a loaded chest of the owner looks like to the view: a `lid` over a `body`, its clips. */
const loadedChest = () => {
  const lid = new THREE.Group()
  lid.name = "lid"
  const body = new THREE.Group()
  body.name = "body"
  body.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()))
  const scene = new THREE.Group()
  scene.add(lid, body)
  const clip = (name: string, keys: number[], values: number[]) =>
    new THREE.AnimationClip(name, keys[keys.length - 1]!, [new THREE.QuaternionKeyframeTrack("lid.quaternion", keys, values)])
  const open = [0.6, 0, 0, 0.8]
  const animations = [
    clip("opening", [0, 0.9], [0, 0, 0, 1, ...open]),
    clip("open", [0, 0.1], [...open, ...open]),
  ]

  return { scene, animations }
}

/** The crates the shop sells, the light of the seam under their lid. */
const CRATES: ChestStyle[] = ["kingdom", "noble", "royal"]

/** A chest of the owner with the glow of a crate under its body, as the importer writes it: a material that glows. */
const loadedCrate = () => {
  const chest = loadedChest()
  const glow = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), new THREE.MeshStandardMaterial({ emissive: 0xffffff, emissiveIntensity: 3 }))

  glow.name = "glow"
  chest.scene.getObjectByName("body")!.add(glow)
  return chest
}

/** The view once the model it asked for is in. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

const lidOf = (view: LootView) => view.group.getObjectByName("lid")!

describe("loot models", () => {
  it("have their file and source", () => {
    expect(CHEST_STYLES).toHaveLength(7)

    for (const style of CHEST_STYLES) {
      expect(existsSync(`${FOLDER}${chestModel(style)}.glb`), style).toBe(true)
    }

    for (const name of Object.values(ITEM_MODELS)) {
      expect(existsSync(`${FOLDER}${name}.glb`), name).toBe(true)
      expect(existsSync(`art/loot/${name}.bbmodel`), name).toBe(true)
    }

    // One folder per chest under `art/`, named as its model, with the Blockbench file and its texture.
    const folders = readdirSync(SOURCES, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map(({ name }) => name)
    expect(folders.sort()).toEqual(CHEST_STYLES.map(chestModel).sort())

    for (const name of folders) {
      expect(existsSync(`${SOURCES}/${name}/${name}.bbmodel`), name).toBe(true)
      expect(existsSync(`${SOURCES}/${name}/${name}.png`), name).toBe(true)
      expect(JSON.parse(readFileSync(`${SOURCES}/${name}/${name}.bbmodel`, "utf8")).name, name).toBe(name)
    }
  })

  it("give every chest the clips the view plays and a lid to turn", () => {
    for (const style of CHEST_STYLES) {
      const glb = readFileSync(`${FOLDER}${chestModel(style)}.glb`)
      const json = glb.toString("utf8", 20, 20 + glb.readUInt32LE(12))
      const { animations, nodes } = JSON.parse(json) as {
        animations: { name: string }[]
        nodes: { name: string }[]
      }
      const names = animations.map(({ name }) => name)

      // Nothing of the French of the delivery is left in the model.
      expect(json, style).toMatch(/^[ -~]*$/)
      expect(names.slice(0, 2), style).toEqual(["opening", "open"])
      expect(
        names.filter((name) => name !== "opening" && name !== "open" && name !== "idle"),
        style,
      ).toEqual([])
      expect(
        nodes.some(({ name }) => name === "lid"),
        style,
      ).toBe(true)
      // The model is measured by the importer: its pivot stands above its lowest point.
      expect(CHEST_SHAPE[style].base, style).toBeGreaterThan(0.6)
      expect(CHEST_SHAPE[style].halfX, style).toBeGreaterThan(0.7)
    }
  })

  it("keep the glow of a crate as a node of its own over a material that glows past its texture", () => {
    for (const style of CHEST_STYLES) {
      const glb = readFileSync(`${FOLDER}${chestModel(style)}.glb`)
      const json = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12))) as {
        extensionsUsed?: string[]
        nodes: {
          name: string
          mesh?: number
          children?: number[]
        }[]
        meshes: { primitives: { material: number }[] }[]
        materials: {
          name: string
          emissiveFactor?: number[]
          extensions?: Record<string, { emissiveStrength?: number }>
        }[]
      }
      const glow = json.nodes.find(({ name }) => name === GLOW)

      // A chest of the map has none, and the materials of the pieces alone.
      if (!CRATES.includes(style)) {
        expect(glow, style).toBeUndefined()
        expect(
          json.materials.map(({ name }) => name),
          style,
        ).toEqual(["solid", "glow", "ghost"])
        expect(json.extensionsUsed, style).toBeUndefined()
        continue
      }

      // Under the body, where the lid turns without it: a mesh of its own, the last material, the one that glows.
      expect(json.nodes[json.nodes.findIndex(({ name }) => name === "body")]!.children, style).toContain(json.nodes.indexOf(glow!))
      expect(glow!.mesh, style).toBeDefined()
      const light = json.materials[json.meshes[glow!.mesh!]!.primitives[0]!.material!]!

      expect(light.name, style).toBe("seam")
      expect(light.emissiveFactor, style).toEqual([1, 1, 1])
      expect(light.extensions!.KHR_materials_emissive_strength!.emissiveStrength, style).toBeGreaterThan(1)
      expect(json.extensionsUsed, style).toEqual(["KHR_materials_emissive_strength"])
    }
  })

  it("name the style of a chest from whatever a checkpoint or a session row held", () => {
    expect(chestStyle("military")).toBe("military")
    expect(chestStyle("medical")).toBe("supply")
    expect(chestStyle("farm")).toBe("ordinary")
    expect(chestStyle(undefined)).toBe("ordinary")
    expect(chestStyle("something-else")).toBe("ordinary")
    expect(CHEST_STYLES).toContain(chestStyle("home"))
    // A crate of the shop never comes back on the map, whatever named it.
    for (const style of [...CRATES, "shop", "bank"]) expect(chestStyle(style), style).toBe("ordinary")
  })
})

describe("LootView", () => {
  it("shows each object and removes what is gone", () => {
    const view = new LootView({
      heightAt: () => 2,
    })
    const pickups = [{ id: 1, kind: "ammo", x: 0, y: 3, z: 0 }]
    view.update(
      0,
      {
        pickups,
        chests: [chest("closed")],
      },
      viewer,
    )
    expect(view.group.children).toHaveLength(2)

    view.update(
      0,
      {
        pickups: [],
        chests: [chest("open")],
      },
      viewer,
    )
    // The chest and, at its slot, what it holds.
    expect(view.group.children).toHaveLength(2)
    expect(view.group.children[1]!.position.y).toBeCloseTo(2 + LOOT_CONTAINERS.chest.slots[0]!.y)

    view.update(0, nothing, viewer)
    expect(view.group.children).toHaveLength(0)
  })

  it("rests a chest on its base, over the lowest ground under its corners", () => {
    // A slope rising towards -z, like the ramp of the castle.
    const view = new LootView({
      heightAt: (x, z) => -z / 2,
    })
    const { halfZ, base } = CHEST_SHAPE.ordinary
    view.update(
      0,
      {
        pickups: [],
        chests: [chest("closed")],
      },
      viewer,
    )

    const [shown] = view.group.children
    // The pivot of the model is `base` over the lowest corner, on the downhill side; the chest stands straight.
    expect(shown!.position.y).toBeCloseTo(base - halfZ / 2)
    expect(shown!.rotation.x).toBe(0)
    // The box standing in for the model has its base on that corner's ground.
    expect(shown!.position.y + shown!.children[0]!.position.y - CHEST_SHAPE.ordinary.height / 2).toBeCloseTo(-halfZ / 2)
  })

  it("hands the weapon of an open chest to the weapons view", () => {
    const view = new LootView({
      heightAt: () => 0,
    })
    view.update(
      0,
      {
        pickups: [],
        chests: [chest("open", "weapon")],
      },
      viewer,
    )
    expect(view.weapons.map(({ runtime }) => runtime.id)).toEqual(["rifle"])
    expect(view.group.children).toHaveLength(1)
  })

  it("plays the opening on the lid, then holds it open", async () => {
    const view = new LootView({
      heightAt: () => 0,
      load: () => Promise.resolve(loadedChest()),
    })
    view.update(
      0,
      {
        pickups: [],
        chests: [chest("opening")],
      },
      viewer,
    )
    await settled()
    view.update(
      0,
      {
        pickups: [],
        chests: [chest("opening")],
      },
      viewer,
    )
    expect(lidOf(view).quaternion.x).toBeCloseTo(0)

    view.update(
      0.45,
      {
        pickups: [],
        chests: [chest("opening")],
      },
      viewer,
    )
    expect(lidOf(view).quaternion.x).toBeGreaterThan(0.2)

    // Past the end of the clip the lid stays where the clip left it, emptied or not.
    view.update(
      1,
      {
        pickups: [],
        chests: [chest("opening")],
      },
      viewer,
    )
    expect(lidOf(view).quaternion.x).toBeCloseTo(0.6)
    view.update(
      0,
      {
        pickups: [],
        chests: [chest("emptied")],
      },
      viewer,
    )
    expect(lidOf(view).quaternion.x).toBeCloseTo(0.6)
  })

  it("poses a chest already open, as a session mirrors it, and never culls one", async () => {
    const view = new LootView({
      heightAt: () => 0,
      load: () => Promise.resolve(loadedChest()),
    })
    view.update(
      0,
      {
        pickups: [],
        chests: [chest("open")],
      },
      viewer,
    )
    await settled()
    view.update(
      0,
      {
        pickups: [],
        chests: [chest("open")],
      },
      viewer,
    )

    expect(lidOf(view).quaternion.x).toBeCloseTo(0.6)
    const mesh = view.group.getObjectByName("body")!.children[0]!
    expect(mesh.frustumCulled).toBe(false)
    expect(mesh.castShadow).toBe(true)
  })

  it("lights the glow of a crate under any node of it, its own to each clone", async () => {
    const crate = loadedCrate()
    const view = new LootView({
      heightAt: () => 0,
      load: () => Promise.resolve(crate),
    })
    const chests = [
      chest("closed"),
      { ...chest("closed"), id: 3 },
    ]
    view.update(
      0,
      {
        pickups: [],
        chests,
      },
      viewer,
    )
    await settled()
    view.update(
      0,
      {
        pickups: [],
        chests,
      },
      viewer,
    )

    const light = (shown: THREE.Object3D) => (shown.getObjectByName(GLOW) as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material
    const [first, second] = view.group.children
    // Both clones hold the material of the model, at the light it keeps.
    expect(light(first!).emissiveIntensity).toBe(3)
    expect(light(second!)).toBe(light(first!))

    // Lit through the body of the second: its clone gets a material of its own, the first and the model keep theirs.
    glow(second!.getObjectByName("body")!, 1.5)
    expect(light(second!).emissiveIntensity).toBe(1.5)
    expect(light(second!)).not.toBe(light(first!))
    expect(light(first!).emissiveIntensity).toBe(3)
    expect(light(crate.scene).emissiveIntensity).toBe(3)

    // Lit again, the material stays; a node with no glow under it is left alone.
    const own = light(second!)
    glow(second!, 0)
    expect(light(second!)).toBe(own)
    expect(light(second!).emissiveIntensity).toBe(0)
    glow(first!.getObjectByName("lid")!, 4)
    expect(light(first!).emissiveIntensity).toBe(3)
  })
})
