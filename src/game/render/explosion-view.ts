/*
 * The owner's voxel explosion, played once wherever something blows up.
 */
import * as THREE from "three"
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js"

const MODEL = "/assets/models/effects/grenade_explosion.gltf"
/** Metres from the middle of the model to its shock ring, unscaled. */
const MODEL_RADIUS = 2
/** Smaller blasts, such as explosive rounds, keep their sparks only. */
const SMALLEST = 2.5

interface Blast {
  root: THREE.Object3D
  mixer: THREE.AnimationMixer
  left: number
}

export class ExplosionView {
  readonly group = new THREE.Group()
  readonly #blasts: Blast[] = []
  #model: GLTF | null = null

  constructor() {
    if (typeof document === "undefined") return

    new GLTFLoader().loadAsync(MODEL).then(
      (model) => {
        this.#model = model
      },
      (error: unknown) => console.error("Cannot load the explosion", error),
    )
  }

  boom(x: number, y: number, z: number, radius: number) {
    const clip = this.#model?.animations[0]

    if (!clip || radius <= SMALLEST) return

    const root = this.#model!.scene.clone(true)
    root.position.set(x, y, z)
    root.scale.setScalar(radius / MODEL_RADIUS)
    const mixer = new THREE.AnimationMixer(root)
    const action = mixer.clipAction(clip)
    action.setLoop(THREE.LoopOnce, 1)
    action.clampWhenFinished = true
    action.play()
    mixer.update(0)
    this.group.add(root)
    this.#blasts.push({ root, mixer, left: clip.duration })
  }

  update(dt: number) {
    for (let i = this.#blasts.length - 1; i >= 0; i--) {
      const blast = this.#blasts[i]!
      blast.left -= dt
      if (blast.left > 0) blast.mixer.update(dt)
      else {
        blast.root.removeFromParent()
        this.#blasts.splice(i, 1)
      }
    }
  }

  dispose() {
    this.group.removeFromParent()
    this.group.clear()
    this.#blasts.length = 0
    this.#model?.scene.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return

      node.geometry.dispose()
      const material = node.material as THREE.MeshStandardMaterial
      material.map?.dispose()
      material.dispose()
    })
  }
}
