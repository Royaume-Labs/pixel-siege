/*
 * The owner's voxel explosion, played once wherever something blows up.
 */
import * as THREE from "three"

import { ASSET_IDS } from "@/game/render/asset-registry"
import { loadFailed, type LoadFailures } from "@/game/render/failed-load"
import type { ModelInstance, ModelSource } from "@/game/render/model-factory"

/** Metres from the middle of the model to its shock ring, unscaled. */
const MODEL_RADIUS = 2
/** Smaller blasts, such as explosive rounds, keep their sparks only. */
const SMALLEST = 2.5

interface Blast {
  root: THREE.Object3D
  mixer: THREE.AnimationMixer
  left: number
}

export class ExplosionView implements LoadFailures {
  readonly group = new THREE.Group()
  loadError: unknown = null
  readonly #blasts: Blast[] = []
  #model: ModelInstance | null = null
  #disposed = false

  /** @param models The models of the game; without them nothing blows up but the sparks. */
  constructor(models: ModelSource | null | undefined) {
    if (!models) return

    models.create(ASSET_IDS.EXPLOSION).then(
      (model) => {
        // Taken away while its model was on its way.
        if (this.#disposed) model.dispose()
        else this.#model = model
      },
      (error: unknown) => loadFailed(this, "the explosion", error),
    )
  }

  boom(x: number, y: number, z: number, radius: number) {
    const source = this.#model?.object
    const clip = this.#model?.animations[0]

    if (!source || !clip || radius <= SMALLEST) return

    const root = source.clone(true)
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
      const blast = this.#blasts[i]
      blast.left -= dt
      if (blast.left > 0) blast.mixer.update(dt)
      else {
        blast.root.removeFromParent()
        this.#blasts.splice(i, 1)
      }
    }
  }

  dispose() {
    this.#disposed = true
    this.group.removeFromParent()
    this.group.clear()
    this.#blasts.length = 0
    this.#model?.dispose()
    this.#model = null
  }
}
