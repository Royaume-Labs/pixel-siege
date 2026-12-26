/*
 * The weapon of the locker as its owner will see it: the first-person arms of
 * the game, standing still in front of a canvas of their own.
 */
import * as THREE from 'three'

import type { Player } from '../entities/player/player.ts'
import { CAMERA_DEFAULTS } from './camera-manager.ts'
import type { ModelSource } from './model-factory.ts'
import { PlayerWeaponView } from './weapon-view.ts'

/** A player who stands and looks ahead: all the arms need to know. */
const STILL = {
  yaw: 0,
  pitch: 0,
  moving: false,
  grounded: true,
  movement: null,
  isFirstPersonView: () => true,
} as unknown as Player

export function createHandsPreview(
  canvas: HTMLCanvasElement,
  models: ModelSource,
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfff0ea, 0x40161c, 2.2))
  const light = new THREE.DirectionalLight(0xffffff, 1.8)
  light.position.set(1.5, 2.5, 2)
  scene.add(light)
  const camera = new THREE.PerspectiveCamera(CAMERA_DEFAULTS.fov, 1, 0.01, 40)
  let view: PlayerWeaponView | null = null
  const skins: Record<string, string> = {}
  let last = 0
  let frame = 0

  function render(now: number) {
    frame = requestAnimationFrame(render)
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0)
    last = now
    const { clientWidth, clientHeight } = canvas
    if (!view?.loaded || !clientWidth || !clientHeight) return
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    view.update(dt, STILL, {}, camera)
    renderer.render(scene, camera)
  }
  frame = requestAnimationFrame(render)

  return {
    async show(weapon: string, skin: string) {
      skins[weapon] = skin
      if (view) {
        view.setSkins({ ...skins })
        view.equip(weapon)
        return
      }
      view = new PlayerWeaponView({ modelFactory: models, weaponId: weapon })
      view.setSkins({ ...skins })
      scene.add(view.group)
      await view.load()
    },
    dispose() {
      cancelAnimationFrame(frame)
      view?.dispose()
      view = null
      renderer.dispose()
    },
  }
}
