/*
 * A model of the game on its own canvas: a weapon in its skin, or a chest.
 * Shown front three quarters, turned from the outside while it is looked at.
 * The picture of the ways into the shop.
 */
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { brighten, heldWeapon } from "@/game/render/arm-weapon"
import type { ShotEffects } from "@/game/data/shot-effects"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { attachmentOf, type AttachmentLoadout, type AttachmentMount } from "@/game/weapons/attachments"
import type { ModelSource } from "@/game/render/model-factory"
import { claimCanvas, releaseRenderer } from "@/game/render/renderer"
import { ShotEffectsView, type HeldWeapon } from "@/game/render/shot-effects-view"
import { aimOf, zoomDistance, type Aim } from "@/game/render/showcase-aim"

const ROOT = "/assets/models"
const FOV = 30

/** How a model is first set: the turn of the pivot, its lean, and the room left around it. */
export interface Pose {
  /** Around the pivot: the model faces -Z, the camera looks from +Z. */
  facing: number
  /** A turn about the upright: what points at the camera is laid across the picture. */
  lay?: number
  /** A roll about the camera's axis: the model crosses the picture diagonally. */
  tilt?: number
  /** In shares of the stage: the model, turned as shown, covers this much of its height, or of its width. */
  margin: number
}

/** A model rests squarely, front towards the camera, a fifth of a turn aside. */
const REST: Pose = { facing: Math.PI - Math.PI / 5, margin: 0.9 }
/**
 * A weapon lies as on the card's vignette: horizontal, muzzle to the left,
 * seen slightly from above and from the left (the vignettes were rendered at
 * a yaw of 72° and a pitch of 11°). It keeps a margin from the edges of its
 * tile, as the soldier's picture does.
 */
export const HELD: Pose = { facing: Math.PI / 2 - THREE.MathUtils.degToRad(72), lay: -Math.PI / 2, tilt: 0, margin: 0.8 }
/**
 * A weapon seen from its other flank, where the selector of a fire mod
 * shows: the pose of the vignette turned the other way about, the muzzle to
 * the right, as the modeler renders the fire mods from the right.
 */
export const HELD_RIGHT: Pose = { ...HELD, facing: Math.PI - HELD.facing }
/** How far a weapon tips towards or away from the viewer, in radians: never upside down. */
export const MOST_PITCH = THREE.MathUtils.degToRad(80)
/** The time a weapon let go takes to come back to its rest pose, in milliseconds. */
const BACK = 500
/** How far ahead of its muzzle a shot drawn on a showcase goes, in metres. */
const SHOT_REACH = 40
/** How much a shot drawn on a showcase comes towards the viewer, in shares of its length. */
const SHOT_TOWARDS = 0.05

/**
 * The way a shot goes on a stage, from the barrel of the weapon as it is
 * posed. The weapon points a little towards the viewer and the camera looks
 * down on the stage: followed as it is, the shot would dive under the weapon
 * in the picture. So it goes the way the barrel points across the picture,
 * level, with a twentieth of its length towards the viewer: it leaves the
 * muzzle to the left and a little forward, where the eye expects it.
 */
export const stageAim = (axis: THREE.Vector3, camera: THREE.Camera) => {
  const view = camera.getWorldDirection(new THREE.Vector3())
  // The camera's own right: level in the picture.
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
  const way = axis.dot(right) < 0 ? -1 : 1

  return right.multiplyScalar(way).addScaledVector(view, -SHOT_TOWARDS).normalize()
}

/**
 * Where the parts a shot needs stand on the model shown: the muzzle at its
 * `muzzle_point`, the bolt at its `bolt`. A model without them gives the end
 * of its barrel and the top of its body, read from its box.
 */
export const locatorOf = (object: THREE.Object3D, barrel: THREE.Object3D): HeldWeapon => {
  const box = new THREE.Box3()
  const size = new THREE.Vector3()

  return {
    locate(part: string, out: THREE.Vector3) {
      const node = object.getObjectByName(part === "muzzle" ? "muzzle_point" : part)

      if (node) {
        node.updateWorldMatrix(true, false)
        return node.getWorldPosition(out)
      }

      // The weapon's own +Z is its barrel: the muzzle is the end of its box that way, the bolt its centre.
      const aim = new THREE.Vector3(0, 0, 1).applyQuaternion(barrel.getWorldQuaternion(new THREE.Quaternion()))
      box.setFromObject(object).getCenter(out)

      if (part !== "muzzle") return out

      box.getSize(size)
      // How far the box reaches along the barrel, whichever way it is turned.
      return out.addScaledVector(aim, (Math.abs(aim.x) * size.x + Math.abs(aim.y) * size.y + Math.abs(aim.z) * size.z) / 2)
    },
  }
}

