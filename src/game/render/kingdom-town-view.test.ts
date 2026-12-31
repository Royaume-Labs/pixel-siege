import * as THREE from "three"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ModelName } from "@/game/data/kingdom-map"
import { KingdomTownView, type TownAssets } from "@/game/render/kingdom-town-view"
import { QUALITY } from "@/game/render/quality"
import type { Prop } from "@/game/world/royaume/plan"

/** A quad as `models.pack` holds one: four vertices, then two triangles, in bytes. */
const QUAD = 64

const quad = (bin: ArrayBuffer, at: number) => {
  // Stored positions are in steps of 2 mm.
  new Int16Array(bin, at, 12).set([-100, 0, 100, 100, 0, 100, 100, 200, 100, -100, 200, 100])
  new Int8Array(bin, at + 24, 12).set([0, 0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127])
  new Uint16Array(bin, at + 36, 8).set([0, 0, 65535, 0, 65535, 65535, 0, 65535])
  new Uint16Array(bin, at + 52, 6).set([0, 1, 2, 0, 2, 3])
}

/** A crate under 1.2 m, a lamp under 6 m, a house, and the keep, the biggest model of the town. */
const NAMES = ["apple_crate", "iron_street_lamp", "a3_house_a", "castle_keep"] as const satisfies readonly ModelName[]

const assets = (): TownAssets => {
  const bin = new ArrayBuffer(QUAD * NAMES.length)
  NAMES.forEach((_, n) => quad(bin, n * QUAD))
  return {
    index: {
      pages: 1,
      models: Object.fromEntries(
        NAMES.map((name, n) => [
          name,
          {
            solid: [n * QUAD, 4, 6],
            page: 0,
            roof: 0x8c3d38,
            wall: 0xd2bc98,
          },
        ]),
      ),
    },
    bin,
    textures: [new THREE.Texture()],
  }
}

const prop = (name: ModelName, x: number, back = false): Prop => ({ name, x, y: 0, z: 24, turn: 0, scale: 1, back })

/** Each at the centre of its cell of 48 m: a viewer due west of it stands at its distance exactly. */
const PROPS = [
  prop("apple_crate", 24),
  prop("iron_street_lamp", 72),
  prop("a3_house_a", 120),
  prop("a3_house_a", 168, true),
  prop("castle_keep", 216),
]
const [crate, lamp, house, back, keep] = PROPS

const views: KingdomTownView[] = []

const town = async () => {
  const view = new KingdomTownView(PROPS, () => Promise.resolve(assets()))
  views.push(view)
  await view.ready
  return view
}

/** Whether the drawing of a prop shows: its model, or the bare shape a house is swapped for. */
const shown = (view: KingdomTownView, { x, z }: Prop, bare = false) => {
  const matrix = new THREE.Matrix4()

  for (const node of view.group.children) {
    const mesh = node as THREE.BatchedMesh

    if (((mesh.material as THREE.MeshLambertMaterial).vertexColors ?? false) !== bare) continue

    for (let id = 0; id < mesh.instanceCount; id++) {
      mesh.getMatrixAt(id, matrix)

      if (matrix.elements[12] === x && matrix.elements[14] === z) return mesh.getVisibleAt(id)
    }
  }

  throw new Error(`No ${bare ? "bare shape" : "model"} at ${x}, ${z}`)
}

/**
 * What a prop shows to a viewer `distance` metres west of it, `height` metres
 * up. The viewer arrives from far away: the town sorts its drawings every
 * 8 m, and has to sort them where the viewer stops.
 */
const shows = (view: KingdomTownView, at: Prop, distance: number, height = 0) => {
  view.update(new THREE.Vector3(at.x, height, at.z + 1000))
  view.update(new THREE.Vector3(at.x - distance, height, at.z))
  return {
    model: shown(view, at),
    bare: at.name.includes("_house") ? shown(view, at, true) : null,
  }
}

