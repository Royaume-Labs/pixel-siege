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

/** The M4A1 redone with a magazine part and two attachments, as the tool writes the catalogue. */
vi.mock("@/game/data/attachment-models.json", () => ({
  default: {
    palette: { steel: "#393b47", brass: "#dcac3d", wood: "#a34e1b" },
    weapons: {
      m4a1: {
        parts: {
          magazine: {
            at: [0, 0.028, 0],
            turn: [0, 0, 0, 1],
            on: "mag",
            mount: "magazine",
          },
        },
        attachments: {
          compensator: {
            at: [0, 0.1375, -0.75],
            turn: [0, 0, 0, 1],
            on: "weapon",
            hides: [],
          },
          "extended-magazine": {
            at: [0, 0.028, 0],
            on: "mag",
            hides: ["magazine"],
          },
        },
      },
      // The AK-47 with its cap and its barrel; the Remington 870 with its barrel alone: a barrel says where the muzzle then stands.
      ak47: {
        parts: {
          muzzle: {
            at: [0, 0.146875, -0.7125],
            turn: [0, 0, 0, 1],
            on: "weapon",
            mount: "muzzle",
          },
          barrel: {
            at: [0, 0.146875, -0.45],
            turn: [0, 0, 0, 1],
            on: "weapon",
            mount: "barrel",
          },
        },
        attachments: {
          "long-barrel": {
            at: [0, 0.146875, -0.45],
            turn: [0, 0, 0, 1],
            on: "weapon",
            hides: ["barrel"],
            muzzle: {
              at: [0, 0.146875, -0.804375],
            },
          },
          suppressor: {
            at: [0, 0.146875, -0.7125],
            turn: [0, 0, 0, 1],
            on: "weapon",
            hides: ["muzzle"],
          },
        },
      },
      remington870: {
        parts: {
          barrel: {
            at: [0, 0.15625, -0.2125],
            turn: [0, 0, 0, 1],
            on: "weapon",
            mount: "barrel",
          },
        },
        attachments: {
          "short-barrel": {
            at: [0, 0.15625, -0.2125],
            turn: [0, 0, 0, 1],
            on: "weapon",
            hides: ["barrel"],
            muzzle: {
              at: [0, 0.15625, -0.589375],
            },
          },
        },
      },
    },
  },
}))

import { armAssetId } from "@/game/data/kingdom-arms"
import { heldWeapon } from "@/game/render/arm-weapon"
import { composeWeapon, deviceOf, partNode, tableFromPixels, tinted, type Table } from "@/game/render/attachment-view"
import { createTestModelFactory } from "@/game/render/model-test-helper"

let pipeline: Awaited<ReturnType<typeof createTestModelFactory>>

