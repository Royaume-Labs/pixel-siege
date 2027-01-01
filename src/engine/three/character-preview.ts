import * as THREE from "three"
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js"
import { WARDROBE } from "@/data/wardrobe-catalogue"
import type { CharacterPreview, Turntable } from "@/engine/port"
import { createStage, type Aim } from "@/engine/three/stage"

/** The pieces a soldier wears, by their id in a collection: `helmet_01`, `knights_top_03`… */
export type SoldierLook = readonly string[]

export type CharacterPreviewHandle = CharacterPreview & { focus: (slot: unknown) => void }

const TURNED = 0.45
/** Height framed around the whole soldier, in metres, and where it is looked at: the whole soldier over the slots of a stage. */
const WHOLE = { center: [0, 1.05, 0] as const, span: 3.8 }

/**
 * Each close: the point looked at in the soldier's frame and the height framed, in metres. The slots were
 * solved by the game over every piece of the catalogue; `tile` frames the whole soldier larger, on the tile of a shop.
 */
const VIEWS: Readonly<
  Record<
    string,
    {
      center: readonly [number, number, number]
      span: number
      turn?: number
    }
  >
> = {
  helmet: {
    center: [-0.069, 1.828, -0.033],
    span: 1.431,
  },
  face: {
    center: [-0.074, 1.551, -0.036],
    span: 1.031,
  },
  top: {
    center: [0.032, 0.943, 0.015],
    span: 1.66,
  },
  pants: {
    center: [0.003, 0.525, 0.002],
    span: 1.011,
  },
  gloves: {
    center: [-0.032, 0.862, -0.015],
    span: 1.374,
  },
  boots: {
    center: [-0.085, 0.174, -0.041],
    span: 1.022,
  },
  // Seen from behind: what is carried on the back.
  back: {
    center: [0.15, 0.98, 0.04],
    span: 1.66,
    turn: Math.PI,
  },
  // The soldier turns its left arm to the camera: the patch is sewn on the arm.
  patch: {
    center: [0.32, 1.2, 0.012],
    span: 1.25,
    turn: 1.2,
  },
  tile: {
    center: [0, 1.02, 0],
    span: 2.7,
  },
}

/** The mouth the export leaves out: a dark voxel on the chin, in the frame of the head bone. */
const MOUTH = { x: 0, y: 0.125, z: -0.3, width: 0.075, height: 0.03, depth: 0.0125 }

const SOLDIER = "/assets/models/character/player-soldier.glb"

/** The collection file holding each piece of the wardrobe: the collection is the name of its file. */
const FILE_OF = new Map(WARDROBE.flatMap((collection) => collection.pieces.map((piece) => [piece.id, collection.id] as const)))

const pieceOf = (name: string) => name.split("__")[0] ?? ""
const boneOf = (name: string) => name.split("__")[1] ?? ""

const UP = new THREE.Vector3(0, 1, 0)

/**
 * The soldier of the game on the canvas the interface gives, dressed in the pieces of the collections
 * they come from, hung under their bones as the game hangs them, lit as the wardrobe lights them.
 * A collection is loaded when a look first asks for one of its pieces.
 */
export const createCharacterPreview = async (canvas: HTMLCanvasElement, signal: AbortSignal): Promise<CharacterPreviewHandle> => {
  const loader = new GLTFLoader()
  const soldier = await loader.loadAsync(SOLDIER)
  const stage = createStage(canvas, signal)
  const body = soldier.scene
  stage.pivot.add(body)
  const mixer = new THREE.AnimationMixer(body)
  const idle = soldier.animations.find((clip) => clip.name === "idle")
  if (idle) mixer.clipAction(idle).play()
  mixer.update(0)
  stage.onFrame = (delta) => mixer.update(delta)

  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(MOUTH.width, MOUTH.height, MOUTH.depth),
    new THREE.MeshStandardMaterial({ color: 0xa8553a, roughness: 1, metalness: 0 }),
  )
  mouth.position.set(MOUTH.x, MOUTH.y, MOUTH.z)

  const collections = new Map<string, Promise<GLTF>>()
  const collection = (file: string) => {
    let pending = collections.get(file)
    if (!pending) {
      pending = loader.loadAsync(`/assets/models/wardrobe/${file}.glb`)
      collections.set(file, pending)
    }
    return pending
  }

  /** Every piece of the collections loaded so far, kept apart from the scene: a worn piece leaves it for a bone, and comes back. */
  const pieces = new Map<string, THREE.Object3D>()
  const worn: THREE.Object3D[] = []
  let asked = 0
  let disposed = false

  const dress = async (look: SoldierLook) => {
    const at = ++asked
    const files = new Set(look.map((piece) => FILE_OF.get(piece)).filter((file) => file !== undefined))
    await Promise.all(
      [...files].map((file) =>
        collection(file).then(({ scene }) => {
          for (const node of scene.children) pieces.set(node.name, node)
        }),
      ),
    )
    // Disposed, or a look asked after this one took the soldier: this one steps aside.
    if (disposed || at !== asked) return
    for (const node of worn) node.removeFromParent()
    worn.length = 0
    for (const [name, node] of pieces) {
      if (!look.includes(pieceOf(name))) continue
      const bone = body.getObjectByName(boneOf(name))
      if (!bone) continue
      bone.add(node)
      worn.push(node)
    }
    const head = body.getObjectByName("head")
    if (head) head.add(mouth)
  }

  const whole = (): Aim => ({ center: new THREE.Vector3(...WHOLE.center), span: WHOLE.span, yaw: TURNED })

  const aimOf = (slot: string | null): Aim => {
    const view = slot ? VIEWS[slot] : undefined
    if (!view) return whole()
    // The model faces -Z: the view turns it by what its slot needs, the back from behind, the arm to the camera.
    const yaw = TURNED + (view.turn ?? 0)
    return {
      center: new THREE.Vector3(...view.center).applyAxisAngle(UP, yaw),
      span: view.span,
      yaw,
    }
  }
  stage.aim(whole(), true)

  return {
    show: (look) => dress(look as SoldierLook),
    update: (look) => {
      void dress(look as SoldierLook)
    },
    focus: (slot: unknown) => stage.aim(aimOf(typeof slot === "string" ? slot : null)),
    turntable: (mode: Turntable) => stage.turntable(mode),
    hover: (over) => stage.hover(over),
    lower: (share) => stage.lower(share),
    dispose() {
      disposed = true
      mixer.stopAllAction()
      stage.dispose()
    },
  }
}
