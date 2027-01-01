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

import { MAIN_SLOT, SIDE_SLOT } from "@/game/components/player/weaponry"
import { EventBus } from "@/game/core/event-bus"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { COMMON_SKIN, skinFile, skinsOf } from "@/game/data/skins"
import { WARDROBE_COLLECTIONS, WARDROBE_SLOTS, type SoldierLook } from "@/game/data/wardrobe"
import { Player } from "@/game/entities/player/player"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import { SoldierView } from "@/game/render/soldier-view"

let pipeline: Awaited<ReturnType<typeof createTestModelFactory>>

beforeAll(async () => {
  pipeline = await createTestModelFactory()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

const SKINS = "/assets/textures/skins/"
const RIFLE_SKIN = skinsOf("rifle").find((skin) => skin.id !== COMMON_SKIN)!.id
const PISTOL_SKIN = skinsOf("pistol").find((skin) => skin.id !== COMMON_SKIN)!.id

/** The first outfit of a collection, each piece in its slot. */
const outfitOf = (collection: (typeof WARDROBE_COLLECTIONS)[number]): SoldierLook =>
  Object.fromEntries(WARDROBE_SLOTS.map((slot) => [slot, collection.pieces.find(({ slot: of }) => of === slot)!.id]))

/** The pieces hung on a body, whatever their bone. */
const wornOn = (root: THREE.Object3D) => {
  const pieces = new Set<string>()
  root.traverse(({ name }) => {
    if (name.includes("__")) pieces.add(name.split("__")[0]!)
  })
  return pieces
}

/** The skin files the weapon in hand is painted with. */
const filesOfHeld = (view: SoldierView) => {
  const files: string[] = []
  view.held!.object.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (mesh.isMesh) files.push(String((mesh.material as THREE.MeshStandardMaterial).map?.source.data))
  })
  return files
}

const playerWith = (...weapons: string[]) => {
  const registry = createWeaponRegistry()
  const player = new Player({ id: 2, events: new EventBus() })

  for (const weapon of weapons) player.weaponry.giveWeapon(registry, weapon)

  return { player, registry }
}

const loadedView = async (look?: SoldierLook) => {
  const view = new SoldierView({ modelFactory: pipeline.modelFactory, look })
  await view.load()
  return view
}

describe("a soldier seen by the others", () => {
  const [kingdom, gendarmerie, bots] = WARDROBE_COLLECTIONS

  it("is dressed from head to feet with the look it is given, on both of its bodies", async () => {
    const look = outfitOf(gendarmerie!)
    const view = await loadedView(look)

    for (const body of [view.firstPerson!, view.thirdPerson!]) {
      expect(wornOn(body.root)).toEqual(new Set(Object.values(look)))
    }

    view.dispose()
  })

  it("redresses when the look of its player is replaced", async () => {
    const view = await loadedView()

    const { player, registry } = playerWith("rifle")
    const body = view.thirdPerson!.root

    expect(wornOn(body)).toEqual(new Set(Object.values(outfitOf(kingdom!))))

    player.look = outfitOf(bots!)
    view.update(0.016, player)
    await vi.waitFor(() => expect(wornOn(body)).toEqual(new Set(Object.values(player.look))))
    expect(wornOn(view.firstPerson!.root)).toEqual(new Set(Object.values(player.look)))

    player.look = { ...player.look, helmet: kingdom!.pieces.find(({ slot }) => slot === "helmet")!.id }
    view.update(0.016, player)
    await vi.waitFor(() => expect(wornOn(body)).toEqual(new Set(Object.values(player.look))))

    view.dispose()
    registry.dispose()
  })

  it("holds the weapon of its player with the skin given for that weapon", async () => {
    const { player, registry } = playerWith("rifle")
    const view = await loadedView(outfitOf(bots!))
    view.skins = { rifle: RIFLE_SKIN }

    view.update(0.016, player)
    await vi.waitFor(() => expect(view.held).not.toBeNull())

    expect(view.held!.arm).toBe(KINGDOM_ARMS.rifle)
    expect(view.held!.object.parent!.name).toBe("weapon_right")
    expect(filesOfHeld(view)).toContain(skinFile("rifle", RIFLE_SKIN))
    view.dispose()
    registry.dispose()
  })

  it("follows the weapon in hand and the skin worn on each of them", async () => {
    const { player, registry } = playerWith("rifle", "pistol")
    const view = await loadedView()
    view.skins = { rifle: RIFLE_SKIN }

    view.update(0.016, player)
    await vi.waitFor(() => expect(view.held?.arm).toBe(KINGDOM_ARMS.rifle))
    expect(filesOfHeld(view)).toContain(skinFile("rifle", RIFLE_SKIN))

    // The sidearm has no skin: its base look.
    player.weaponry.select(SIDE_SLOT, { silent: true })
    view.update(0.016, player)
    await vi.waitFor(() => expect(view.held?.arm).toBe(KINGDOM_ARMS.pistol))
    expect(filesOfHeld(view).join(" ")).not.toContain(SKINS)

    // A skin that comes while the weapon is in hand is put on it.
    view.skins = { rifle: RIFLE_SKIN, pistol: PISTOL_SKIN }
    view.update(0.016, player)
    await vi.waitFor(() => expect(filesOfHeld(view)).toContain(skinFile("pistol", PISTOL_SKIN)))

    // Back to the big weapon: it keeps its own skin, not the one of the sidearm.
    player.weaponry.select(MAIN_SLOT, { silent: true })
    view.update(0.016, player)
    await vi.waitFor(() => expect(view.held?.arm).toBe(KINGDOM_ARMS.rifle))
    expect(filesOfHeld(view)).toContain(skinFile("rifle", RIFLE_SKIN))
    expect(filesOfHeld(view).join(" ")).not.toContain(skinFile("pistol", PISTOL_SKIN))

    view.dispose()
    registry.dispose()
  })
})
