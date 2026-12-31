/*
 * The live picture of the locker and the shop: the town of the game at night,
 * seen in first person, the chosen weapon and its skin in hand. It strolls,
 * fires, aims and reloads by itself, with the views the game draws with.
 */
import * as THREE from "three"

import { PLAYER_CONSTANTS } from "@/game/core/constants"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { DEFAULT_SHOT_EFFECTS, SHOT_EFFECTS } from "@/game/data/shot-effects"
import type { SoldierLook } from "@/game/data/wardrobe"
import type { Player } from "@/game/entities/player/player"
import { atmosphereAt } from "@/game/world/environment/atmosphere"
import { sceneryHeight } from "@/game/world/royaume/ground"
import { KingdomMap } from "@/game/world/royaume/kingdom-map"
import { reloadSteps } from "@/game/render/arm-clips"
import { CAMERA_DEFAULTS } from "@/game/render/camera-manager"
import { KingdomView } from "@/game/render/kingdom-view"
import type { ModelSource } from "@/game/render/model-factory"
import { KINGDOM_THEME } from "@/game/render/theme"
import { Renderer } from "@/game/render/renderer"
import { ShotEffectsView } from "@/game/render/shot-effects-view"
import { KINGDOM_SKY, SkyView } from "@/game/render/sky-view"
import { PlayerWeaponView } from "@/game/render/weapon-view"

/** Metres and radians a second of the stroll around the start of a run. */
const STROLL = 1.2
const PACE = 0.7
/** How long one round of shots, aim and reload lasts, in seconds. */
const LOOP = 8
/** What happens in it, and when: after the draw of a new weapon. */
const SCRIPT: readonly (readonly [number, "shot" | "aim" | "hip" | "reload"])[] = [
  [0.7, "shot"],
  [0.85, "shot"],
  [1, "shot"],
  [2.4, "aim"],
  [3, "shot"],
  [3.6, "shot"],
  [4.3, "hip"],
  [5, "reload"],
]

export const createHandsPreview = (canvas: HTMLCanvasElement, models: ModelSource, look: SoldierLook = {}) => {
  const renderer = new Renderer({ canvas })
  const map = new KingdomMap()
  const { kingdom, spawn } = map.generate("ROYAUME")
  renderer.applyTheme(KINGDOM_THEME)
  const town = new KingdomView(kingdom!)
  const sky = new SkyView(KINGDOM_SKY)
  const shots = new ShotEffectsView({ heightAt: sceneryHeight })
  renderer.sceneManager.add(town.group)
  renderer.sceneManager.add(sky.group)
  renderer.sceneManager.add(shots.group)
  const camera = new THREE.PerspectiveCamera(CAMERA_DEFAULTS.fov, 1, 0.05, 600)
  camera.rotation.order = "YXZ"
  // The player the arms follow: walking, looking ahead, dressed as the owner.
  const walker = {
    yaw: 0,
    pitch: 0,
    moving: true,
    grounded: true,
    look,
    movement: {
      velocity: { x: 0, z: 0 },
      onGround: true,
      evade: null,
    },
    isFirstPersonView: () => true,
  }
  let view: PlayerWeaponView | null = null
  const skins: Record<string, string> = {}
  let weapon = ""
  let aiming = false
  let time = 0
  /** Time spent with the weapon in hand, and the next step of its script. */
  let held = 0
  let step = 0
  let last = 0
  let size = ""
  let frame = 0

  const act = (action: (typeof SCRIPT)[number][1]) => {
    const arm = KINGDOM_ARMS[weapon]!
    if (action === "hip") aiming = false
    // A scope would hide the weapon it is all about.
    else if (action === "aim") aiming = !arm.scope && !arm.melee
    else if (arm.melee) {
      if (action === "shot") view!.animator.swing("stab")
    } else if (action === "reload") {
      view!.animator.act(reloadSteps(2.2, arm.shells ? 3 : null))
    } else {
      const effects = SHOT_EFFECTS[weapon] ?? DEFAULT_SHOT_EFFECTS
      view!.animator.shoot(!!arm.shells)
      view!.kick(effects.kick, aiming)
      const aim = camera.getWorldDirection(new THREE.Vector3())
      const from = camera.position.clone()
      const to = from.clone().addScaledVector(aim, 40)
      shots.fire({
        effects,
        aim,
        beams: [{ from, to, color: 0xffd27a, life: 0.05, thickness: 0.02 }],
        particles: [],
      })
    }
  }

  const render = (now: number) => {
    frame = requestAnimationFrame(render)
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0)
    last = now
    const { clientWidth, clientHeight } = canvas

    if (!clientWidth || !clientHeight) return

    time += dt
    const turn = time * (STROLL / PACE) * 0.5
    const x = spawn.x + Math.cos(turn) * PACE
    const z = spawn.z + Math.sin(turn) * PACE
    walker.movement.velocity.x = -Math.sin(turn) * STROLL
    walker.movement.velocity.z = Math.cos(turn) * STROLL
    walker.yaw = Math.sin(time / 6) * 0.45
    camera.position.set(x, sceneryHeight(x, z) + PLAYER_CONSTANTS.EYE_HEIGHT, z)
    camera.rotation.set(Math.sin(time / 4) * 0.03, walker.yaw, 0)

    if (size !== `${clientWidth}x${clientHeight}`) {
      size = `${clientWidth}x${clientHeight}`
      renderer.resize(clientWidth, clientHeight, window.devicePixelRatio)
      camera.aspect = clientWidth / clientHeight
      camera.updateProjectionMatrix()
    }

    town.update(camera.position)
    sky.update(atmosphereAt(time, 23), renderer, camera, time)

    if (view?.loaded) {
      held += dt

      while (step < SCRIPT.length && held >= SCRIPT[step]![0]) {
        act(SCRIPT[step++]![1])
      }

      if (held >= LOOP) held = step = 0
      view.update(dt, walker as unknown as Player, { aiming }, camera)
      shots.update(dt, view)
    }

    renderer.render(camera)
  }
  frame = requestAnimationFrame(render)

  return {
    async show(id: string, skin: string) {
      skins[id] = skin

      if (id !== weapon) {
        weapon = id
        aiming = false
        held = step = 0
      }

      if (view) {
        view.setSkins({ ...skins })
        view.equip(id)
        return
      }

      view = new PlayerWeaponView({ modelFactory: models, weaponId: id })
      view.setSkins({ ...skins })
      view.setLook(look)
      renderer.sceneManager.add(view.group)
      await view.load()
    },
    dispose() {
      cancelAnimationFrame(frame)
      view?.dispose()
      shots.dispose()
      town.dispose()
      // The canvas is leaving: its context goes back now, not when collected.
      renderer.loseContext()
      renderer.dispose()
    },
  }
}
