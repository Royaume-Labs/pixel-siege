/*
 * The soldier of the wardrobe, on its own canvas, turned by the player.
 */
import * as THREE from 'three'

import type { SoldierLook } from '../data/wardrobe.ts'
import { ASSET_IDS } from './asset-registry.ts'
import { dressSoldier } from './soldier-look.ts'
import type { ModelSource } from './model-factory.ts'

const FOV = 30
const TURNED = 0.45
/** Height framed around the soldier, its hats and capes, in metres. */
const SPAN = 2.75
const CENTER = 1.1

export async function createWardrobePreview(
  canvas: HTMLCanvasElement,
  models: ModelSource,
) {
  const soldier = await models.create(ASSET_IDS.PLAYER_SOLDIER)
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  })
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfff0ea, 0x40161c, 2.2))
  const key = new THREE.DirectionalLight(0xffffff, 1.8)
  key.position.set(1.5, 2.5, -2)
  const rim = new THREE.DirectionalLight(0xff3040, 1.6)
  rim.position.set(-2, 1.5, 2)
  scene.add(key, rim)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20)
  const distance = SPAN / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  // The model faces -Z.
  camera.position.set(0, CENTER, -distance)
  camera.lookAt(0, CENTER, 0)

  const shown = soldier.object
  scene.add(shown)
  // Still pose of the idle clip.
  const mixer = new THREE.AnimationMixer(shown)
  const idle = soldier.animations.find((clip) => clip.name === 'idle')
  if (idle) mixer.clipAction(idle).play()
  mixer.update(0)

  let yaw = TURNED
  let disposed = false

  function render() {
    const { clientWidth, clientHeight } = canvas
    if (disposed || !clientWidth || !clientHeight) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    shown.rotation.y = yaw
    renderer.render(scene, camera)
  }

  const resize = new ResizeObserver(render)
  resize.observe(canvas)

  return {
    async show(look: SoldierLook) {
      await dressSoldier(shown, look, models)
      render()
    },
    turn(angle: number) {
      yaw += angle
      render()
    },
    dispose() {
      disposed = true
      resize.disconnect()
      mixer.stopAllAction()
      soldier.dispose()
      renderer.dispose()
    },
  }
}
