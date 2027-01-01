import * as THREE from "three"
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js"
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js"
import { ATTACHMENT_MODELS } from "@/data/shop/attachment-models"
import { WEAPON_PARTS } from "@/data/shop/weapon/parts"
import type { AttachmentPlacement } from "@/types/loadout"
import type { Turntable, WeaponPreview, WeaponSubject } from "@/engine/port"
import { createStage } from "@/engine/three/stage"

/** How a weapon stands on the stage: a little from above, rolled so it crosses the stage diagonally, as in an armoury. */
const LEAN = { pitch: 0.2, roll: 0.55 } as const
/** The turn a weapon is shown at: its side to the camera, the muzzle aside. */
const TURNED = -0.3
/** Share of the smallest ball around the weapon the frame leaves: under 1, its ends may leave a side view. */
const MARGIN = 1
/** How much of its own colour a weapon keeps in the dark, when nothing shines on it. */
const GLOW = 0.35

/** The models and the textures once asked for, shared by every preview that shows them. */
const models = new Map<string, Promise<GLTF>>()
const textures = new Map<string, Promise<THREE.Texture>>()
const loader = new GLTFLoader()

const load = (path: string) => {
  let pending = models.get(path)
  if (!pending) {
    pending = loader.loadAsync(path)
    models.set(path, pending)
  }
  return pending
}

/** A skin texture as the game reads it: upside down like the model's atlas, in hard pixels, stacked frames included. */
const texture = (url: string, repeat: number) => {
  let pending = textures.get(url)
  if (!pending) {
    pending = new THREE.TextureLoader().loadAsync(url).then((map) => {
      map.flipY = false
      map.colorSpace = THREE.SRGBColorSpace
      map.magFilter = map.minFilter = THREE.NearestFilter
      map.generateMipmaps = false
      map.repeat.set(1, repeat)
      return map
    })
    textures.set(url, pending)
    // Tried again the next time.
    pending.catch(() => textures.delete(url))
  }
  return pending
}

const skinFile = (model: string, id: string, kind: "" | "-glow" = "") => `/assets/textures/skins/${model}/${id}${kind}.png`

interface Worn {
  materials: THREE.Material[]
  animated: {
    map: THREE.Texture
    shining: THREE.Texture | null
    frames: number
    speed: number
  }[]
}

/** Unlit faces would be black shapes against the dark: the weapon keeps a share of its own colour. */
const brighten = (object: THREE.Object3D) => {
  object.traverse((node) => {
    for (const material of [(node as THREE.Mesh).material].flat()) {
      const standard = material as THREE.MeshStandardMaterial | undefined
      if (!standard?.map || standard.emissiveMap) continue
      standard.emissiveMap = standard.map
      standard.emissive.setScalar(GLOW)
    }
  })
}

/** Lay a skin over the base texture of a thing of a weapon: the materials are copied, and they shine or move as the skin says. */
const wearSkin = async (object: THREE.Object3D, model: string, skin: WeaponSubject["skin"]): Promise<Worn> => {
  if (!skin) {
    brighten(object)
    return {
      materials: [],
      animated: [],
    }
  }
  const [frames = 1, speed = 0, repeat = 1] = skin.anim ?? []
  const [map, shining] = await Promise.all([texture(skinFile(model, skin.id), repeat), skin.glow ? texture(skinFile(model, skin.id, "-glow"), repeat) : null])
  const worn: Worn = {
    materials: [],
    animated: [],
  }
  object.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    const material = (mesh.material as THREE.MeshStandardMaterial).clone()
    material.map = map
    material.emissiveMap = shining ?? map
    material.emissive.setScalar(shining ? 1 : GLOW)
    mesh.material = material
    worn.materials.push(material)
  })
  if (skin.anim) worn.animated.push({ map, shining, frames, speed })
  return worn
}

/** Hang a thing of a weapon on the bone it follows, where the delivery of the weapon says it stands. */
const hang = (bone: THREE.Object3D | undefined, scene: THREE.Object3D | undefined, placed: Pick<AttachmentPlacement, "at" | "turn">) => {
  if (!bone || !scene) return null
  const thing = cloneSkinned(scene)
  thing.position.set(...placed.at)
  if (placed.turn) thing.quaternion.set(...placed.turn)
  bone.add(thing)
  return thing
}

/**
 * A weapon of the game on the canvas the interface gives, in the skin worn on it: whole, its parts hung on their bones
 * as the game hangs them, the attachments mounted in the place of the parts they replace; shown from its side, turned by
 * the pointer, or on the turntable the interface asks for. The attachments keep the look they were delivered in.
 */
