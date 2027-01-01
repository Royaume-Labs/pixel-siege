import * as THREE from "three"
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js"
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js"
import type { ModelPreview, ModelSubject, Turntable } from "@/engine/port"
import { createStage } from "@/engine/three/stage"

/** The turn a model is shown at: three quarters, like the soldier of the vestiaire. */
const TURNED = 0.45
/** Share of the model the frame leaves around it. */
const MARGIN = 1.2

/** The models once asked for, shared by every preview that shows them. */
const loaded = new Map<string, Promise<GLTF>>()

const load = (path: string) => {
  let pending = loaded.get(path)
  if (!pending) {
    pending = new GLTFLoader().loadAsync(path)
    loaded.set(path, pending)
  }
  return pending
}

/**
 * Any model of the game on the canvas the interface gives: standing at its rest, turned by the pointer,
 * or on the turntable the interface asks for. Only an idle clip is played: a model that opens or fires does nothing here.
 */
export const createModelPreview = async (canvas: HTMLCanvasElement, signal: AbortSignal): Promise<ModelPreview> => {
  const stage = createStage(canvas, signal)
  let mixer: THREE.AnimationMixer | null = null
  let disposed = false
  let asked = 0

  stage.onFrame = (delta) => mixer?.update(delta)

  const show = async (path: string, margin = MARGIN) => {
    const at = ++asked
    const { scene, animations } = await load(path)
    // Disposed, or a model asked after this one took the pivot: this one steps aside.
    if (disposed || at !== asked) return
    mixer?.stopAllAction()
    stage.pivot.clear()
    const model = cloneSkinned(scene)
    stage.pivot.add(model)
    mixer = new THREE.AnimationMixer(model)
    const idle = animations.find((clip) => clip.name.startsWith("idle"))
    if (idle) mixer.clipAction(idle).play()
    mixer.update(0)
    const box = new THREE.Box3().setFromObject(model)
    const size = box.getSize(new THREE.Vector3())
    stage.aim({ center: box.getCenter(new THREE.Vector3()), span: Math.max(size.y, size.x) * margin, yaw: TURNED }, true)
  }

  return {
    show,
    update: (subject) => {
      const { path, margin } = subject as ModelSubject
      void show(path, margin)
    },
    turntable: (mode: Turntable) => stage.turntable(mode),
    hover: (over) => stage.hover(over),
    lower: (share) => stage.lower(share),
    dispose() {
      disposed = true
      mixer?.stopAllAction()
      stage.dispose()
    },
  }
}
