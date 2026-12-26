/*
 * The soldier of the wardrobe, on its own canvas: the whole body or a close-up
 * of one part, turned by the player, and the pictures of the cards.
 */
import * as THREE from 'three'

import { soldierPartOf, type SoldierLook } from '../data/soldier-cosmetics.ts'
import { ASSET_IDS } from './asset-registry.ts'
import { applySoldierLook } from './soldier-look.ts'
import type { ModelSource } from './model-factory.ts'

const FOV = 30
const THUMBNAIL = 256
/** Room left around what is framed. */
const MARGIN = 1.35
/** A close-up shows what is around the part too. */
const CLOSE_MARGIN = 1.5
/** Closest framing, in metres, so that a small part keeps its context. */
const MIN_SPAN = 1.05

export async function createWardrobePreview(
  canvas: HTMLCanvasElement,
  modelFactory: ModelSource,
) {
  const instance = await modelFactory.create(ASSET_IDS.PLAYER_SOLDIER)
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  })
  const scene = new THREE.Scene()
  const soldier = instance.object
  scene.add(soldier, new THREE.HemisphereLight(0xfff0ea, 0x40161c, 2.2))
  const key = new THREE.DirectionalLight(0xffffff, 1.8)
  key.position.set(1.5, 2.5, -2)
  const rim = new THREE.DirectionalLight(0xff3040, 1.6)
  rim.position.set(-2, 1.5, 2)
  scene.add(key, rim)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20)

  // Still pose of the idle clip: a card and the large view then match.
  const mixer = new THREE.AnimationMixer(soldier)
  const idle = instance.animations.find((clip) => clip.name === 'idle')
  if (idle) mixer.clipAction(idle).play()
  mixer.update(0)

  let yaw = 0.45
  let look: SoldierLook = {}
  let focus: string | null = null

  function frame(partId: string | null) {
    soldier.updateMatrixWorld(true)
    const box = new THREE.Box3()
    soldier.traverse((node) => {
      if (!(node as THREE.Mesh).isMesh) return
      if (partId && soldierPartOf(node.name)?.id !== partId) return
      box.expandByObject(node)
    })
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    const width = Math.hypot(size.x, size.z) / camera.aspect
    const fit = Math.max(size.y, width)
    const span = partId ? Math.max(fit * CLOSE_MARGIN, MIN_SPAN) : fit * MARGIN
    const distance = span / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    // The model faces -Z.
    camera.position.set(center.x, center.y, center.z - distance)
    camera.lookAt(center)
  }

  function draw(width: number, height: number, partId: string | null) {
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    soldier.rotation.y = yaw
    frame(partId)
    renderer.render(scene, camera)
  }

  function render() {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    applySoldierLook(soldier, look)
    draw(clientWidth, clientHeight, focus)
  }

  const resize = new ResizeObserver(render)
  resize.observe(canvas)

  return {
    show(next: SoldierLook, partId: string | null) {
      look = next
      focus = partId
      render()
    },
    turn(angle: number) {
      yaw += angle
      render()
    },
    /** Picture of one part, or of the whole soldier, wearing `worn`. */
    thumbnail(worn: SoldierLook, partId: string | null) {
      const turned = yaw
      yaw = 0.45
      renderer.setPixelRatio(1)
      applySoldierLook(soldier, worn)
      draw(THUMBNAIL, THUMBNAIL, partId)
      const picture = canvas.toDataURL()
      yaw = turned
      render()
      return picture
    },
    dispose() {
      resize.disconnect()
      mixer.stopAllAction()
      instance.dispose()
      renderer.dispose()
    },
  }
}