/** What shows at each tier: the smallest props, those under 6 m, the houses, the back houses, the bare shapes, and the biggest models. */
const TIERS = [
  { scale: QUALITY.high.drawDistance, small: 60, mid: 160, full: 180, backHouse: 70, bare: 520, big: 800 },
  { scale: QUALITY.medium.drawDistance, small: 36, mid: 96, full: 108, backHouse: 42, bare: 312, big: 480 },
  { scale: QUALITY.low.drawDistance, small: 24, mid: 64, full: 72, backHouse: 28, bare: 208, big: 320 },
]

afterEach(() => {
  views.splice(0).forEach((view) => view.dispose())
  vi.restoreAllMocks()
})

describe("KingdomTownView", () => {
  it("draws nothing, and fetches nothing, without a browser", async () => {
    const fetch = vi.spyOn(globalThis, "fetch")
    const view = new KingdomTownView(PROPS)
    views.push(view)

    await view.ready
    view.update(new THREE.Vector3(0, 0, 0))
    view.setDrawDistance(QUALITY.low.drawDistance)
    expect(view.group.children).toHaveLength(0)
    expect(fetch).not.toHaveBeenCalled()
  })

  it("sorts the town again at once when the draw distance changes", async () => {
    const view = await town()
    view.update(new THREE.Vector3(lamp.x - 100, 0, lamp.z))
    expect(shown(view, lamp)).toBe(true)

    view.setDrawDistance(QUALITY.low.drawDistance)
    expect(shown(view, lamp)).toBe(false)
  })

  it("sorts the town again only every 8 m moved", async () => {
    const view = await town()
    view.update(new THREE.Vector3(lamp.x - 154, 0, lamp.z))
    view.update(new THREE.Vector3(lamp.x - 161, 0, lamp.z))
    // Seven metres on: the sort made at 154 m still stands.
    expect(shown(view, lamp)).toBe(true)

    view.update(new THREE.Vector3(lamp.x - 162, 0, lamp.z))
    expect(shown(view, lamp)).toBe(false)
  })
})

describe.each(TIERS)("the town at a draw distance of $scale", ({ scale, small, mid, full, backHouse, bare, big }) => {
  it("hides a prop past the reach of its size", async () => {
    const view = await town()
    view.setDrawDistance(scale)

    expect(shows(view, crate, small - 1).model).toBe(true)
    expect(shows(view, crate, small).model).toBe(false)
    expect(shows(view, lamp, mid - 1).model).toBe(true)
    expect(shows(view, lamp, mid).model).toBe(false)
    expect(shows(view, keep, big - 1).model).toBe(true)
    expect(shows(view, keep, big).model).toBe(false)
  })

  it(`swaps a house for its bare shape, a back house sooner, and drops the bare shape past ${bare} m`, async () => {
    const view = await town()
    view.setDrawDistance(scale)

    // The bare shape takes over where the model stops: never both, never neither.
    expect(shows(view, house, full - 1)).toEqual({ model: true, bare: false })
    expect(shows(view, house, full)).toEqual({ model: false, bare: true })
    expect(shows(view, back, backHouse - 1)).toEqual({ model: true, bare: false })
    expect(shows(view, back, backHouse)).toEqual({ model: false, bare: true })
    expect(shows(view, house, bare - 1).bare).toBe(true)
    expect(shows(view, house, bare).bare).toBe(false)
  })

  it("shows the bare shapes from the air as far as the camera flies, the models no farther", async () => {
    const view = await town()
    view.setDrawDistance(scale)
    const aloft = 61
    const grounded = 59

    expect(shows(view, house, 1000, grounded).bare).toBe(false)
    expect(shows(view, house, 1000, aloft)).toEqual({ model: false, bare: true })
    expect(shows(view, house, 2199, aloft).bare).toBe(true)
    expect(shows(view, house, 2200, aloft).bare).toBe(false)
  })
})