beforeAll(async () => {
  pipeline = await createTestModelFactory()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

const RIFLE = "rifle"

/** A source of models that hangs a named group for each part and attachment, a box 0.04 wide on the left and 0.3 long, and remembers what it was asked and what was freed. */
const FAKE_BOX = new THREE.BoxGeometry(0.04, 0.04, 0.3).translate(-0.02, 0, 0)

function fakeModels() {
  const made: string[] = []
  const freed: string[] = []
  const create = async (id: string) => {
    made.push(id)
    const object = new THREE.Group()
    object.name = id
    object.add(new THREE.Mesh(FAKE_BOX))
    return {
      id,
      object,
      animations: [],
      disposed: false,
      dispose: () => (freed.push(id), object.removeFromParent()),
    }
  }
  return { made, freed, create }
}

const hex = (colour: string) => [1, 3, 5].map((at) => Number.parseInt(colour.slice(at, at + 2), 16))

describe("a weapon redone with its parts", () => {
  it("draws the parts of its base on their bones when nothing hides them, dressed as the base is, and frees them", async () => {
    const weapon = (await pipeline.modelFactory.create(armAssetId(RIFLE)!)).object
    const models = fakeModels()
    const dressed: string[] = []
    const copy = new THREE.MeshBasicMaterial()

    const mounted = await composeWeapon(weapon, RIFLE, {}, models, {
      dress: async (part) => (dressed.push(part.name), [copy]),
    })

    expect(models.made).toEqual(["PART_M4A1_MAGAZINE"])
    expect(mounted.objects).toHaveLength(1)
    const part = weapon.getObjectByName("mag")!.getObjectByName("PART_M4A1_MAGAZINE")!
    expect(part).toBeTruthy()
    expect(part.position.toArray()).toEqual([0, 0.028, 0])
    // Marked with its mount: a showcase aims at what hangs for the mount it zooms on.
    expect(part.userData.mount).toBe("magazine")
    expect(dressed).toEqual(["PART_M4A1_MAGAZINE"])

    mounted.dispose()
    expect(models.freed).toEqual(["PART_M4A1_MAGAZINE"])
    expect(part.parent).toBeNull()
    weapon.removeFromParent()
  })

  it("hides the part an attachment replaces, and hangs the attachments made for it where the catalogue has them", async () => {
    const weapon = (await pipeline.modelFactory.create(armAssetId(RIFLE)!)).object
    const models = fakeModels()

    const mounted = await composeWeapon(weapon, RIFLE, { magazine: "extended-magazine", muzzle: "compensator", sight: "scope-x2" }, models)

    // The magazine part gives way to the extension; the muzzle takes its compensator on the weapon; a sight the M4A1 was never made for hangs nothing.
    expect(models.made).toEqual(["ATTACHMENT_M4A1_EXTENDED_MAGAZINE", "ATTACHMENT_M4A1_COMPENSATOR"])
    expect(weapon.getObjectByName("mag")!.getObjectByName("ATTACHMENT_M4A1_EXTENDED_MAGAZINE")).toBeTruthy()
    expect(weapon.getObjectByName("weapon")!.getObjectByName("ATTACHMENT_M4A1_COMPENSATOR")!.position.toArray()).toEqual([0, 0.1375, -0.75])
    expect(weapon.getObjectByName("PART_M4A1_MAGAZINE")).toBeUndefined()

    mounted.dispose()
    expect(models.freed).toHaveLength(2)
    weapon.removeFromParent()
  })

  it("is worn by the holder with the weapon, and goes with it", async () => {
    const models = fakeModels()
    const held = (await heldWeapon(
      RIFLE,
      {
        create: (id, options) => (id === armAssetId(RIFLE) ? pipeline.modelFactory.create(id, options) : models.create(id)),
      },
      undefined,
      { muzzle: "compensator" },
    ))!

    expect(held.object.getObjectByName("ATTACHMENT_M4A1_COMPENSATOR")).toBeTruthy()
    expect(held.object.getObjectByName("PART_M4A1_MAGAZINE")).toBeTruthy()
    held.dispose()
    expect(held.object.getObjectByName("ATTACHMENT_M4A1_COMPENSATOR")).toBeUndefined()
    expect(models.freed).toEqual(["PART_M4A1_MAGAZINE", "ATTACHMENT_M4A1_COMPENSATOR"])
  })

  it("draws nothing for a weapon whose model is whole", async () => {
    const sniper = (await pipeline.modelFactory.create(armAssetId("sniper")!)).object
    const models = fakeModels()

    const mounted = await composeWeapon(sniper, "sniper", { muzzle: "compensator" }, models)

    expect(models.made).toEqual([])
    expect(mounted.objects).toEqual([])
    sniper.removeFromParent()
  })

  it("carries the muzzle with a barrel mounted: the piece on the muzzle takes the place the barrel says, and the point the shots leave from follows", async () => {
    const ak = "heavy-assault-rifle"
    const models = fakeModels()
    const rifle = (await pipeline.modelFactory.create(armAssetId(ak)!)).object
    const point = rifle.getObjectByName("muzzle_point")!
    const before = point.position.toArray()

    // The long barrel's plane, [0, 2.35, -12.87] in Blockbench units, against the cap's own [0, 2.35, -11.4]: the cap goes a block and a half forward, the point with it.
    const mounted = await composeWeapon(rifle, ak, { barrel: "long-barrel" }, models)

    expect(rifle.getObjectByName("PART_AK47_BARREL")).toBeUndefined()
    expect(rifle.getObjectByName("PART_AK47_MUZZLE")!.position.toArray()).toEqual([0, 0.146875, -0.804375])
    expect(point.position.x).toBe(before[0])
    expect(point.position.y).toBe(before[1])
    expect(point.position.z).toBeCloseTo(before[2]! - 0.091875, 6)
    mounted.dispose()

    // A device on the muzzle follows the barrel as the cap does.
    const silenced = (await pipeline.modelFactory.create(armAssetId(ak)!)).object
    const worn = await composeWeapon(silenced, ak, { barrel: "long-barrel", muzzle: "suppressor" }, models)

    expect(silenced.getObjectByName("PART_AK47_MUZZLE")).toBeUndefined()
    expect(silenced.getObjectByName("ATTACHMENT_AK47_SUPPRESSOR")!.position.toArray()).toEqual([0, 0.146875, -0.804375])
    worn.dispose()
    silenced.removeFromParent()

    // A barrel that wears no cap: the point stands at the plane of the barrel mounted.
    const pump = (await pipeline.modelFactory.create(armAssetId("shotgun")!)).object
    const shots = pump.getObjectByName("muzzle_point")!
    const short = await composeWeapon(pump, "shotgun", { barrel: "short-barrel" }, models)

    expect(shots.position.x).toBe(0)
    expect(shots.position.y).toBe(0.15625)
    expect(shots.position.z).toBeCloseTo(-0.589375, 6)
    short.dispose()
    pump.removeFromParent()
    rifle.removeFromParent()
  })

  it("gives each attachment hung a node where its device looks out of, the middle of its front face, and names it to the views", async () => {
    const rifle = (await pipeline.modelFactory.create(armAssetId(RIFLE)!)).object
    const mounted = await composeWeapon(rifle, RIFLE, { magazine: "extended-magazine" }, fakeModels())

    // The fake attachment is a box 0.04 wide on the left, 0.3 long: its device is the middle of its front face.
    const device = deviceOf(rifle, "m4a1", "extended-magazine")!
    expect(device.position.x).toBeCloseTo(-0.02, 5)
    expect(device.position.y).toBeCloseTo(0, 5)
    expect(device.position.z).toBeCloseTo(-0.15, 5)
    expect(deviceOf(rifle, "m4a1", "laser")).toBeNull()
    expect(partNode(rifle, "m4a1", "muzzle")!.name).toBe("muzzle_point")
    expect(partNode(rifle, "m4a1", "laser")).toBeUndefined()

    mounted.dispose()
    rifle.removeFromParent()
  })
})

describe("the table of a skin", () => {
  it("is read off the pixels of the base and of the skin: a colour takes what the skin makes of it most often", () => {
    const steel = hex("#393b47")
    const wood = hex("#a34e1b")
    const gold = hex("#dcac3d")
    const red = hex("#bf2d34")
    const base = new Uint8Array([...steel, 255, ...steel, 255, ...steel, 255, ...wood, 255, ...red, 255])
    const worn = new Uint8Array([...gold, 255, ...gold, 255, ...red, 255, ...gold, 255, ...red, 255])

    const table = tableFromPixels(base, worn, ["#393b47", "#a34e1b", "#bf2d34", "#25262e"])

    expect(table.get("#393b47")).toBe("#dcac3d")
    expect(table.get("#a34e1b")).toBe("#dcac3d")
    // Red stays red: the skin keeps it.
    expect(table.get("#bf2d34")).toBe("#bf2d34")
    // A colour the base never shows takes the lot of the nearest colour it shows: the black of steel, near the steel.
    expect(table.get("#25262e")).toBe("#dcac3d")
  })

  it("recolours the pixels of an attachment where the table names their colour, and keeps the others and the transparency", () => {
    const steel = hex("#393b47")
    const brass = hex("#dcac3d")
    const off = [1, 2, 3]
    const table: Table = new Map([["#393b47", "#ff0000"]])
    const pixels = new Uint8Array([...steel, 255, ...brass, 255, ...off, 255, ...steel, 0])

    const painted = tinted(pixels, table)

    expect([...painted.slice(0, 4)]).toEqual([255, 0, 0, 255])
    expect([...painted.slice(4, 8)]).toEqual([...brass, 255])
    expect([...painted.slice(8, 12)]).toEqual([...off, 255])
    expect([...painted.slice(12, 16)]).toEqual([...steel, 0])
    expect([...pixels.slice(0, 4)]).toEqual([...steel, 255])
  })
})
