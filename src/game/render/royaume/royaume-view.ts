/*
 * Operation Royaume as one group: `await RoyaumeView.load(...)`. The game adds
 * `group` to its scene, dresses its fog with `fog`, calls `update` at each
 * image, and `dispose` at the end of a run. The map brings its own light.
 */
import * as THREE from "three"
import type { MapView, MapViewSources } from "@/game/render/map-view"
import { buildAir } from "@/game/render/royaume/air"
import { buildBodies, borrowedSkins, loadDead, type Dead } from "@/game/render/royaume/bodies"
import { buildBuildings, loadModels, type Models } from "@/game/render/royaume/buildings"
import type { Context } from "@/game/render/royaume/context"
import { buildFires } from "@/game/render/royaume/fires"
import { buildFixtures } from "@/game/render/royaume/fixtures"
import { buildForest } from "@/game/render/royaume/forest"
import { buildFortress } from "@/game/render/royaume/fortress"
import { buildLanding } from "@/game/render/royaume/landing"
import { buildMarks } from "@/game/render/royaume/marks"
import { buildRange } from "@/game/render/royaume/range"
import { buildRoads } from "@/game/render/royaume/roads"
import { EXPOSURE, FOG, FOG_DENSITY, buildSky, type Sky } from "@/game/render/royaume/sky"
import { StaticScene, type StaticStream } from "@/game/render/royaume/static-scene"
import { LampLight } from "@/game/render/royaume/surface"
import { buildTerrain } from "@/game/render/royaume/terrain"
import { createTextures } from "@/game/render/royaume/textures"
import { buildTowers } from "@/game/render/royaume/towers"
import { buildWater } from "@/game/render/royaume/water"
import type { Fixtures } from "@/game/world/royaume/fixtures"
import { ShootingRange } from "@/game/world/royaume/range"

/** The mountains stand further than the playable square: the far plane of the map, in metres. */
export const FAR_PLANE = 5200
/** How far the eye keeps what shows from afar at a draw distance of 1: the fog hides where it stops. */
export const REACH = 1500

/** What was read from the models of a run, and what was baked of it. */
interface Sources {
  models: Models
  dead: readonly Dead[]
}

export class RoyaumeView implements MapView {
  readonly group = new THREE.Group()
  readonly fog = new THREE.FogExp2(FOG.getHex(), FOG_DENSITY)
  readonly far = FAR_PLANE
  readonly exposure = EXPOSURE
  readonly drawsFixtures = true
  /** The rules of the shooting range: the lever and the shots go through it. */
  readonly range = new ShootingRange()
  readonly #context: Context
  readonly #stream: StaticStream
  readonly #sky: Sky
  readonly #dead: readonly Dead[] | null
  #scale = 1

  /** The whole map: its models as `sources` loads them, what moves in it read from `fixtures`. */
  static async load(sources: MapViewSources, fixtures: Fixtures) {
    const [models, dead] = await Promise.all([
      loadModels((part) => sources.model("royaume", part)),
      loadDead((kind) => sources.model("enemies", `zombie-${kind}`)),
    ])

    return new RoyaumeView({ models, dead }, sources.shadows, fixtures)
  }

  /** The horizon alone, for a screen of the interface: the sky, the ground, the water, the ramparts and the forest, none of the models. */
  static horizon() {
    return new RoyaumeView(null, 0, null)
  }

  constructor(sources: Sources | null, shadows: number, fixtures: Fixtures | null) {
    const lamps = new LampLight()
    const shared = {
      uTime: { value: 0 },
      uLamps: { value: lamps.texture },
    }
    const ctx: Context = {
      root: this.group,
      shared,
      textures: createTextures(),
      lamps,
      liberated: { value: 0 },
      onFrame: [],
    }
    this.#context = ctx
    this.#dead = sources?.dead ?? null
    this.#sky = buildSky(ctx, this.fog.color)
    this.#sky.setShadows(shadows)
    for (const build of [buildTerrain, buildWater, buildFortress, buildTowers, buildRoads, buildLanding, buildForest]) build(ctx)

    const scene = new StaticScene()
    if (sources && fixtures) {
      const materials = buildBuildings(ctx, sources.models, scene)
      buildFixtures(ctx, fixtures, materials)
      buildMarks(ctx)
      buildFires(ctx)
      buildBodies(ctx, sources.dead, scene)
      buildRange(ctx, this.range)
    }
    // Last: the halos need every lamp.
    buildAir(ctx)
    lamps.bake()

    // What casts a shadow is melted at once, for the one bake of the map; the rest follows the eye.
    this.#stream = scene.stream(this.group, { casters: shadows > 0, reach: REACH })
    // First of every image: what the eye is near enough for stands before anything is drawn on it.
    ctx.onFrame.unshift((_time, eye) => this.#stream.update(eye))
    this.group.traverse((o) => {
      o.updateMatrix()
      o.matrixAutoUpdate = false
    })
  }

  update(time: number, eye: THREE.Vector3) {
    this.#context.shared.uTime.value = time
    for (const f of this.#context.onFrame) f(time, eye)
  }

  /** How far the map is drawn, 1 for all of it: what shows from afar is kept that far, and the fog thickens as it shortens. */
  setDrawDistance(scale: number) {
    if (scale === this.#scale) return
    this.#scale = scale
    this.#stream.setReach(REACH * scale)
    this.fog.density = FOG_DENSITY / scale
  }

  setShadows(size: number) {
    this.#sky.setShadows(size)
  }

  /** The banners turn blue and the night to a dawn, `share` going from 0 to 1. */
  liberate(share: number) {
    this.#context.liberated.value = share
    this.#sky.liberate(share)
  }

  dispose() {
    this.#stream.dispose()
    const materials = new Set<THREE.Material>(this.#stream.materials)
    const textures = new Set<THREE.Texture>([this.#context.lamps.texture])
    // The skins of the dead are the game's: they outlive the view.
    const borrowed = this.#dead ? borrowedSkins(this.#dead) : []
    this.group.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) o.dispose()
      if (o instanceof THREE.Light) o.dispose()
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return
      o.geometry.dispose()
      if (Array.isArray(o.material)) for (const m of o.material) materials.add(m)
      else materials.add(o.material)
    })
    for (const t of Object.values(this.#context.textures)) for (const m of "map" in t ? [t.map, t.normalMap] : [t]) if (m) textures.add(m)
    for (const m of materials) {
      for (const v of Object.values(m)) if (v instanceof THREE.Texture && !borrowed.includes(v)) textures.add(v)
      if (m instanceof THREE.ShaderMaterial) for (const u of Object.values(m.uniforms)) if (u.value instanceof THREE.Texture) textures.add(u.value)
      m.dispose()
    }
    for (const t of textures) t.dispose()
    for (const d of this.#dead ?? []) for (const g of d.geometry) g.dispose()
    this.group.removeFromParent()
  }
}
