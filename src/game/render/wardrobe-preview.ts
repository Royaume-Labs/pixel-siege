/*
 * The soldier of the wardrobe, on its own canvas: turned by the player, and
 * pictured for the squares of the pieces and outfits.
 */
import * as THREE from "three"

import type { SoldierLook } from "@/game/data/wardrobe"
import { ASSET_IDS } from "@/game/render/asset-registry"
import { dressSoldier } from "@/game/render/soldier-look"
import type { ModelSource } from "@/game/render/model-factory"
import { claimCanvas, NO_CANVAS, releaseRenderer } from "@/game/render/renderer"

const FOV = 30
const TURNED = 0.45
/** Wide enough for the cards of the shop, where the soldier is shown whole. */
const THUMBNAIL = 256
/**
 * Height framed around the soldier, its hats and capes, in metres: the
 * tallest piece of the catalogue, the flames of `elementals_helmet_01`, ends
 * at 2.44.
 */
const SPAN = 3.1
const CENTER = 1.2

/** Where the soldier is looked from: the point looked at, in his frame, and the height framed, in metres. */
interface View {
  center: [number, number, number]
  span: number
}

const WHOLE: View = {
  center: [0, CENTER, 0],
  span: SPAN,
}

/**
 * Each slot close: solved once from every piece of the catalogue, so that
 * each stands whole with ten pixels around it over the part of the soldier
 * it covers, the back from behind, framed as `top` is: a frame holding every
 * long cape of the back would be the whole soldier again. The pieces of the
 * back standing outside that frame have no close-up, and the vestiaire shows
 * them on the whole soldier: the wings of `guardians_back_01`, the banner of
 * `samurai_back_03`, and the long capes. A piece added since that stands
 * outside the frame of its slot is cut by its picture: solve the slot again.
 */
const SLOT_VIEWS: Readonly<Record<string, View>> = {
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
  back: {
    center: [0.15, 0.98, 0.04],
    span: 1.66,
  },
  patch: {
    center: [0.024, 1.197, 0.012],
    span: 1.157,
  },
}

const viewOf = (slot: string | null): View => (slot ? (SLOT_VIEWS[slot] ?? WHOLE) : WHOLE)

const UP = new THREE.Vector3(0, 1, 0)

/** Every picture taken on the page, by what the soldier wore: a preview that reopens does not take them again. */
const taken = new Map<string, string>()

/** Whether the piece drawn is looked at from behind: the slot framed is the back, or a layer holds the back alone. */
const fromBehind = (look: SoldierLook, slot: string | null, alone: boolean) =>
  slot === "back" || (alone && slot === null && Object.entries(look).every(([at, piece]) => !piece || at === "back"))

const turnOf = (behind: boolean) => TURNED + (behind ? Math.PI : 0)

export const createWardrobePreview = async (canvas: HTMLCanvasElement | null, models: ModelSource) => {
  if (!canvas) throw new Error(NO_CANVAS)

  // Before any model is waited for: a canvas given to two renderers gets both before either gives its context back.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  claimCanvas(canvas, renderer)

  try {
    return await dress(renderer, canvas, models)
  } catch (error) {
    releaseRenderer(canvas, renderer)
    throw error
  }
}

