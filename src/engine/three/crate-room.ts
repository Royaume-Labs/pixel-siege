import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { CRATE_SHAPES } from "@/data/shop/crates"
import type { CrateRoom } from "@/engine/port"
import type { CrateId } from "@/types/shop"
import { createCrateRing } from "@/engine/three/crate-ring"

const FOV = 36
/** The camera low over the crate, three quarters: the crate in the upper half, the ring of cards around it, the card in front under it. */
const WAITING = { elevation: THREE.MathUtils.degToRad(16), height: 4.2, width: 3.2, aim: 0.75 }

/** Seconds the crate falls before it touches the floor, the share of its fall it hops back (a twentieth), and when it stands still. */
const LAND_SECONDS = 0.62
const HOP_SECONDS = LAND_SECONDS * 2 * Math.sqrt(0.05)
const SETTLED_SECONDS = LAND_SECONDS + HOP_SECONDS

/** Height of the crate `seconds` into its fall from `from`: gravity, one small hop, then still. */
const fallHeight = (seconds: number, from: number) => {
  const gravity = (2 * from) / LAND_SECONDS ** 2
  if (seconds <= 0) return from
  if (seconds < LAND_SECONDS) return Math.max(0, from - (gravity * seconds ** 2) / 2)
  const since = seconds - LAND_SECONDS
  return since < HOP_SECONDS ? (gravity * since * (HOP_SECONDS - since)) / 2 : 0
}

/** The crate faces the camera a fifth of a turn aside, and turns no more once it has landed. */
const FACING = -Math.PI / 5
const SPIN = 0.45
const crateYaw = (seconds: number) => FACING - SPIN * Math.max(0, 1 - Math.max(seconds, 0) / LAND_SECONDS) ** 2

/** The shake of a crate told to open: how long it trembles before its lid moves, and how far at its hardest. */
const SHAKE_SECONDS = 0.45
const SHAKE_HELD = 0.25
const shakeWhole = (since: number) => (since <= 0 ? 0 : 1 - THREE.MathUtils.smoothstep(since, SHAKE_HELD, SHAKE_SECONDS))
const shakeAside = (since: number) => 0.035 * shakeWhole(since) * Math.sin(since * Math.PI * 2 * 19) * (0.65 + 0.35 * Math.sin(since * Math.PI * 2 * 7.3))
const shakeTurn = (since: number) => 0.04 * shakeWhole(since) * Math.sin(since * Math.PI * 2 * 15 + 1)
const shakeGlow = (since: number) => (since < 0 ? 0 : 1 - THREE.MathUtils.smoothstep(since, SHAKE_SECONDS + 0.05, SHAKE_SECONDS + 0.15))

/** The flare of the seam rises in 0.05 s and ebbs in 0.4 s: it is whole at 0.11 s and gone in two seconds. */
const FLARE_RISE = 0.05
const FLARE_DECAY = 0.4
const FLARE_AT = FLARE_RISE * Math.log(1 + FLARE_DECAY / FLARE_RISE)
const FLARE_TOP = (1 - Math.exp(-FLARE_AT / FLARE_RISE)) * Math.exp(-FLARE_AT / FLARE_DECAY)
const flare = (since: number) => (since <= 0 ? 0 : ((1 - Math.exp(-since / FLARE_RISE)) * Math.exp(-since / FLARE_DECAY)) / FLARE_TOP)
/** The beam out of the seam: nothing in its first 0.2 s, whole from 0.8 s after the crate opens. */
const beamLevel = (sinceOpen: number) => THREE.MathUtils.smoothstep(sinceOpen, 0.2, 0.8)
/** What the light of an open crate keeps, `since` it opened: whole for a second, then two fifths. */
const afterglow = (since: number) => 1 - 0.6 * THREE.MathUtils.smoothstep(since, 1, 2.2)

/** A strike of a bonus: the flash of the room is whole at 0.08 s, gone by 0.6 s. */
const BONUS_SECONDS = 0.6
const bonusFlash = (since: number) =>
  since <= 0 || since >= BONUS_SECONDS ? 0 : since < 0.08 ? since / 0.08 : (1 + Math.cos((Math.PI * (since - 0.08)) / (BONUS_SECONDS - 0.08))) / 2