export const createWeaponPreview = async (canvas: HTMLCanvasElement, signal: AbortSignal): Promise<WeaponPreview> => {
  const stage = createStage(canvas, signal)
  const lean = new THREE.Group()
  stage.pivot.add(lean)
  let shown: Worn | null = null
  let disposed = false
  let asked = 0

  stage.onFrame = () => {
    // Every thing of the weapon shares the textures of its skin: the first entry moves them for all.
    for (const { map, shining, frames, speed } of shown?.animated.slice(0, 1) ?? []) {
      const frame = Math.floor((performance.now() / 1000) * speed) % frames
      map.offset.y = frame / frames
      if (shining) shining.offset.y = frame / frames
    }
  }

  const show = async ({ model, skin, attachments, margin = MARGIN }: WeaponSubject) => {
    const at = ++asked
    const parts = WEAPON_PARTS[model] ?? []
    const mounted = Object.entries(attachments ?? {}).flatMap(([mount, id]) => {
      const placed = ATTACHMENT_MODELS[model]?.[id]
      return placed ? [{ mount, id, placed }] : []
    })
    // The parts the mounted attachments stand in the place of are not shown; a barrel carries the piece on the muzzle along.
    const hidden = new Set(mounted.flatMap(({ placed }) => placed.hides))
    const muzzleAt = mounted.find(({ placed }) => placed.muzzle)?.placed.muzzle?.at
    const [body, ...loaded] = await Promise.all([
      load(`/assets/models/arms/${model}.glb`),
      ...parts.map((part) => load(`/assets/models/arms/${model}/parts/${part.id}.glb`)),
      ...mounted.map(({ id }) => load(`/assets/models/arms/${model}/attachments/${id}.glb`).catch(() => null)),
    ])
    const object = cloneSkinned(body.scene)
    const things: THREE.Object3D[] = [object]
    const hung = new Map<string, THREE.Object3D>()
    parts.forEach((placed, index) => {
      const part = hang(object.getObjectByName(placed.on), loaded[index]?.scene, placed)
      if (!part) return
      part.visible = !hidden.has(placed.id)
      if (placed.id === "muzzle" && muzzleAt) part.position.set(...muzzleAt)
      hung.set(placed.id, part)
      things.push(part)
    })
    const added: THREE.Object3D[] = []
    mounted.forEach(({ mount, placed }, index) => {
      const thing = hang(
        object.getObjectByName(placed.on),
        loaded[parts.length + index]?.scene,
        mount === "muzzle" && muzzleAt ? { ...placed, at: muzzleAt } : placed,
      )
      if (thing) added.push(thing)
    })
    for (const thing of added) brighten(thing)
    // A skin that cannot load leaves the weapon in its base look.
    const worn: Worn = {
      materials: [],
      animated: [],
    }
    for (const thing of things) {
      const wornThing = await wearSkin(thing, model, skin).catch(() => ({
        materials: [] as THREE.Material[],
        animated: [],
      }))
      worn.materials.push(...wornThing.materials)
      if (!worn.animated.length) worn.animated.push(...wornThing.animated)
    }
    if (disposed || at !== asked) {
      for (const material of worn.materials) material.dispose()
      return
    }
    for (const material of shown?.materials ?? []) material.dispose()
    lean.clear()
    // The export leaves the weapon half a turn away from the grip of the hands: a quarter turn about the vertical
    // stands it on its side, the muzzle to the left and the sights on top.
    object.rotation.set(0, -Math.PI / 2, 0)
    lean.add(object)
    lean.rotation.set(LEAN.pitch, 0, LEAN.roll)
    stage.pivot.rotation.y = 0
    stage.pivot.updateMatrixWorld(true)
    // The weapon centred on the pivot: measured turned with its lean, and brought back to where it sits.
    const box = new THREE.Box3().setFromObject(object)
    object.position.sub(box.getCenter(new THREE.Vector3()).applyQuaternion(lean.quaternion.clone().invert()))
    shown = worn
    stage.aim({ center: new THREE.Vector3(), span: box.getSize(new THREE.Vector3()).length() * margin, yaw: TURNED }, true)
  }

  return {
    show,
    update: (subject) => {
      void show(subject as WeaponSubject)
    },
    turntable: (mode: Turntable) => stage.turntable(mode),
    hover: (over) => stage.hover(over),
    lower: (share) => stage.lower(share),
    dispose() {
      disposed = true
      for (const material of shown?.materials ?? []) material.dispose()
      stage.dispose()
    },
  }
}