const dress = async (renderer: THREE.WebGLRenderer, canvas: HTMLCanvasElement, models: ModelSource) => {
  // One soldier to look at, one to picture: a square never changes the former.
  const [soldier, model] = await Promise.all([
    models.create(ASSET_IDS.PLAYER_SOLDIER),
    models.create(ASSET_IDS.PLAYER_SOLDIER),
  ])

  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfff0ea, 0x40161c, 2.2))
  const key = new THREE.DirectionalLight(0xffffff, 1.8)
  key.position.set(1.5, 2.5, -2)
  const rim = new THREE.DirectionalLight(0xff3040, 1.6)
  rim.position.set(-2, 1.5, 2)
  scene.add(key, rim)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20)
  const tangent = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  const frame = (x: number, y: number, z: number, span: number) => {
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
    const idle = animations.find((clip) => clip.name === "idle")
    if (idle) mixer.clipAction(idle).play()
    mixer.update(0)
    return object
  }) as [THREE.Object3D, THREE.Object3D]

  let yaw = TURNED
  let disposed = false
  let pictures: Promise<unknown> = Promise.resolve()

  /** A mesh of the soldier set for a layer, and its material to come back. */
  type Bared = [mesh: THREE.Mesh, own: THREE.Material | THREE.Material[]]

  const draw = (subject: THREE.Object3D, width: number, height: number, bared: Bared[] = []) => {
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    shown.visible = subject === shown
    pictured.visible = subject === pictured

    if (bared.length) return layer(bared)

    renderer.render(scene, camera)
  }

  /**
   * A layer in two passes: the soldier's depth alone, the piece hidden, then
   * the piece over it, the colour alone cleared between the two. Over the
   * soldier's picture, the layer then shows what the game shows: the face in
   * the opening of a hood, not the inside of the hood.
   */
  const layer = (bared: Bared[]) => {
    const worn = (pictured.userData.worn ?? []) as THREE.Object3D[]

    for (const node of worn) node.visible = false

    renderer.render(scene, camera)

    for (const node of worn) node.visible = true

    for (const [mesh] of bared) mesh.visible = false

    renderer.autoClear = false
    renderer.clear(true, false, false)
    renderer.render(scene, camera)
    renderer.autoClear = true

    for (const [mesh] of bared) mesh.visible = true
  }

  /** The slot the stage is on, `null` for the whole soldier. */
  let focused: string | null = null

  const render = () => {
    const { clientWidth, clientHeight } = canvas

    if (disposed || !clientWidth || !clientHeight) return

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    shown.rotation.y = yaw

    // A stage narrower than tall frames wider, so that the square of the slot's pictures fits across.
    if (focused) aim(viewOf(focused), yaw, clientWidth / clientHeight)
    else frame(0, CENTER, 0, SPAN)
    draw(shown, clientWidth, clientHeight)
  }

  /** Frame a view of the soldier turned by `yaw`: the point looked at turns with him. */
  const aim = (view: View, yaw: number, aspect = 1) => {
    const center = new THREE.Vector3(...view.center).applyAxisAngle(UP, yaw)

    frame(center.x, center.y, center.z, view.span / Math.min(1, aspect))
  }

  /** The materials of the soldier with their colour off, once per material: they hide as they do and show nothing. */
  const colourless = new Map<THREE.Material, THREE.Material>()

  const colourOff = (material: THREE.Material) => {
    let found = colourless.get(material)

    if (!found) {
      found = material.clone()
      found.colorWrite = false
      colourless.set(material, found)
    }

    return found
  }

  /**
   * Takes the colour off every mesh of the soldier that no piece hangs off
   * the picture, and keeps its depth: the piece is drawn alone, on a
   * transparent ground, over it. Some are what the pieces hang under, so
   * their material goes, not the meshes. What went, to come back.
   */
  const bare = (root: THREE.Object3D) => {
    const worn = new Set((root.userData.worn ?? []) as THREE.Object3D[])
    const gone: Bared[] = []

    root.traverse((node) => {
      let under = false

      for (let up: THREE.Object3D | null = node; up; up = up.parent) if (worn.has(up)) under = true

      if (under || !(node instanceof THREE.Mesh) || !node.visible) return

      const own = node.material
      gone.push([node, own])
      node.material = Array.isArray(own) ? own.map(colourOff) : colourOff(own)
    })

    return gone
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
    /**
     * The stage on a slot: the soldier turned to where the slot is seen from,
     * the back from behind, and the camera close on it, as the pictures of
     * the slot are taken. `null`, or a slot unknown: the whole soldier again.
     */
    focus(slot: string | null) {
      focused = slot && SLOT_VIEWS[slot] ? slot : null
      if (focused) yaw = turnOf(focused === "back")
      render()
    },
    /**
     * Picture of the soldier wearing `look`, `''` once nobody waits. Alone,
     * the pieces are drawn without the soldier under them, over his depth: a
     * layer of a card, put over the picture of the bare soldier. `slot`
     * framed, the soldier is looked at from where that slot is seen: the
     * pictures of a slot stack, its bare soldier under its pieces.
     */
    thumbnail(look: SoldierLook, slot: string | null, wanted: () => boolean, alone = false): Promise<string> {
      const key = `${alone ? "+" : ""}${slot ?? ""}:${JSON.stringify(look)}`
      // One after the other: they share the soldier.
      const picture = pictures.then(async () => {
        const known = taken.get(key)

        if (known) return known
        if (disposed || !wanted()) return ""

        await dressSoldier(pictured, look, models)

        if (disposed) return ""
        // What is carried on the back is seen from behind: the slot framed, or the piece of a layer worn there alone.
        pictured.rotation.y = turnOf(fromBehind(look, slot, alone))
        const under = alone ? bare(pictured) : []
        aim(viewOf(slot), pictured.rotation.y)
        renderer.setPixelRatio(1)
        draw(pictured, THUMBNAIL, THUMBNAIL, under)

        for (const [mesh, material] of under) mesh.material = material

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

      for (const material of colourless.values()) material.dispose()

      soldier.dispose()
      model.dispose()
      // The canvas is leaving: its context goes back now, not when collected.
      releaseRenderer(canvas, renderer)
    },
  }
}