/** Where the showcase's camera stands to look at the pivot from `distance`: a ninth above, as the vignettes were rendered (a pitch of 11°). */
export const standCamera = (camera: THREE.PerspectiveCamera, distance: number) => {
  camera.position.set(0, distance * 0.2, distance)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld(true)
}

/**
 * Where the sidearm of a class stands beside its main weapon, in the frame
 * the two are laid in on their lean (the muzzle towards +Z once the hands'
 * half turn is turned back, the sights up +Y): parallel and straight, the
 * main weapon in front. The sidearm reads at rest without a turn: higher
 * than the main weapon, most of it above it, towards its stock, and far
 * enough behind that no face of one is inside the other though they overlap
 * in the picture, as two things side by side are seen. Never end to end.
 */
export const sidearmOffset = (main: THREE.Vector3, side: THREE.Object3D, yaw = Math.PI / 2 - HELD.facing) => {
  const sideSize = new THREE.Box3().setFromObject(side).getSize(new THREE.Vector3())
  // Over the stock of the main weapon, the end near the body, passing it a little.
  const rear = main.z / 2 - sideSize.z * 0.25
  // Seen a little from the left, each weapon's length spreads into depth: the sidearm clears the main weapon's body, bolt and grip, and its own.
  const spread = Math.sin(yaw)
  const behind = (main.x + sideSize.x) / 2 + ((main.z + sideSize.z) / 2) * spread + main.x * 0.25
  // The camera looks down on the stage (a ninth above its distance): what stands behind rises in the picture, taken back so that
  // the sidearm's lower third alone hides behind the receiver, and the pair reads together.
  const above = (main.y + sideSize.y) / 2 - sideSize.y * 0.35 - behind * 0.2

  return new THREE.Vector3(-behind, above, -rear)
}

/**
 * What a model must fit in, from its picture on the stage: the larger of its
 * height and its width, in shares of the stage (2 is the whole). Both are
 * read on the stage as it is, narrow or wide: what fits the smaller side fits
 * the other, and nothing is cut when the stage changes shape.
 */
export const coverOf = (span: THREE.Box2) => Math.max(span.max.y - span.min.y, span.max.x - span.min.x)

/**
 * Puts a model on the lean of a showcase as the pose has it, centred on the
 * pivot, and says how far the camera stands for the model, turned as shown, to
 * cover `margin` of the stage: every model fills its stage the same, a pistol
 * as a rifle. Measured in the pivot's own space.
 */
export const poseModel = (lean: THREE.Object3D, object: THREE.Object3D, pose: Pose, aspect: number) => {
  lean.clear()
  lean.add(object)
  // Where a zoom left the lean is undone before anything is measured: framed from a shifted lean, a model would land off the pivot.
  lean.position.set(0, 0, 0)
  // Rolled about the camera's axis once laid across the picture, not before.
  lean.rotation.set(0, pose.lay ?? 0, pose.tilt ?? 0, "ZYX")
  lean.updateMatrixWorld(true)

  // The model centred on the pivot; measured turned with its lean, and brought back to where it sits.
  const box = new THREE.Box3().setFromObject(object)
  const center = box.getCenter(new THREE.Vector3()).applyQuaternion(lean.quaternion.clone().invert())
  object.position.sub(center)
  object.updateMatrixWorld(true)

  // The model's vertices, turned as the pivot turns them.
  const turned = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), pose.facing)
  const vertices: THREE.Vector3[] = []
  const read = new THREE.Vector3()

  object.traverse((node) => {
    const mesh = node as THREE.Mesh

    if (!mesh.isMesh) return

    const { geometry, matrixWorld } = mesh
    const { position } = geometry.attributes

    if (!(position instanceof THREE.BufferAttribute)) return

    const { index } = geometry
    const count = index ? index.count : position.count

    for (let i = 0; i < count; i++)
      vertices.push(
        read
          .fromBufferAttribute(position, index ? index.getX(i) : i)
          .applyMatrix4(matrixWorld)
          .clone()
          .applyQuaternion(turned),
      )
  })

  const probe = new THREE.PerspectiveCamera(FOV, aspect, 0.01, 50)
  const span = new THREE.Box2()
  const halfTan = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  const shift = new THREE.Vector3()
  const moved = new THREE.Vector3()
  let distance = box.getSize(new THREE.Vector3()).length()

  // What the model covers shrinks as the camera backs off, and its picture sits
  // off the pivot when the camera looks down on it: approached in a few steps.
  for (let step = 0; step < 4; step++) {
    span.makeEmpty()
    standCamera(probe, distance)

    for (const vertex of vertices) span.expandByPoint(read.copy(vertex).project(probe))

    const cover = coverOf(span)
    distance *= cover / 2 / pose.margin
    // The model sits where the centre of its picture is: moved the other way, in shares of the stage (2).
    shift.set((span.min.x + span.max.x) * aspect * halfTan * distance, (span.min.y + span.max.y) * halfTan * distance, 0).multiplyScalar(-0.5)

    for (const vertex of vertices) vertex.add(shift)

    moved.add(shift)
  }

  // The model brought to where its picture is centred: its shift, in the lean's own frame.
  object.position.add(moved.applyQuaternion(lean.quaternion.clone().invert()))
  return distance
}

