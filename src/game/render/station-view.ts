/*
 * The stations of the kingdom, the owner's animated models: each loops on
 * `idle` and plays `interact` once when used.
 */
import * as THREE from "three"
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js"

import { STATION_SCALE, type StationKind } from "@/game/data/stations"
import type { Quality } from "@/game/render/quality"
import type { Station } from "@/game/systems/progression/station-system"

const ROOT = "/assets/models/stations"
const LIGHTS: Record<StationKind, number> = { supply: 0x7dff5a, workbench: 0x4aa8ff, armory: 0xff4a3a, beacon: 0xbfefff }
/** Reach and strength of the lamp of a station. */
const LAMP_RANGE = 9
const LAMP = 12

interface Standing {
  root: THREE.Group
  mixer: THREE.AnimationMixer | null
  use: THREE.AnimationAction | null
}

export class StationView {
  readonly group = new THREE.Group()
  readonly #models = new Map<StationKind, Promise<GLTF>>()
  readonly #standing = new Map<StationKind, Standing>()
  #shown: readonly Station[] = []
  /**
   * The lamps of the stations, always in the scene and dark between the breaks:
   * a change in the number of lights rebuilds every shader, and the game stops
   * for a moment. None at all without the point lights of the quality.
   */
  #lamps: THREE.PointLight[] = []
  #lit = false
  /** Where a station stands, to hang its lamp before its model came. */
  readonly #matrix = new THREE.Matrix4()

  constructor(quality: Quality) {
    this.setQuality(quality)
  }

  /**
   * The quality in play, from the settings between two frames: a light added
   * to the scene or taken from it rebuilds every shader, which the loop never does.
   */
  setQuality(quality: Quality) {
    if (quality.pointLights === this.#lit) return

    this.#lit = quality.pointLights

    for (const lamp of this.#lamps) {
      lamp.removeFromParent()
      lamp.dispose()
    }

    this.#lamps = this.#lit ? Object.keys(LIGHTS).map(() => new THREE.PointLight(0xffffff, 0, LAMP_RANGE)) : []
    this.group.add(...this.#lamps)
    this.#hang(this.#shown)
  }

  update(dt: number, stations: readonly Station[]) {
    if (stations !== this.#shown) this.#stand(stations)

    for (const { mixer } of this.#standing.values()) mixer?.update(dt)
  }

  use(kind: StationKind) {
    this.#standing.get(kind)?.use?.reset().play()
  }

  dispose() {
    this.#stand([])
    this.group.removeFromParent()

    for (const lamp of this.#lamps) lamp.dispose()

    for (const model of this.#models.values()) {
      void model.then(({ scene }) =>
        scene.traverse((node) => {
          if (!(node instanceof THREE.Mesh)) return

          node.geometry.dispose()
          const material = node.material as THREE.MeshStandardMaterial
          material.map?.dispose()
          material.dispose()
        }),
      )
    }
  }

  #stand(stations: readonly Station[]) {
    this.#shown = stations

    for (const { root } of this.#standing.values()) root.removeFromParent()

    this.#standing.clear()
    this.#hang(stations)

    if (typeof document === "undefined") return

    for (const station of stations) {
      const { kind, x, y, z, yaw } = station
      const root = new THREE.Group()
      root.position.set(x, y, z)
      // The models face -Z, the station yaw is where their front looks.
      root.rotation.y = yaw + Math.PI
      this.group.add(root)
      const standing: Standing = { root, mixer: null, use: null }
      this.#standing.set(kind, standing)
      this.#model(kind).then(
        ({ scene, animations }) => {
          // Taken away, or replaced, while the model was on its way.
          if (this.#standing.get(kind) !== standing) return

          scene.scale.setScalar(STATION_SCALE)
          root.add(scene)
          standing.mixer = new THREE.AnimationMixer(scene)
          const clip = (name: string) => THREE.AnimationClip.findByName(animations, name)
          const idle = clip("idle")
          if (idle) standing.mixer.clipAction(idle).play()
          const interact = clip("interact")

          if (interact) {
            standing.use = standing.mixer.clipAction(interact)
            standing.use.setLoop(THREE.LoopOnce, 1)
          }
        },
        (error: unknown) => console.error("Cannot load a station", error),
      )
    }
  }

  /** A lamp over each station, in its colour; the others stay dark. */
  #hang(stations: readonly Station[]) {
    for (const lamp of this.#lamps) lamp.intensity = 0

    for (let i = 0; i < stations.length && i < this.#lamps.length; i++) {
      const { kind, x, y, z, yaw } = stations[i]!
      const lamp = this.#lamps[i]!
      lamp.color.setHex(LIGHTS[kind])
      lamp.intensity = LAMP
      // As if a child of the station, turned like it: above it, ahead of its front.
      lamp.position.set(0, 2, -1.6).applyMatrix4(this.#matrix.makeRotationY(yaw + Math.PI).setPosition(x, y, z))
    }
  }

  #model(kind: StationKind) {
    let model = this.#models.get(kind)

    if (!model) {
      model = new GLTFLoader().loadAsync(`${ROOT}/${kind}.gltf`)
      this.#models.set(kind, model)
    }

    return model
  }
}
