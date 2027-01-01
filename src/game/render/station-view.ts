/*
 * The stations of the kingdom, the owner's animated models: each loops on
 * `idle` and plays `interact` once when used.
 */
import * as THREE from "three"

import { STATION_SCALE, type StationKind } from "@/game/data/stations"
import { ASSET_IDS } from "@/game/render/asset-registry"
import { loadFailed, type LoadFailures } from "@/game/render/failed-load"
import type { Quality } from "@/game/render/quality"
import type { ModelInstance, ModelSource } from "@/game/render/model-factory"
import type { Station } from "@/game/systems/progression/station-system"

/** The model of each station, and the colour of the lamp hung over it. */
const LOOKS: Record<
  StationKind,
  {
    model: string
    light: number
  }
> = {
  supply: { model: ASSET_IDS.STATION_SUPPLY, light: 0x7dff5a },
  workbench: { model: ASSET_IDS.STATION_WORKBENCH, light: 0x4aa8ff },
  armory: { model: ASSET_IDS.STATION_ARMORY, light: 0xff4a3a },
  beacon: { model: ASSET_IDS.STATION_BEACON, light: 0xbfefff },
}
/** Reach and strength of the lamp of a station. */
const LAMP_RANGE = 9
const LAMP = 12

interface Standing {
  root: THREE.Group
  mixer: THREE.AnimationMixer | null
  use: THREE.AnimationAction | null
  /** The model of the station, once it came. */
  model: ModelInstance | null
}

export class StationView implements LoadFailures {
  readonly group = new THREE.Group()
  loadError: unknown = null
  readonly #models: ModelSource | null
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

  /** @param models The models of the game; without them the lamps stand alone. */
  constructor(quality: Quality, models: ModelSource | null | undefined) {
    this.#models = models ?? null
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

    this.#lamps = this.#lit ? Object.keys(LOOKS).map(() => new THREE.PointLight(0xffffff, 0, LAMP_RANGE)) : []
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
  }

  #stand(stations: readonly Station[]) {
    this.#shown = stations

    for (const { root, model } of this.#standing.values()) {
      root.removeFromParent()
      model?.dispose()
    }

    this.#standing.clear()
    this.#hang(stations)

    if (!this.#models) return

    for (const station of stations) {
      const { kind, x, y, z, yaw } = station
      const root = new THREE.Group()
      root.position.set(x, y, z)
      // The models face -Z, the station yaw is where their front looks.
      root.rotation.y = yaw + Math.PI
      this.group.add(root)
      const standing: Standing = { root, mixer: null, use: null, model: null }
      this.#standing.set(kind, standing)
      this.#models.create(LOOKS[kind].model).then(
        (model) => {
          // Taken away, or replaced, while the model was on its way.
          if (this.#standing.get(kind) !== standing) model.dispose()
          else this.#dress(standing, model)
        },
        (error: unknown) => loadFailed(this, `the ${kind} station`, error),
      )
    }
  }

  #dress(standing: Standing, model: ModelInstance) {
    model.object.scale.setScalar(STATION_SCALE)
    standing.root.add(model.object)
    standing.model = model
    const mixer = new THREE.AnimationMixer(model.object)
    standing.mixer = mixer
    const clip = (name: string) => THREE.AnimationClip.findByName(model.animations, name)
    const idle = clip("idle")
    if (idle) mixer.clipAction(idle).play()
    const interact = clip("interact")

    if (interact) {
      standing.use = mixer.clipAction(interact)
      standing.use.setLoop(THREE.LoopOnce, 1)
    }
  }

  /** A lamp over each station, in its colour; the others stay dark. */
  #hang(stations: readonly Station[]) {
    for (const lamp of this.#lamps) lamp.intensity = 0

    for (let i = 0; i < stations.length && i < this.#lamps.length; i++) {
      const { kind, x, y, z, yaw } = stations[i]
      const lamp = this.#lamps[i]
      lamp.color.setHex(LOOKS[kind].light)
      lamp.intensity = LAMP
      // As if a child of the station, turned like it: above it, ahead of its front.
      lamp.position.set(0, 2, -1.6).applyMatrix4(this.#matrix.makeRotationY(yaw + Math.PI).setPosition(x, y, z))
    }
  }
}