/** The pivot's turn from the rest pose: `yaw` around the upright, `pitch` towards or away from the viewer. */
export interface Look {
  yaw: number
  pitch: number
}

const lookOf = (yaw: number, pitch: number): Look => ({ yaw, pitch: THREE.MathUtils.clamp(pitch, -MOST_PITCH, MOST_PITCH) })

interface Shown {
  object: THREE.Object3D
  dispose(): void
}

/** The muzzle of the weapon shown, as an aim: on its barrel, where the shots leave. */
const muzzleAim = (object: THREE.Object3D, barrel: THREE.Object3D): Aim | null => {
  const muzzle = locatorOf(object, barrel).locate("muzzle", new THREE.Vector3())

  if (!muzzle) return null

  barrel.updateWorldMatrix(true, false)
  return {
    bone: barrel,
    offset: barrel.worldToLocal(muzzle),
  }
}

/** What a model file loaded for one picture holds, freed once it is not shown. */
const free = (root: THREE.Object3D) => {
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

export const createModelShowcase = async (canvas: HTMLCanvasElement, models: ModelSource | null) => {
  if (!models) throw new Error("No models to show")

  const loader = new GLTFLoader()
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  claimCanvas(canvas, renderer)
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
  /** The shots drawn on the stage, in the scene's own frame: the muzzle is read in it. */
  const shots = new ShotEffectsView({
    heightAt: () => -0.4,
  })
  scene.add(shots.group)

  let shown: Shown | null = null
  /** The weapon a shot leaves from: its +Z is the barrel. */
  let barrel: THREE.Object3D | null = null
  let disposed = false
  let frame = 0
  let facing = 0
  let last = 0
  /** The pose the shown model was given, to frame it again when the stage changes shape. */
  let pose: Pose | null = null
  /** The shape of the stage the model was framed for. */
  let framed = 1
  /** Where the model stands turned from its rest pose. */
  let look: Look = { yaw: 0, pitch: 0 }
  /** The way back to the rest pose: where it starts and when. */
  let wayBack: {
    from: Look
    start: number
  } | null = null
  /** The mount the camera zooms on, `null` for the whole weapon; kept from one model shown to the next. */
  let zoomed: AttachmentMount | null = null
  /** The aim of that mount on the model shown, `null` when it has none. */
  let aim: Aim | null = null
  /** The weapon shown, for an aim asked once it is; `null` for any other model. */
  let weaponId: string | null = null
  /** How far the camera stands for the whole model, and the reach of that model. */
  let whole = 1
  let extent = 1

  const stand = () => {
    pivot.rotation.set(look.pitch, facing + look.yaw, 0)
  }

  /**
   * Zooms on the mount aimed at: brought to the pivot, the camera stands a
   * third of the weapon away from it. Without an aim, the whole model again.
   */
  const focus = () => {
    lean.position.set(0, 0, 0)
    pivot.updateMatrixWorld(true)

    if (!aim) return standCamera(camera, whole)

    // In the pivot's own space, whatever turn it was left at: the pivot turns about what it zooms on.
    const at = pivot.worldToLocal(aim.bone.localToWorld(aim.offset.clone()))
    lean.position.copy(at).negate()
    standCamera(camera, zoomDistance(extent, whole))
  }

  const resize = () => {
    const { clientWidth, clientHeight } = canvas

    if (disposed || !clientWidth || !clientHeight) return

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()

    // The stage changed shape: what was framed for the old one would be cut on the narrower side.
    if (shown && pose && camera.aspect !== framed) reframe(shown, pose)
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  /** The reach of the model shown, read on its box. */
  const size = new THREE.Vector3()

  /** Frames the model for the stage as it is now, keeping the turn it was left at. */
  const reframe = (next: Shown, at: Pose) => {
    // Measured in the pivot's own space, whatever turn it was left at.
    const turn = pivot.rotation.clone()
    pivot.rotation.set(0, 0, 0)
    pivot.updateMatrixWorld(true)
    whole = poseModel(lean, next.object, at, camera.aspect)
    framed = camera.aspect
    pivot.rotation.copy(turn)
    focus()
  }

  const show = (next: Shown, at: Pose, from: THREE.Object3D | null = null, aimed: Aim | null = null) => {
    shown?.dispose()
    shown = next
    barrel = from
    aim = aimed
    // Measured in the pivot's own space, whatever turn it was left at.
    pivot.rotation.set(0, 0, 0)
    pivot.updateMatrixWorld(true)
    whole = poseModel(lean, next.object, at, camera.aspect)
    extent = new THREE.Box3().setFromObject(next.object).getSize(size).length()
    framed = camera.aspect
    pose = at
    facing = at.facing
    look = { yaw: 0, pitch: 0 }
    wayBack = null
    stand()
    focus()
  }

  /** What the shots read on the model shown: its muzzle and its bolt, in the scene's frame. */
  const heldWeaponShown = (): HeldWeapon | null => (shown && barrel ? locatorOf(shown.object, barrel) : null)

  const tick = (now: number) => {
    if (disposed) return

    frame = requestAnimationFrame(tick)

    if (!canvas.clientWidth || !canvas.clientHeight) return

    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0)
    last = now

    if (wayBack) {
      // Eased out: fast as it leaves the hand, slow as it comes home.
      const share = Math.min((now - wayBack.start) / BACK, 1)
      const left = (1 - share) ** 3

      look = { yaw: wayBack.from.yaw * left, pitch: wayBack.from.pitch * left }

      if (share === 1) wayBack = null
      stand()
    }

    pivot.updateMatrixWorld(true)
    shots.update(dt, heldWeaponShown())
    renderer.render(scene, camera)
  }

  frame = requestAnimationFrame(tick)

  /** A shot leaves the weapon shown where its barrel points: across the stage, and a little towards the viewer, never under the weapon. */
  const shotOf = () => {
    const muzzle = heldWeaponShown()?.locate("muzzle", new THREE.Vector3())

    if (!shown || !barrel || !muzzle) return null

    pivot.updateMatrixWorld(true)
    // The barrel runs from the body of the weapon to its muzzle, as it is posed: read from the model, not from its frame.
    const axis = muzzle.clone().sub(new THREE.Box3().setFromObject(barrel).getCenter(new THREE.Vector3())).normalize()
    return {
      muzzle,
      aim: stageAim(axis, camera),
    }
  }

  return {
    /**
     * Draws a shot on the stage, as a run does: the finish of `effects` at
     * the muzzle of the weapon shown, and one beam ahead of it. Nothing for
     * a model that is no weapon.
     */
    shoot(effects: ShotEffects) {
      const shot = shotOf()

      if (!shot) return

      const from = shot.muzzle.clone()
      const to = from.clone().addScaledVector(shot.aim, SHOT_REACH)
      shots.fire({
        effects,
        aim: shot.aim,
        beams: [{ from, to, color: 0xffd27a, life: 0.05, thickness: 0.02 }],
        particles: [],
      })
    },
    /** The weapon `id` of the game in its skin `skinId`, its `attachments` mounted; nothing for a weapon without a model. */
    async weapon(id: string, skinId?: string, attachments: AttachmentLoadout = {}) {
      const held = await heldWeapon(id, models, skinId, attachments)

      if (!held) return

      if (disposed) return held.dispose()

      // The hands hold the weapon half a turn away: alone, it would stand on its sights. Turned about its barrel, it stands right.
      held.object.rotation.z = Math.PI
      weaponId = id
      show({ object: held.object, dispose: held.dispose }, HELD, held.object, aimOf(held.object, id, zoomed))
    },
    /**
     * Two weapons as one picture, as the class of a player: the main weapon
     * as `weapon` stands, and the sidearm behind it, parallel, set back
     * towards the stock and away from the viewer, partly hidden by it, as
     * two things side by side are seen. Both turn together, each with its
     * attachments. Without a main weapon, nothing is shown.
     */
    async weapons(
      main: string,
      mainSkin: string | undefined,
      side: string,
      sideSkin: string | undefined,
      mainAttachments: AttachmentLoadout = {},
      sideAttachments: AttachmentLoadout = {},
    ) {
      const [heldMain, heldSide] = await Promise.all([
        heldWeapon(main, models, mainSkin, mainAttachments),
        heldWeapon(side, models, sideSkin, sideAttachments),
      ])

      if (!heldMain || disposed) {
        heldMain?.dispose()
        heldSide?.dispose()
        return
      }

      heldMain.object.rotation.z = Math.PI
      const both = new THREE.Group()
      both.add(heldMain.object)

      if (heldSide) {
        heldSide.object.rotation.z = Math.PI
        heldSide.object.updateMatrixWorld(true)
        // Centred on its own box, as the main weapon is.
        heldSide.object.position.sub(new THREE.Box3().setFromObject(heldSide.object).getCenter(new THREE.Vector3()))
        heldSide.object.position.add(sidearmOffset(new THREE.Box3().setFromObject(heldMain.object).getSize(new THREE.Vector3()), heldSide.object))
        both.add(heldSide.object)
      }

      // The pair covers a little less of the stage: room around the two.
      weaponId = main
      show(
        {
          object: both,
          dispose: () => (heldMain.dispose(), heldSide?.dispose()),
        },
        { ...HELD, margin: HELD.margin * 0.8 },
        heldMain.object,
        aimOf(heldMain.object, main, zoomed),
      )
    },
    /**
     * A model file under `assets/models/`, such as `loot/chest-royal`. `margin`
     * is the share of the stage the model covers: a chest on a tile of the
     * shop takes less, that it breathes in the room the tile gives it.
     */
    async model(path: string, margin = REST.margin) {
      const { scene: object } = await loader.loadAsync(`${ROOT}/${path}.glb`)

      if (disposed) return free(object)

      brighten(object)
      weaponId = null
      show(
        {
          object,
          dispose: () => free(object),
        },
        { ...REST, margin },
      )
    },
    /** A part of the weapon `weapon` or an attachment made for it, alone at `file` under its folder of models, laid as a weapon on its vignette, a fire mod from the right where its selector shows: the picture of the casier and of the page `?pictures`. */
    async attachment(weapon: string, file: string, margin = HELD.margin) {
      const model = KINGDOM_ARMS[weapon]?.model
      const { scene: object } = await loader.loadAsync(`${ROOT}/arms/${model}/${file}.glb`)

      if (disposed) return free(object)

      brighten(object)
      object.rotation.z = Math.PI
      weaponId = null
      show(
        {
          object,
          dispose: () => free(object),
        },
        { ...(attachmentOf(file.slice(file.lastIndexOf("/") + 1))?.mount === "fire" ? HELD_RIGHT : HELD), margin },
      )
    },
    /** Zooms on the mount `mount` of the weapon shown, `null` framing the whole weapon again; kept from one weapon shown to the next. */
    focus(mount: AttachmentMount | null) {
      zoomed = mount
      aim = shown && weaponId ? aimOf(shown.object, weaponId, zoomed) : null
      focus()
    },
    /** Zooms on the muzzle of the weapon shown, as the page of the finishes does; `false` frames the mount zoomed on before, else the whole weapon. */
    zoomMuzzle(on: boolean) {
      aim = on && shown && barrel ? muzzleAim(shown.object, barrel) : shown && weaponId ? aimOf(shown.object, weaponId, zoomed) : null
      focus()
    },
    /** Turns the model by an angle in radians, from where it stands. */
    turn(angle: number) {
      pivot.rotation.y += angle
    },
    /** Holds the model turned from its rest pose by `yaw` radians around the upright and `pitch` towards the viewer. */
    pose(yaw: number, pitch: number) {
      wayBack = null
      look = lookOf(yaw, pitch)
      stand()
    },
    /** Lets the model go: it comes back to its rest pose on its own. */
    rest() {
      if (look.yaw === 0 && look.pitch === 0) return

      wayBack = { from: look, start: performance.now() }
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      shown?.dispose()
      shots.dispose()
      // The canvas is leaving: its context goes back now, not when collected.
      releaseRenderer(canvas, renderer)
    },
  }
}

export type ModelShowcase = Awaited<ReturnType<typeof createModelShowcase>>
