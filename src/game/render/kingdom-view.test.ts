import * as THREE from "three"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { KingdomTownView } from "@/game/render/kingdom-town-view"
import { KingdomView } from "@/game/render/kingdom-view"
import { QUALITY } from "@/game/render/quality"
import { planKingdom, type KingdomScene } from "@/game/world/royaume/plan"

/**
 * A canvas that paints nothing: no texture is read here. The town has no files
 * either: its loading never ends, and says nothing.
 */
function stubBrowser() {
  const paint = {
    fillRect() {},
    strokeRect() {},
    fillText() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  vi.stubGlobal("document", {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => paint,
    }),
  })
  vi.stubGlobal("fetch", () => new Promise<Response>(() => {}))
}

/** Two near trees of one chunk of the forest, whose centre stands at (1125, 125), a lamp with its pool of light, and a far tree. */
const SCENE: KingdomScene = {
  props: [],
  roads: [],
  patches: [],
  glows: [[0, 3, 0, 4]],
  pools: [[0, 0.12, 0, 11]],
  trees: [
    { species: 0, size: 1, x: 1100, y: 0, z: 100, scale: 1, turn: 0, far: false },
    { species: 1, size: 1, x: 1100, y: 0, z: 100, scale: 1, turn: 0, far: false },
    { species: 2, size: 1, x: 2100, y: 0, z: 100, scale: 1, turn: 0, far: true },
  ],
}

/** What shows at each tier: the near trees as far as the centre of their chunk, the pools of light, then the halos. */
const TIERS = [
  { scale: QUALITY.high.drawDistance, forest: 670, light: 310, halo: 150 },
  { scale: QUALITY.medium.drawDistance, forest: 502, light: 250, halo: 90 },
  { scale: QUALITY.low.drawDistance, forest: 418, light: 220, halo: 60 },
]

/** The instanced meshes whose first instance stands at `x`, `z`: trees of the near forest, or pools of light. */
const instancedAt = (view: KingdomView, x: number, z: number) => {
  const matrix = new THREE.Matrix4()
  return view.group.children.filter((node): node is THREE.InstancedMesh => {
    if (!(node instanceof THREE.InstancedMesh)) return false

    node.getMatrixAt(0, matrix)
    return matrix.elements[12] === x && matrix.elements[14] === z
  })
}

const all = (meshes: readonly THREE.Object3D[]) => meshes.every((mesh) => mesh.visible)

// The ground of the whole kingdom is built whatever the scene holds: one view serves every test.
let kingdom: KingdomView
let trees: THREE.InstancedMesh[]
let pool: THREE.InstancedMesh | undefined
let halo: THREE.Sprite | undefined

beforeAll(() => {
  stubBrowser()
  kingdom = new KingdomView(SCENE)
  trees = instancedAt(kingdom, 1100, 100)
  const pools = instancedAt(kingdom, 0, 0)
  pool = pools[0]
  halo = kingdom.group.children.find((node) => node instanceof THREE.Sprite)
})

beforeEach(() => {
  kingdom.setDrawDistance(QUALITY.high.drawDistance)
  vi.restoreAllMocks()
})

afterAll(() => {
  kingdom.dispose()
  vi.unstubAllGlobals()
})

describe.each(TIERS)("the kingdom at a draw distance of $scale", ({ scale, forest, light, halo: reach }) => {
  it(`shows a chunk of the near forest while its centre is nearer than ${forest} m`, () => {
    expect(trees).toHaveLength(2)
    kingdom.setDrawDistance(scale)

    kingdom.update(new THREE.Vector3(1125 - forest + 1, 0, 125))
    expect(all(trees)).toBe(true)

    kingdom.update(new THREE.Vector3(1125 - forest, 0, 125))
    expect(all(trees)).toBe(false)
  })

  it(`shows a pool of light while the first lamp of its chunk is nearer than ${light} m`, () => {
    kingdom.setDrawDistance(scale)

    kingdom.update(new THREE.Vector3(light - 1, 0, 0))
    expect(pool!.visible).toBe(true)

    kingdom.update(new THREE.Vector3(light, 0, 0))
    expect(pool!.visible).toBe(false)
  })

  it(`shows the halo of a lamp while it is nearer than ${reach} m`, () => {
    kingdom.setDrawDistance(scale)

    kingdom.update(new THREE.Vector3(reach - 1, 0, 0))
    expect(halo!.visible).toBe(true)

    kingdom.update(new THREE.Vector3(reach, 0, 0))
    expect(halo!.visible).toBe(false)
  })
})

describe("the draw distance of the kingdom", () => {
  it("changes what shows at once, where the viewer stands", () => {
    // 525 m from the centre of their chunk: within the reach of the high tier, past the medium one.
    kingdom.update(new THREE.Vector3(600, 0, 125))
    expect(all(trees)).toBe(true)

    kingdom.setDrawDistance(QUALITY.medium.drawDistance)
    expect(all(trees)).toBe(false)

    kingdom.setDrawDistance(QUALITY.high.drawDistance)
    expect(all(trees)).toBe(true)
  })

  it("is handed down to the town, each time it changes", () => {
    const town = vi.spyOn(KingdomTownView.prototype, "setDrawDistance")

    kingdom.setDrawDistance(0.5)
    kingdom.setDrawDistance(0.5)
    kingdom.setDrawDistance(1)
    expect(town.mock.calls).toEqual([
      [0.5],
      [1],
    ])
  })

  it("sorts what shows every frame without Math.hypot", () => {
    const hypot = vi.spyOn(Math, "hypot")

    kingdom.update(new THREE.Vector3(100, 0, 0))
    kingdom.update(new THREE.Vector3(1000, 0, 0))
    expect(hypot).not.toHaveBeenCalled()
  })

  it("always draws the far trees, the ground and the water, wherever the viewer stands", () => {
    const whole = kingdom.group.children.filter((node) => node instanceof THREE.Mesh && !(node instanceof THREE.InstancedMesh))
    expect(whole.length).toBeGreaterThan(1)

    kingdom.setDrawDistance(QUALITY.low.drawDistance)
    kingdom.update(new THREE.Vector3(1900, 0, 1900))
    expect(all(whole)).toBe(true)
  })

  it("shows less of the forest around the walls at each tier below high, and none from the middle of the town", () => {
    const view = new KingdomView(planKingdom())
    // The trees carry the colours of their voxels; the pools of light do not.
    const forest = view.group.children.filter((node) => node instanceof THREE.InstancedMesh && node.geometry.getAttribute("color"))
    expect(forest.length).toBeGreaterThan(3000)
    const shown = (scale: number, at: THREE.Vector3) => {
      view.setDrawDistance(scale)
      view.update(at)
      return forest.filter((mesh) => mesh.visible).length
    }

    const corner = new THREE.Vector3(700, 0, 700)
    const high = shown(QUALITY.high.drawDistance, corner)
    const medium = shown(QUALITY.medium.drawDistance, corner)
    const low = shown(QUALITY.low.drawDistance, corner)
    expect(high).toBeGreaterThan(medium)
    expect(medium).toBeGreaterThan(low)
    expect(low).toBeGreaterThan(0)
    expect(shown(QUALITY.high.drawDistance, new THREE.Vector3(0, 0, 0))).toBe(0)
    view.dispose()
  })
})