/** Share of the height of a crate at which its lid meets its body, where its light and its beam stand. */
const SEAM = 0.58
const LIGHT_OVER_SEAM = 0.12
const SKY = 0.8
const KEY_CANDELA = 75
const FILL = 0.3
/** The warm light of the seam at its fullest: close to the crate, it lights the band around the seam and the floor at its foot. */
const SEAM_LIGHT = 0xffb060
const SEAM_CANDELA = 2.5
const HELD = 0.6
const FLARE = 2.5

const ADDITIVE = { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }
const additive = (color: number, extra: Partial<THREE.MeshBasicMaterialParameters> = {}) => new THREE.MeshBasicMaterial({ color, ...ADDITIVE, ...extra })

/** Light drawn here, as a texture three can draw: `alpha` over it from one edge (-1) to the other (1), white, or that share of grey where three reads only green. */
const glowTexture = (width: number, height: number, alpha: (across: number, up: number) => number, grey = false) => {
  const pixels = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * 4
      pixels[at + 3] = 255 * alpha((2 * x) / (width - 1) - 1, (2 * y) / (height - 1) - 1)
      pixels.fill(grey ? pixels[at + 3]! : 255, at, at + 3)
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height)
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

/** Where the camera stands to frame the crate on a canvas of this aspect. Gives its distance, for the height the crate falls from. */
const placeCamera = (camera: THREE.PerspectiveCamera, aspect: number) => {
  const tangent = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  const distance = Math.max(WAITING.height / (2 * tangent), WAITING.width / (2 * tangent * aspect))
  camera.fov = FOV
  camera.aspect = aspect
  camera.position.set(0, WAITING.aim + distance * Math.sin(WAITING.elevation), -distance * Math.cos(WAITING.elevation))
  camera.lookAt(0, WAITING.aim, 0)
  camera.updateProjectionMatrix()
  return distance
}

/** Height of the top of the frame `z` towards the camera from the crate, seen from `distance`. */
const frameTop = (distance: number, z: number) => {
  const half = THREE.MathUtils.degToRad(FOV / 2)
  return WAITING.aim + (distance * Math.sin(half) + z * Math.sin(WAITING.elevation - half)) / Math.cos(WAITING.elevation - half)
}

const deferred = () => {
  let resolve!: () => void
  const promise = new Promise<void>((done) => (resolve = done))
  return { promise, resolve }
}

/** The renderers that hold each canvas: a canvas given again while an older room still loads keeps the newer one. */
const claims = new WeakMap<HTMLCanvasElement, THREE.WebGLRenderer>()

/**
 * The room of an opening, as the game draws it: the crate falls into a closed black room and waits, dark in its seam;
 * told to open, it shakes and opens on a beam of light, and the lights of the room flash when a bonus item is coming.
 * A ring of cards turns around the crate: those behind it are hidden by its body.
 */
