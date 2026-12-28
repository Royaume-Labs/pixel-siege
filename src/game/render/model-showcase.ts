/*
 * A model of the game on its own canvas: a weapon in its skin, or a chest.
 * Shown front three quarters, turned from the outside while it is looked at.
 * The picture of the ways into the shop.
 */
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { brighten, heldWeapon } from '@/game/render/arm-weapon'
import type { ModelSource } from '@/game/render/model-factory'

const ROOT = '/assets/models'
const FOV = 30

/** How a model is first set: the turn of the pivot, its lean, and the room left around it. */
interface Pose {
  /** Around the pivot: the model faces -Z, the camera looks from +Z. */
  facing: number
  tilt?: number
  /** In shares of the smallest ball around the model: under 1, its ends may leave a side view. */
  margin: number
}

/** A model rests squarely, front towards the camera, a fifth of a turn aside. */
const REST: Pose = { facing: Math.PI - Math.PI / 5, margin: 1.05 }
/** A weapon lies along its barrel: tilted, it crosses the picture diagonally, as in an armoury. */
const HELD: Pose = { facing: -Math.PI / 2.6, tilt: -0.9, margin: 0.85 }

interface Shown {
  object: THREE.Object3D
  dispose(): void
}

/** What a model file loaded for one picture holds, freed once it is not shown. */
function free(root: THREE.Object3D) {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh

    if (!mesh.isMesh) return

    mesh.geometry.dispose()

    for (const material of [mesh.material].flat()) {
      ;(material as THREE.MeshStandardMaterial).map?.dispose()
      material.dispose()
    }
  })
}

export async function createModelShowcase(canvas: HTMLCanvasElement, models: ModelSource | null) {
  if (!models) throw new Error('No models to show')

  const loader = new GLTFLoader()
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setClearAlpha(0)
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfff0ea, 0x40161c, 2.2))
  const key = new THREE.DirectionalLight(0xffffff, 1.8)
  key.position.set(1.5, 2.5, -2)
  const rim = new THREE.DirectionalLight(0xff3040, 1.6)
  rim.position.set(-2, 1.5, 2)
  scene.add(key, rim)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 50)
  const pivot = new THREE.Group()
  /** What the model leans on inside the pivot: the pivot alone turns. */
  const lean = new THREE.Group()
  pivot.add(lean)
  scene.add(pivot)

  let shown: Shown | null = null
  let disposed = false
  let frame = 0

  function resize() {
    const { clientWidth, clientHeight } = canvas

    if (disposed || !clientWidth || !clientHeight) return

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  function show(next: Shown, { facing, tilt = 0, margin }: Pose) {
    shown?.dispose()
    shown = next
    lean.clear()
    lean.add(next.object)
    lean.rotation.set(tilt, 0, 0)
    pivot.rotation.set(0, 0, 0)
    pivot.updateMatrixWorld(true)

    // The model centred on the pivot; measured turned with its lean, and brought back to where it sits.
    const box = new THREE.Box3().setFromObject(next.object)
    const center = box.getCenter(new THREE.Vector3()).applyQuaternion(lean.quaternion.clone().invert())
    next.object.position.sub(center)

    // The camera far enough that the whole model stays in sight from any side it turns to, widthways too.
    const radius = box.getSize(new THREE.Vector3()).length() / 2
    const reach = (radius / Math.tan(THREE.MathUtils.degToRad(FOV / 2))) * margin
    const distance = Math.max(reach, reach / camera.aspect)
    camera.position.set(0, distance * 0.12, distance)
    camera.lookAt(0, 0, 0)
    pivot.rotation.y = facing
  }

  function tick() {
    if (disposed) return

    frame = requestAnimationFrame(tick)

    if (!canvas.clientWidth || !canvas.clientHeight) return

    renderer.render(scene, camera)
  }

  frame = requestAnimationFrame(tick)

  return {
    /** The weapon `id` of the game in its skin `skinId`; nothing for a weapon without a model. */
    async weapon(id: string, skinId?: string) {
      const held = await heldWeapon(id, models, skinId)

      if (!held) return

      if (disposed) return held.dispose()

      // The hands hold the weapon half a turn away: alone, it would stand on its sights. Turned about its barrel, it stands right.
      held.object.rotation.z = Math.PI
      show({ object: held.object, dispose: held.dispose }, HELD)
    },
    /** A model file under `assets/models/`, such as `loot/chest-royal`. */
    async model(path: string) {
      const { scene: object } = await loader.loadAsync(`${ROOT}/${path}.glb`)

      if (disposed) return free(object)

      brighten(object)
      show(
        {
          object,
          dispose: () => free(object),
        },
        REST,
      )
    },
    /** Turns the model by an angle in radians, from where it stands. */
    turn(angle: number) {
      pivot.rotation.y += angle
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      shown?.dispose()
      renderer.dispose()
      // The canvas is leaving: its context goes back now, not when collected.
      renderer.forceContextLoss()
    },
  }
}

export type ModelShowcase = Awaited<ReturnType<typeof createModelShowcase>>
