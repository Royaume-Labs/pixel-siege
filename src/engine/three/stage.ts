import * as THREE from "three"
import type { Turntable } from "@/engine/port"

export const STAGE_FOV = 30

/** Where the camera goes: the point looked at in the frame of the model, the height framed, the model's rest turn. */
export interface Aim {
  center: THREE.Vector3
  span: number
  yaw: number
}

/** How a model turns is said by the one who shows it: `Turntable` of the port. */
export type { Turntable }
/** The renderer that holds each canvas: a canvas given again while an older preview still loads keeps the newer one. */
const claims = new WeakMap<HTMLCanvasElement, THREE.WebGLRenderer>()

const UP = new THREE.Vector3(0, 1, 0)

/** Radians a second on a turntable: a full turn in about fifty seconds. */
const TURN_RATE = 0.12
/** Share of the way back covered each frame: the return slows down as it ends. */
const BACK_PER_FRAME = 0.08
/** Seconds the turntable waits after the pointer turned the model. */
const REST_AFTER_DRAG = 4

export interface Stage {
  /** What is shown stands in it; the stage turns it. */
  pivot: THREE.Group
  /** What moves each frame, by the seconds gone since the last one. */
  onFrame: (delta: number) => void
  /** Called at every turn the pointer gives. */
  onDrag: () => void
  /** The turn the model is at. */
  readonly yaw: number
  /** Where the camera goes next, gliding there; at once with `snap`. */
  aim: (next: Aim, snap?: boolean) => void
  /** A turn added at once to the rest of the model, to the way gone and the way ahead alike. */
  turn: (by: number) => void
  /** How the model turns from now on. */
  turntable: (mode: Turntable) => void
  /** The pointer came over the stage, or left it: the model of a hover turntable turns meanwhile. */
  hover: (over: boolean) => void
  /** Lowers the model in its frame by this share of the height framed: the top of the stage stays free for a title. */
  lower: (share: number) => void
  render: () => void
  dispose: () => void
}

/**
 * The stage of a showcase: a canvas lit as the wardrobe lights a model, a camera that frames a point of
 * what stands in the pivot, a pivot that turns under the pointer, or on its own. The models are loaded
 * before, so the canvas is claimed only once someone has something to show on it.
 */
export const createStage = (canvas: HTMLCanvasElement, signal: AbortSignal): Stage => {
  // A slot that stopped waiting while the models loaded keeps its canvas for whoever asks next.
  if (signal.aborted) throw new DOMException("The slot stopped waiting", "AbortError")
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  claims.set(canvas, renderer)

  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfff0ea, 0x40161c, 2.2))
  const key = new THREE.DirectionalLight(0xffffff, 1.8)
  key.position.set(1.5, 2.5, -2)
  const rim = new THREE.DirectionalLight(0xff3040, 1.6)
  rim.position.set(-2, 1.5, 2)
  scene.add(key, rim)

  const camera = new THREE.PerspectiveCamera(STAGE_FOV, 1, 0.1, 60)
  const tangent = Math.tan(THREE.MathUtils.degToRad(STAGE_FOV / 2))
  const pivot = new THREE.Group()
  scene.add(pivot)

  const target: Aim = { center: new THREE.Vector3(), span: 1, yaw: 0 }
  const current: Aim = { center: new THREE.Vector3(), span: 1, yaw: 0 }
  /** What was turned since the model stood at its rest: a turntable adds to it, and takes it back. */
  let turned = 0
  let mode: Turntable = "still"
  let over = false
  let resting = 0
  let lift = 0
  let disposed = false
  let frame = 0

  const render = () => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (disposed || !width || !height) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    // The point looked at turns with the model: the camera stands before it, at the height framed, a little above it when the model is lowered.
    const center = current.center.clone().applyAxisAngle(UP, current.yaw + turned)
    camera.position.set(center.x, center.y + current.span * lift, center.z - current.span / 2 / tangent)
    camera.lookAt(center.x, center.y + current.span * lift, center.z)
    pivot.rotation.y = current.yaw + turned
    renderer.render(scene, camera)
  }

  /** The camera glides to where it is asked, a share of the way each frame; the turntable turns, or comes back. */
  const glide = (delta: number) => {
    const ease = 1 - Math.pow(0.002, delta)
    current.center.lerp(target.center, ease)
    current.span += (target.span - current.span) * ease
    current.yaw += (target.yaw - current.yaw) * ease
    if (resting > 0) resting -= delta
    const spinning = mode === "always" ? resting <= 0 : mode === "hover" && over
    if (spinning) turned += TURN_RATE * delta
    else if (mode === "hover") turned -= turned * (1 - Math.pow(1 - BACK_PER_FRAME, delta * 60))
  }

  const stage: Stage = {
    pivot,
    onFrame: () => {},
    onDrag: () => {},
    get yaw() {
      return current.yaw + turned
    },
    aim(next, snap = false) {
      target.center.copy(next.center)
      target.span = next.span
      target.yaw = next.yaw
      if (snap) {
        current.center.copy(next.center)
        current.span = next.span
        current.yaw = next.yaw
      }
    },
    turn(by) {
      target.yaw += by
      current.yaw += by
      resting = REST_AFTER_DRAG
    },
    turntable(next) {
      mode = next
    },
    hover(entered) {
      over = entered
    },
    lower(share) {
      lift = share
    },
    render,
    dispose() {
      disposed = true
      window.cancelAnimationFrame(frame)
      resize.disconnect()
      canvas.removeEventListener("pointerdown", onPointerDown)
      canvas.removeEventListener("pointermove", onPointerMove)
      canvas.removeEventListener("pointerup", onPointerUp)
      canvas.removeEventListener("pointercancel", onPointerUp)
      renderer.dispose()
      if (claims.get(canvas) === renderer) {
        claims.delete(canvas)
        renderer.forceContextLoss()
      }
    },
  }

  const clock = new THREE.Clock()
  const tick = () => {
    if (disposed) return
    const delta = clock.getDelta()
    stage.onFrame(delta)
    glide(delta)
    render()
    frame = window.requestAnimationFrame(tick)
  }

  const onPointerDown = (event: PointerEvent) => {
    canvas.setPointerCapture(event.pointerId)
    canvas.dataset.turning = "1"
    canvas.dataset.x = String(event.clientX)
  }
  const onPointerMove = (event: PointerEvent) => {
    if (canvas.dataset.turning !== "1") return
    const step = (event.clientX - Number(canvas.dataset.x)) * 0.012
    stage.turn(step)
    stage.onDrag()
    canvas.dataset.x = String(event.clientX)
  }
  const onPointerUp = () => {
    delete canvas.dataset.turning
  }
  canvas.addEventListener("pointerdown", onPointerDown)
  canvas.addEventListener("pointermove", onPointerMove)
  canvas.addEventListener("pointerup", onPointerUp)
  canvas.addEventListener("pointercancel", onPointerUp)

  const resize = new ResizeObserver(render)
  resize.observe(canvas)
  tick()

  return stage
}
