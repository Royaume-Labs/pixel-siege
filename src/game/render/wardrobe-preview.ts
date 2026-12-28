/*
 * The soldier of the wardrobe, on its own canvas: turned by the player, and
 * pictured for the squares of the pieces and outfits.
 */
import * as THREE from 'three'

import type { SoldierLook } from '@/game/data/wardrobe'
import { ASSET_IDS } from '@/game/render/asset-registry'
import { dressSoldier } from '@/game/render/soldier-look'
import type { ModelSource } from '@/game/render/model-factory'

const FOV = 30
const TURNED = 0.45
/** Wide enough for the cards of the shop, where the soldier is shown whole. */
const THUMBNAIL = 256
/** Room around a piece pictured close, and the closest framing, in metres. */
const CLOSE_MARGIN = 1.35
const CLOSEST = 0.55
/** Height framed around the soldier, its hats and capes, in metres. */
const SPAN = 2.75
const CENTER = 1.1

/** Every picture taken on the page, by what the soldier wore: a preview that reopens does not take them again. */
const taken = new Map<string, string>()

export async function createWardrobePreview(canvas: HTMLCanvasElement, models: ModelSource) {
  // One soldier to look at, one to picture: a square never changes the former.
  const [soldier, model] = await Promise.all([
    models.create(ASSET_IDS.PLAYER_SOLDIER),
    models.create(ASSET_IDS.PLAYER_SOLDIER),
  ])

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfff0ea, 0x40161c, 2.2))
  const key = new THREE.DirectionalLight(0xffffff, 1.8)
  key.position.set(1.5, 2.5, -2)
  const rim = new THREE.DirectionalLight(0xff3040, 1.6)
  rim.position.set(-2, 1.5, 2)
  scene.add(key, rim)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20)
  const tangent = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  function frame(x: number, y: number, z: number, span: number) {
    // The model faces -Z.
    camera.position.set(x, y, z - span / 2 / tangent)
    camera.lookAt(x, y, z)
  }

  // Still pose of the idle clip: a square and the large view then match.
  const mixers: THREE.AnimationMixer[] = []
  const [shown, pictured] = [soldier, model].map(({ object, animations }) => {
    scene.add(object)
    const mixer = new THREE.AnimationMixer(object)
    mixers.push(mixer)
    const idle = animations.find((clip) => clip.name === 'idle')
    if (idle) mixer.clipAction(idle).play()
    mixer.update(0)
    return object
  }) as [THREE.Object3D, THREE.Object3D]

  let yaw = TURNED
  let disposed = false
  let pictures: Promise<unknown> = Promise.resolve()
  function draw(subject: THREE.Object3D, width: number, height: number) {
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    shown.visible = subject === shown
    pictured.visible = subject === pictured
    renderer.render(scene, camera)
  }

  function render() {
    const { clientWidth, clientHeight } = canvas

    if (disposed || !clientWidth || !clientHeight) return

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    shown.rotation.y = yaw
    frame(0, CENTER, 0, SPAN)
    draw(shown, clientWidth, clientHeight)
  }

  /** Frame the meshes of one piece, or the whole soldier. */
  function aim(slot: string | null) {
    const worn = slot ? ((pictured.userData.worn ?? []) as THREE.Object3D[]) : []

    if (!worn.length) return frame(0, CENTER, 0, SPAN)

    pictured.updateMatrixWorld(true)
    const box = new THREE.Box3()

    for (const node of worn) box.expandByObject(node)

    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    const span = Math.max(size.x, size.y, size.z) * CLOSE_MARGIN
    frame(center.x, center.y, center.z, Math.max(span, CLOSEST))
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
    /** Picture of the soldier wearing `look`, `''` once nobody waits. */
    thumbnail(look: SoldierLook, slot: string | null, wanted: () => boolean): Promise<string> {
      const key = `${slot ?? ''}:${JSON.stringify(look)}`
      // One after the other: they share the soldier.
      const picture = pictures.then(async () => {
        const known = taken.get(key)

        if (known) return known
        if (disposed || !wanted()) return ''

        await dressSoldier(pictured, look, models)

        if (disposed) return ''
        // What is carried on the back is seen from behind.
        pictured.rotation.y = slot === 'dos' ? TURNED + Math.PI : TURNED
        aim(slot)
        renderer.setPixelRatio(1)
        draw(pictured, THUMBNAIL, THUMBNAIL)
        const data = canvas.toDataURL()
        taken.set(key, data)
        render()
        return data
      })
      pictures = picture.catch(() => {})
      return picture
    },
    dispose() {
      disposed = true
      resize.disconnect()

      for (const mixer of mixers) mixer.stopAllAction()

      soldier.dispose()
      model.dispose()
      renderer.dispose()
      // The canvas is leaving: its context goes back now, not when collected.
      renderer.forceContextLoss()
    },
  }
}
