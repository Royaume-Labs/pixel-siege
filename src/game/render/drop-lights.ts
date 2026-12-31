/*
 * The lights of the arrival: the jump light of the cabin, what fills the
 * cabin, and the glow of the flare on the ground.
 *
 * They stand in the scene from the start of the run, dark until their part
 * plays, and are turned up and down by their intensity alone: a light that
 * comes into the scene or leaves it rebuilds every shader, and the game stops
 * for a moment. Without the point lights of the quality there are none, and
 * only what shines of itself shines.
 */
import * as THREE from "three"
import { DROP } from "@/game/data/drop"
import type { DropLight, DropSystem, Point } from "@/game/systems/drop/drop-system"
import { flareGlow } from "@/game/render/drop-flare"
import { SOLDIER_SCALE } from "@/game/render/drop-rigs"
import { QUALITY, type Quality } from "@/game/render/quality"

/** The jump light of the cabin, and what fills the cabin with it. */
const LAMP = 6
const FILL = 2.2
const JUMP_LIGHTS: Record<DropLight, number> = { red: 0xff2a1a, orange: 0xff9a1a, green: 0x2cff55 }

/** The three lights of one arrival. */
interface Trio {
  lamp: THREE.PointLight
  fill: THREE.PointLight
  glow: THREE.PointLight
}

export class DropLights {
  readonly #group: THREE.Group
  readonly #system: DropSystem
  #lights: Trio | null = null
  /** Where the lights of the cabin hang over the aircraft, in metres of the world. */
  readonly #lampAt: THREE.Vector3
  readonly #fillAt: THREE.Vector3

  constructor(group: THREE.Group, system: DropSystem, quality: Quality = QUALITY.high) {
    this.#group = group
    this.#system = system
    // Over the aircraft, as children of the craft they would be, in its model units.
    const solo = system.mode === "solo"
    this.#lampAt = new THREE.Vector3(0, 2.6, solo ? 0 : 5).multiplyScalar(SOLDIER_SCALE)
    this.#fillAt = new THREE.Vector3(0, 2.2, solo ? -0.4 : -1).multiplyScalar(SOLDIER_SCALE)
    this.setQuality(quality)
  }

  /**
   * The quality in play, from the settings between two frames: a light added
   * to the scene or taken from it rebuilds every shader, which the loop never does.
   */
  setQuality(quality: Quality) {
    if (quality.pointLights === !!this.#lights) return

    this.#take()
    this.#lights = quality.pointLights ? this.#stand() : null
  }

  /**
   * How bright each light is at the stage of the arrival. `aboard` says whether
   * the aircraft is still shown: gone, the cabin stays dark for good.
   */
  shine(at: Point, clock: number, aboard: boolean) {
    const lights = this.#lights

    if (!lights) return

    const system = this.#system
    const cabin = aboard && system.cabinTime >= 0

    lights.lamp.position.set(at.x, at.y, at.z).add(this.#lampAt)
    lights.lamp.color.setHex(JUMP_LIGHTS[system.light])
    lights.lamp.intensity = cabin ? LAMP : 0
    lights.fill.position.set(at.x, at.y, at.z).add(this.#fillAt)
    lights.fill.intensity = cabin ? FILL : 0
    lights.glow.intensity = system.cabinTime >= DROP[system.mode].flare ? flareGlow(clock) : 0
  }

  dispose() {
    this.#take()
  }

  /** The three lights, dark, in the scene: the glow already over the zone. */
  #stand(): Trio {
    const { x, y, z } = this.#system.zone
    const lights = {
      lamp: new THREE.PointLight(0xff3020, 0, 14, 1.2),
      fill: new THREE.PointLight(0x9fb4d8, 0, 16, 1.1),
      glow: new THREE.PointLight(0xff5a2a, 0, 60, 1.4),
    }
    lights.glow.position.set(x, y + 2.5, z)
    this.#group.add(lights.lamp, lights.fill, lights.glow)
    return lights
  }

  #take() {
    const lights = this.#lights

    if (!lights) return

    for (const light of [lights.lamp, lights.fill, lights.glow]) {
      light.removeFromParent()
      light.dispose()
    }

    this.#lights = null
  }
}