export const createCrateRoom = async (canvas: HTMLCanvasElement, crate: CrateId, signal: AbortSignal): Promise<CrateRoom> => {
  const { scene, animations } = await new GLTFLoader().loadAsync(`/assets/models/loot/chest-${crate}.glb`)
  if (signal.aborted) throw new DOMException("The room stopped waiting", "AbortError")
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  claims.set(canvas, renderer)
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.setClearAlpha(0)

  const shape = CRATE_SHAPES[crate]
  const world = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60)
  // A pool of floor under the crate, fading out every way: the room stays black around it.
  const fadeMap = glowTexture(256, 256, (across, up) => 1 - THREE.MathUtils.smoothstep(Math.hypot(across, up) * 8, 1.2, 3.2), true)
  const floorGeometry = new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2)
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x3c3c42, roughness: 0.5, alphaMap: fadeMap, transparent: true, depthWrite: false })
  const floor = new THREE.Mesh(floorGeometry, floorMaterial)
  floor.receiveShadow = true
  floor.renderOrder = -1

  // Every light stands in the room from the first frame and only its intensity moves: one added or taken away compiles every shader again.
  const sky = new THREE.HemisphereLight(0x8a90a0, 0x2a1c10, SKY)
  const key = new THREE.SpotLight(0xfff0e0, KEY_CANDELA, 16, 0.46, 1, 2)
  key.position.set(1.6, 4.4, -3)
  key.target.position.set(0, 0.3, 0)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.0003
  key.shadow.normalBias = 0.02
  const fill = new THREE.DirectionalLight(0x8fa0ff, FILL)
  fill.position.set(-3, 2.2, -3.4)

  // The pivot of the crate carries the light of its seam, the ledge of light in the seam and the beam: they fall and shake with it.
  const pivot = new THREE.Group()
  const light = new THREE.PointLight(SEAM_LIGHT, 0, 8, 2)
  light.position.y = shape.height * SEAM + LIGHT_OVER_SEAM
  const lineMap = glowTexture(16, 16, (across, up) => (1 - Math.abs(across)) ** 0.6 * (1 - Math.abs(up)) ** 0.6)
  const ledgeMaterial = additive(SEAM_LIGHT, { map: lineMap })
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), ledgeMaterial)
  ledge.visible = false
  const beamMap = glowTexture(16, 128, (across, up) => (1 - Math.abs(across)) ** 2 * ((1 - up) / 2) ** 1.5)
  const beamGeometry = new THREE.PlaneGeometry(1, 3).translate(0, 1.5, 0)
  const beamMaterial = additive(0xffd9a0, { map: beamMap, side: THREE.DoubleSide })
  const beam = new THREE.Group()
  for (const turn of [0, Math.PI / 2]) {
    const plane = new THREE.Mesh(beamGeometry, beamMaterial)
    plane.rotation.y = turn
    beam.add(plane)
  }
  pivot.add(light, ledge, beam)
  const ring = createCrateRing(camera)
  world.add(floor, sky, key, key.target, fill, pivot, ring.object)

  const steps = { landed: deferred(), lifted: deferred(), struck: deferred() }
  let aspect = 1
  let distance = placeCamera(camera, aspect)
  let elapsed = 0
  let from = 0
  let standing = false
  let up = false
  let asked = false
  let shakeAt = -1
  let bonusAsked = false
  let bonusAt = -1
  let openedAt = -1
  let disposed = false
  let frame = 0
  let width = 0
  let height = 0
  let last = performance.now()
  const started = last

  // The pivot of the model stands `base` over the ground its lowest point rests on.
  scene.position.y = shape.base
  const glow: THREE.MeshStandardMaterial[] = []
  scene.getObjectByName("glow")?.traverse((child) => {
    const mesh = child as THREE.Mesh
    const material = mesh.material as THREE.MeshStandardMaterial
    if (!mesh.isMesh || !material.isMeshStandardMaterial) return
    const copy = material.clone()
    copy.userData.fullest = copy.emissiveIntensity
    glow.push(copy)
    mesh.material = copy
  })
  scene.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = true
    mesh.frustumCulled = false
  })
  scene.updateMatrixWorld(true)
  const body = new THREE.Box3().setFromObject(scene.getObjectByName("body") ?? scene)
  const ledgeDepth = 0.022
  ledge.scale.set(body.max.x - body.min.x + ledgeDepth * 2, ledgeDepth, body.max.z - body.min.z + ledgeDepth * 2)
  ledge.position.set((body.min.x + body.max.x) / 2, body.max.y - ledgeDepth / 2 - 0.002, (body.min.z + body.max.z) / 2)
  ledge.visible = true
  light.position.y = body.max.y + LIGHT_OVER_SEAM
  beam.position.y = body.max.y
  for (const plane of beam.children) plane.scale.x = (body.max.x - body.min.x) * 0.8
  pivot.add(scene)

  const mixer = new THREE.AnimationMixer(scene)
  const clips = new Map(animations.map((clip) => [clip.name, mixer.clipAction(clip)]))
  const idle = clips.get("idle")
  idle?.setLoop(THREE.LoopRepeat, Infinity).play()
  const lid = clips.get("opening") ?? clips.get("open")
  if (lid) {
    lid.setLoop(THREE.LoopOnce, 1)
    lid.clampWhenFinished = true
  }
  const lidSeconds = lid?.getClip().duration ?? 0
  from = frameTop(distance, Math.hypot(shape.halfX, shape.halfZ)) + 0.3

  const render = () => {
    const { clientWidth, clientHeight } = canvas
    if (disposed || !clientWidth || !clientHeight) return
    width = clientWidth
    height = clientHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    aspect = width / height
    distance = placeCamera(camera, aspect)
    renderer.render(world, camera)
  }

  const tick = (now: number) => {
    if (disposed) return
    frame = requestAnimationFrame(tick)
    // The fall follows the clock: a frame dropped while the cards are drawn does not keep the crate in the air.
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
    last = now
    elapsed = (now - started) / 1000
    const waited = elapsed - SETTLED_SECONDS
    if (waited >= 0 && !standing) {
      standing = true
      steps.landed.resolve()
    }
    // Asked before it stood, the shake begins as it does, and the lid once the shake is over.
    if (asked && waited >= 0 && shakeAt < 0) shakeAt = elapsed
    if (asked && shakeAt >= 0 && openedAt < 0 && elapsed - shakeAt >= SHAKE_SECONDS) {
      openedAt = elapsed
      idle?.fadeOut(0.15)
      lid?.reset().play()
    }
    const sinceOpen = openedAt < 0 ? -1 : elapsed - openedAt
    const sinceShake = shakeAt < 0 ? -1 : elapsed - shakeAt
    pivot.position.set(shakeAside(sinceShake), fallHeight(elapsed, from), 0)
    pivot.rotation.y = crateYaw(elapsed) + shakeTurn(sinceShake)
    mixer.update(dt)

    // The lid is up: the light leaves the seam, and the cards come into the room.
    if (openedAt >= 0 && !up && elapsed - openedAt >= lidSeconds) {
      up = true
      ring.reveal()
      steps.lifted.resolve()
    }
    // Asked before the lid is up, the strike comes as it is.
    if (bonusAsked && bonusAt < 0 && up) bonusAt = elapsed
    const sinceBonus = bonusAt < 0 ? -1 : elapsed - bonusAt
    const beamAt = beamLevel(sinceOpen)
    const again = flare(sinceBonus)
    const flash = bonusFlash(sinceBonus)
    const after = afterglow(sinceOpen)
    const flares = flare(sinceOpen) + again
    // A crate that waits is dark in its seam; told to open, it shakes with its seam at its brightest; open, its seam keeps its glow whole.
    const waiting = Math.max(FLARE * shakeGlow(sinceShake), openedAt < 0 ? 0 : 1)
    const level = waiting + HELD * beamAt * after + FLARE * flares
    light.intensity = SEAM_CANDELA * level
    key.intensity = KEY_CANDELA * (1 + 2 * flash)
    sky.intensity = SKY * (1 + 1.5 * flash)
    fill.intensity = FILL * (1 + 10 * flash)
    for (const material of glow) material.emissiveIntensity = material.userData.fullest * Math.min(1, waiting * after * (1 + FLARE * flares))
    ledgeMaterial.opacity = level
    beamMaterial.opacity = beamAt * Math.min(1, after + again)
    beam.scale.y = Math.max(0.001, THREE.MathUtils.smoothstep(sinceOpen, 0, lidSeconds))
    beam.scale.x = beam.scale.z = 1 + 0.6 * again
    if (sinceBonus >= BONUS_SECONDS) steps.struck.resolve()
    // The ring follows the clock too: a frame dropped while a card is drawn does not slow the turn.
    ring.update(elapsed)
    render()
  }
  frame = requestAnimationFrame(tick)

  const resize = new ResizeObserver(render)
  resize.observe(canvas)

  return {
    settled: () => steps.landed.promise,
    open: () => {
      if (!disposed && !asked) asked = true
      return steps.lifted.promise
    },
    bonus: () => {
      if (!disposed && !bonusAsked) bonusAsked = true
      return steps.struck.promise
    },
    cards: (strip) => ring.set(strip),
    spin: (to) => ring.spin(to),
    take: (place) => ring.take(place),
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      for (const step of Object.values(steps)) step.resolve()
      mixer.stopAllAction()
      ring.dispose()
      renderer.dispose()
      if (claims.get(canvas) === renderer) {
        claims.delete(canvas)
        renderer.forceContextLoss()
      }
    },
  }
}
