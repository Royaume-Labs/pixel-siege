/*
 * The opening of a crate, on its own canvas: the crate falls into a closed black room and waits, dark in its seam but while its button is hovered or held;
 * told to open, it shakes and opens on a beam, and takes a bolt of light when a bonus item is coming. The interface over it leads the steps with `settled`, `open`, `bonus` and `cue`.
 */
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { CHEST_SHAPE } from "@/game/data/loot-models"
import type { GltfResource } from "@/game/render/model-loader"
import { createCrateCue } from "@/game/render/crate-cue"
import { BOLT_SECTIONS, BONUS_SECONDS, SETTLED_SECONDS, SHAKE_SECONDS, afterglow, beamLevel, boltDrop, boltFlicker, boltLevel, boltOffset, bonusFlash, crateYaw, fallHeight, flare, shakeAside, shakeGlow, shakeTurn } from "@/game/render/crate-curves"
import { claimCanvas, releaseRenderer } from "@/game/render/renderer"

// The curves of the room live in `crate-curves.ts`; they leave from here as they always did, for its tests and its callers.
export {
  BONUS_SECONDS,
  SETTLED_SECONDS,
  SHAKE_SECONDS,
  afterglow,
  beamLevel,
  boltDrop,
  boltFlicker,
  boltLevel,
  boltOffset,
  bonusFlash,
  crateYaw,
  fallHeight,
  flare,
  shakeAside,
  shakeGlow,
  shakeTurn,
  shakeWhole,
} from "@/game/render/crate-curves"

/** The crates the shop sells, each drawn from a model of its own. */
export type CrateStyle = "kingdom" | "noble" | "royal"

export interface CrateOpening {
  /** The crate has landed and stands still: resolves when it does. */
  settled(): Promise<void>
  /** The opening of a crate: told while it stands, it shakes first, then its lid turns and the light leaves the seam. Resolves when the lid is up. */
  open(): Promise<void>
  /** An electric arc strikes the open crate: the sign that a bonus item is coming. Resolves when the flash is over (about 0.6 s). */
  bonus(): Promise<void>
  /** Lights the slit of the crate that waits, as a cue that it is about to be opened; fades out once off. */
  cue(on: boolean): void
  dispose(): void
}

/** `transparent`: the canvas lets the page show through wherever the room draws nothing, for a page that draws behind the crate. */
export interface CrateOpeningOptions {
  transparent?: boolean
}

const FOV = 36
/** Waiting: the camera low over the crate, three quarters, the crate about half the height and centred: the floor shows its pool, the seam its light. */
export const WAITING = { elevation: THREE.MathUtils.degToRad(16), height: 3.4, width: 2.6, aim: 0.62 }
/** Risen once the crate opens: the camera looks down at it as at a table, far enough that the ring around it reads as an ellipse: the open crate a third of the height, in its lower two thirds, the top third free. */
export const RISEN: typeof WAITING = { elevation: THREE.MathUtils.degToRad(45), height: 8, width: 5.8, aim: 1.6 }

const elevation = (risen: number) => THREE.MathUtils.lerp(WAITING.elevation, RISEN.elevation, risen)

const aim = (risen: number) => THREE.MathUtils.lerp(WAITING.aim, RISEN.aim, risen)

/** How far the camera has risen from waiting to risen, `since` the crate opened, over the `seconds` its lid takes: an ease-out, ahead of the lid, which never leaves the picture. */
export const risen = (since: number, seconds: number): number => (since <= 0 ? 0 : 1 - (1 - Math.min(since / seconds, 1)) ** 3)

/** Where the camera stands to frame the crate, `risen` of the way between its two framings, on a canvas of this aspect. Gives its distance. */
export const placeCamera = (camera: THREE.PerspectiveCamera, aspect: number, risen = 0): number => {
  const tangent = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  const height = THREE.MathUtils.lerp(WAITING.height, RISEN.height, risen)
  const width = THREE.MathUtils.lerp(WAITING.width, RISEN.width, risen)
  const distance = Math.max(height / (2 * tangent), width / (2 * tangent * aspect))
  camera.fov = FOV
  camera.aspect = aspect
  camera.position.set(0, aim(risen) + distance * Math.sin(elevation(risen)), distance * Math.cos(elevation(risen)))
  camera.lookAt(0, aim(risen), 0)
  camera.updateProjectionMatrix()
  return distance
}

/** Height of the top of the frame `z` towards the camera from the crate, seen in the framing `risen` gives, from `distance`. */
export const frameTop = (distance: number, risen: number, z: number): number => {
  const half = THREE.MathUtils.degToRad(FOV / 2)
  return aim(risen) + (distance * Math.sin(half) + z * Math.sin(elevation(risen) - half)) / Math.cos(elevation(risen) - half)
}

const ROOT = "/assets/models/loot"
/** Seconds the model of the crate has to come: past them the room stays empty, and the steps go on all the same. */
const LOAD_SECONDS = 6
/** Share of the height of a crate at which its lid meets its body, where its light, its ledge and its beam stand before it comes. */
const SEAM = 0.58
/** The ledge of light in the seam: how far it stands out of the body, and how thick it is; and how far over the seam the light of the seam stands. */
const LEDGE = 0.022
const LIGHT_OVER_SEAM = 0.12
/** The sky of the room, dim and never off; how hard the sky, the key and the cool fill flash at a strike, lightning being cool. */
const SKY = 0.8
const SKY_FLASH = 1.5
/** The key light over the crate, in candela at its five metres: it gives the crate twice the light of a grey day; and how hard it flashes. */ const KEY_CANDELA = 75
const KEY_FLASH = 2
const FILL = 0.3
const FILL_FLASH = 10
/** The warm light of the seam at its fullest: close to the crate, it lights the band around the seam and the floor at its foot. */
const SEAM_LIGHT = 0xffb060
const SEAM_CANDELA = 2.5
/** Once open, the seam keeps this over its waiting glow, and the flare adds up to this many times it: at the opening, at a strike. */
const HELD = 0.6
const FLARE = 2.5
const BEAM_SWELL = 0.6
/** The bolt, in metres: its sections, how wide it is where it strikes (half as wide where it comes from), and how far it may stray from its line. */
const BOLT_WIDTH = 0.06
const BOLT_REACH = 0.3

const ADDITIVE = { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }

const additive = (color: number, extra: Partial<THREE.MeshBasicMaterialParameters> = {}) => new THREE.MeshBasicMaterial({ color, ...ADDITIVE, ...extra })

/** Light drawn here, as a texture three can draw: `alpha` over it from one edge (-1) to the other (1), white, or that share of grey where three reads only green. Filtered by hand since no canvas drew it. */
const glowTexture = (width: number, height: number, alpha: (across: number, up: number) => number, grey = false) => {
  const pixels = new Uint8Array(width * height * 4)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4
      pixels[at + 3] = 255 * alpha((2 * x) / (width - 1) - 1, (2 * y) / (height - 1) - 1)
      pixels.fill(grey ? pixels[at + 3] : 255, at, at + 3)
    }
  }

  const texture = new THREE.DataTexture(pixels, width, height)
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

/** The bolt: a ribbon three vertices across, blinding at its middle and dark at its edges, bent anew each frame it lives. */
const boltGeometry = () => {
  const geometry = new THREE.BufferGeometry()
  const across = new Float32Array(BOLT_SECTIONS * 9)
  const quads: number[] = []

  for (let at = 0; at < BOLT_SECTIONS; at++) {
    across.set([0, 0, 0, 2, 2, 2, 0, 0, 0], at * 9)
    const a = at * 3
    if (at < BOLT_SECTIONS - 1) quads.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4)
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(BOLT_SECTIONS * 9), 3))
  geometry.setAttribute("color", new THREE.BufferAttribute(across, 3))
  geometry.setIndex(quads)
  return geometry
}

type Thing = THREE.Material | THREE.BufferGeometry | THREE.Texture

/** What a node holds that three made for it: its geometry, its material and the maps of that material; nothing for what is not a mesh. */
const held = (node: THREE.Object3D): (Thing | null)[] => {
  const mesh = node as THREE.Mesh

  if (!mesh.isMesh) return []

  const { map, emissiveMap } = mesh.material as THREE.MeshStandardMaterial
  return [mesh.geometry, mesh.material as THREE.Material, map, emissiveMap]
}

/** The `glow` node of a model, through copies of its materials: the pulse leaves the rest of the model alone. A copy keeps what its file gives at its fullest. */
const copies = (node: THREE.Object3D | undefined, glow: THREE.MeshStandardMaterial[], made: Set<Thing>) => {
  node?.traverse((child) => {
    const mesh = child as THREE.Mesh
    const material = mesh.material as THREE.MeshStandardMaterial

    if (!mesh.isMesh || !material.isMeshStandardMaterial) return

    made.add(material)
    const copy = material.clone()
    copy.userData.fullest = copy.emissiveIntensity
    glow.push(copy)
    mesh.material = copy
  })
}

const deferred = () => {
  let settle!: () => void
  const promise = new Promise<void>((resolve) => (settle = resolve))
  return { promise, resolve: settle }
}

/** The room without its canvas: `createCrateOpening` draws it, a test drives it with a loader of its own. */
export const createCrateStage = (style: CrateStyle, load: (file: string) => Promise<GltfResource>, { transparent = false }: CrateOpeningOptions = {}) => {
  const shape = CHEST_SHAPE[style]
  const seam = shape.height * SEAM
  const scene = new THREE.Scene()
  // Opaque, the far floor fades into the dark well past the camera, at either framing: seen from above, the picture is all floor, and no horizon shows.
  scene.background = transparent ? null : new THREE.Color(0x000000)
  if (!transparent) scene.fog = new THREE.Fog(0x000000, 13.5, 34)

  // Transparent, the floor fades out from under the crate to a metre and a half behind it: a page draws its ribbon of cards through that gap, under the crate.
  const fadeMap = transparent ? glowTexture(4, 256, (_, up) => THREE.MathUtils.smoothstep(-6 * up, -1.2, 0.3), true) : null
  const floorGeometry = new THREE.PlaneGeometry(60, transparent ? 12 : 60).rotateX(-Math.PI / 2)
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x3c3c42, roughness: 0.5, alphaMap: fadeMap, transparent: !!fadeMap, depthWrite: !fadeMap })
  const floor = Object.assign(new THREE.Mesh(floorGeometry, floorMaterial), { name: "floor" })
  floor.receiveShadow = true
  // Fading, the floor is drawn before what it blends with, and leaves its depth to what is solid.
  floor.renderOrder = fadeMap ? -1 : 0

  // Every light stands in the room from the first frame and only its intensity moves, a strike included: one added or taken away compiles every shader again.
  // The sky never goes off, dim: a crate falling outside the cone of the key is still seen. The fill is cool, from the side the key leaves in its shade.
  const sky = new THREE.HemisphereLight(0x8a90a0, 0x2a1c10, SKY)
  sky.name = "sky-light"
  const key = new THREE.SpotLight(0xfff0e0, KEY_CANDELA, 16, 0.46, 1, 2)
  key.name = "key-light"
  key.position.set(1.6, 4.4, 3)
  key.target.position.set(0, 0.3, 0)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.0003
  key.shadow.normalBias = 0.02
  const fill = new THREE.DirectionalLight(0x8fa0ff, FILL)
  fill.name = "fill-light"
  fill.position.set(-3, 2.2, 3.4)

  // The pivot of the crate carries the light of its seam, the ledge of light in the seam and the beam: they fall and tumble with it.
  const pivot = new THREE.Group()
  pivot.name = "crate"
  const light = new THREE.PointLight(SEAM_LIGHT, 0, 8, 2)
  light.name = "seam-light"
  light.position.y = seam + LIGHT_OVER_SEAM
  const lineMap = glowTexture(16, 16, (across, up) => (1 - Math.abs(across)) ** 0.6 * (1 - Math.abs(up)) ** 0.6)
  const ledgeGeometry = new THREE.BoxGeometry(1, 1, 1)
  const ledgeMaterial = additive(SEAM_LIGHT, { map: lineMap })
  const ledge = new THREE.Mesh(ledgeGeometry, ledgeMaterial)
  ledge.name = "seam-glow"
  ledge.position.y = seam
  ledge.visible = false
  const beamMap = glowTexture(16, 128, (across, up) => (1 - Math.abs(across)) ** 2 * ((1 - up) / 2) ** 1.5)
  // Three metres, from the seam: its top stays under the top third of the picture, seen from above.
  const beamGeometry = new THREE.PlaneGeometry(1, 3).translate(0, 1.5, 0)
  const beamMaterial = additive(0xffd9a0, { map: beamMap, side: THREE.DoubleSide })
  const beam = new THREE.Group()
  beam.name = "beam"
  beam.position.y = seam

  for (const turn of [0, Math.PI / 2]) {
    const plane = new THREE.Mesh(beamGeometry, beamMaterial)
    plane.rotation.y = turn
    beam.add(plane)
  }

  // The bolt stands before the camera, drawn from the first frame, dark until it strikes.
  const boltShape = boltGeometry()
  const boltMaterial = additive(0xbfe0ff, { vertexColors: true, side: THREE.DoubleSide })
  const boltMesh = new THREE.Mesh(boltShape, boltMaterial)
  boltMesh.name = "bolt"
  boltMesh.frustumCulled = false
  const boltLine = boltShape.getAttribute("position") as THREE.BufferAttribute
  const span = new Float32Array(9)
  const widths = Float32Array.from({ length: BOLT_SECTIONS }, (_, at) => BOLT_WIDTH * (0.5 + (0.5 * at) / (BOLT_SECTIONS - 1)))
  const reaches = Float32Array.from({ length: BOLT_SECTIONS }, (_, at) => BOLT_REACH * (0.3 + 0.7 * Math.sin((Math.PI * at) / (BOLT_SECTIONS - 1))))
  const made = new Set<Thing>()
  const keep = (...things: (Thing | null)[]) => things.forEach((thing) => thing && made.add(thing))

  keep(floorGeometry, floorMaterial, lineMap, ledgeGeometry, ledgeMaterial, beamMap, beamGeometry, beamMaterial, boltShape, boltMaterial)
  keep(fadeMap)
  pivot.add(light, ledge, beam)
  scene.add(floor, sky, key, key.target, fill, pivot, boltMesh)

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60)
  const steps = { landed: deferred(), lifted: deferred(), struck: deferred() }
  let aspect = 1
  let rise = 0
  let distance = placeCamera(camera, aspect)
  let arrived = false
  let elapsed = 0
  let from = 0
  let standing = false
  let up = false
  let asked = false
  let shakeAt = -1
  let bonusAsked = false
  let openedAt = -1
  let bonusAt = -1
  let disposed = false
  let model: THREE.Object3D | null = null
  let mixer: THREE.AnimationMixer | null = null
  let idle: THREE.AnimationAction | null = null
  let lid: THREE.AnimationAction | null = null
  let lidSeconds = 0
  const glow: THREE.MeshStandardMaterial[] = []

  /** Without its model the room stays empty: the steps go on all the same, the drops are the player's. */
  const giveUp = (error: unknown) => {
    if (disposed) return

    console.warn("Cannot show the crate", error)

    for (const step of Object.values(steps)) step.resolve()
  }

  /** The opening begins, the shake over: the idle fades out of the way of the clip of the lid. */
  const begin = () => {
    openedAt = elapsed
    idle?.fadeOut(0.15)
    lid?.reset().play()
  }

  /** The crate was told to open and stands: it shakes from this frame, and its lid moves once the shake is over. */
  const start = () => {
    if (shakeAt < 0) shakeAt = elapsed
  }

  /** The bolt bent anew: from over the top of the picture, as the camera stands, down onto the seam, straying to either side as the step wills. */
  const bend = (step: number) => {
    const line = boltLine.array as Float32Array
    const top = frameTop(distance, rise, 0) + 0.3

    for (let at = 0; at < BOLT_SECTIONS; at++) {
      const x = at === 0 || at === BOLT_SECTIONS - 1 ? 0 : boltOffset(at, step) * reaches[at]!
      const y = top + (beam.position.y - top) * boltDrop(at)
      span[1] = span[4] = span[7] = y
      span[0] = x - widths[at]!
      span[3] = x
      span[6] = x + widths[at]!
      line.set(span, at * 9)
    }

    boltLine.needsUpdate = true
  }

  const receive = (gltf: GltfResource) => {
    const object = gltf.scene

    if (disposed) return object.traverse((node) => held(node).forEach((thing) => thing?.dispose()))
    // The pivot of the model stands `base` over the ground its lowest point rests on.
    object.position.y = shape.base
    copies(object.getObjectByName("glow"), glow, made)
    object.traverse((node) => {
      const mesh = node as THREE.Mesh

      if (!mesh.isMesh) return

      mesh.castShadow = true
      // Drawn from above the frame too, where its shaders are compiled out of sight.
      mesh.frustumCulled = false
      keep(...held(mesh))
    })
    // The ledge hugs the body where the lid meets it, measured with the crate standing on the floor: the measures of a crate reach to what sticks out of it.
    object.updateMatrixWorld(true)
    const body = new THREE.Box3().setFromObject(object.getObjectByName("body") ?? object)
    const width = body.max.x - body.min.x
    ledge.scale.set(width + LEDGE * 2, LEDGE, body.max.z - body.min.z + LEDGE * 2)
    ledge.position.set((body.min.x + body.max.x) / 2, body.max.y - LEDGE / 2 - 0.002, (body.min.z + body.max.z) / 2)
    ledge.visible = true
    light.position.y = body.max.y + LIGHT_OVER_SEAM
    beam.position.y = body.max.y

    for (const plane of beam.children) plane.scale.x = width * 0.8

    pivot.add(object)
    model = object
    const player = new THREE.AnimationMixer(object)
    mixer = player
    const clips = new Map<string, THREE.AnimationAction>((gltf.animations ?? []).map((clip) => [clip.name, player.clipAction(clip)]))
    idle = clips.get("idle") ?? null
    idle?.setLoop(THREE.LoopRepeat, Infinity).play()
    lid = clips.get("opening") ?? clips.get("open") ?? null
    if (lid) lid.setLoop(THREE.LoopOnce, 1).clampWhenFinished = true
    lidSeconds = lid?.getClip().duration ?? 0
    from = frameTop(distance, 0, Math.hypot(shape.halfX, shape.halfZ)) + 0.3
    elapsed = 0
    arrived = true
  }

  const timer = setTimeout(() => giveUp(new Error(`The model of the crate never came in ${LOAD_SECONDS} seconds`)), LOAD_SECONDS * 1000)
  load(`${ROOT}/chest-${style}.glb`)
    .then(receive, giveUp)
    .finally(() => clearTimeout(timer))

  const frame = (next: number) => {
    if (disposed || !(next > 0)) return

    aspect = next
    rise = risen(openedAt < 0 ? -1 : elapsed - openedAt, lidSeconds)
    distance = placeCamera(camera, aspect, rise)
  }

  const tick = (dt: number) => {
    if (disposed || !arrived) return

    elapsed += dt
    const waited = elapsed - SETTLED_SECONDS

    if (waited >= 0 && !standing) {
      standing = true
      steps.landed.resolve()
    }
    // Asked before it stood, the shake begins as it does, and the lid once the shake is over.
    if (asked && shakeAt < 0 && waited >= 0) start()
    if (asked && shakeAt >= 0 && openedAt < 0 && elapsed - shakeAt >= SHAKE_SECONDS) begin()
    const sinceOpen = openedAt < 0 ? -1 : elapsed - openedAt
    const sinceShake = shakeAt < 0 ? -1 : elapsed - shakeAt
    pivot.position.set(shakeAside(sinceShake), fallHeight(elapsed, from), 0)
    pivot.rotation.y = crateYaw(elapsed) + shakeTurn(sinceShake)
    mixer?.update(dt)

    if (openedAt >= 0 && !up && (!lid || lid.time >= lidSeconds)) {
      up = true
      steps.lifted.resolve()
    }
    // Asked before the lid is up, the strike comes as it is: the bolt, the flash and the flare of the seam take their time from there.
    if (bonusAsked && bonusAt < 0 && up) bonusAt = elapsed
    const sinceBonus = bonusAt < 0 ? -1 : elapsed - bonusAt
    const beamAt = beamLevel(sinceOpen)
    const again = flare(sinceBonus)
    const flash = bonusFlash(sinceBonus)
    // After the flare of its opening, the light of an open crate settles low; a strike flares it again.
    const after = afterglow(sinceOpen)
    const flares = flare(sinceOpen) + again
    // A crate that waits is dark in its seam but for the cue of its button; told to open, it shakes with its seam at its brightest; open, its seam keeps its glow whole, and the flare of its opening takes over the shake.
    const waiting = Math.max(cue.read(dt, openedAt < 0), FLARE * shakeGlow(sinceShake), openedAt < 0 ? 0 : 1)
    const level = waiting + HELD * beamAt * after + FLARE * flares
    const step = Math.floor(elapsed * 60)
    light.intensity = SEAM_CANDELA * level
    key.intensity = KEY_CANDELA * (1 + KEY_FLASH * flash)
    sky.intensity = SKY * (1 + SKY_FLASH * flash)
    fill.intensity = FILL * (1 + FILL_FLASH * flash)

    for (const material of glow) material.emissiveIntensity = material.userData.fullest * Math.min(1, waiting * after * (1 + FLARE * flares))

    ledgeMaterial.opacity = level
    beamMaterial.opacity = beamAt * Math.min(1, after + again)
    beam.scale.y = Math.max(0.001, THREE.MathUtils.smoothstep(sinceOpen, 0, lidSeconds))
    beam.scale.x = beam.scale.z = 1 + BEAM_SWELL * again
    if (boltLevel(sinceBonus) > 0) bend(step)
    boltMaterial.opacity = boltLevel(sinceBonus) * boltFlicker(step)
    rise = risen(sinceOpen, lidSeconds)
    distance = placeCamera(camera, aspect, rise)
    if (sinceBonus >= BONUS_SECONDS) steps.struck.resolve()
  }

  const open = () => {
    if (!disposed && !asked) {
      asked = true
      // On a crate that stands, the shake begins with the asking: its lid follows it, and its light keeps the time of its clip.
      if (standing) start()
    }

    return steps.lifted.promise
  }

  const bonus = () => {
    if (!disposed && !bonusAsked) {
      bonusAsked = true
      if (up) bonusAt = elapsed
    }

    return steps.struck.promise
  }

  const cue = createCrateCue()

  const dispose = () => {
    if (disposed) return

    disposed = true
    clearTimeout(timer)

    for (const step of Object.values(steps)) step.resolve()

    mixer?.stopAllAction()
    if (model) mixer?.uncacheRoot(model)
    model?.removeFromParent()

    for (const thing of made) thing.dispose()

    scene.clear()
  }

  return {
    scene,
    camera,
    frame,
    tick,
    settled: () => steps.landed.promise,
    open,
    bonus,
    ...cue,
    dispose,
  }
}

export type CrateStage = ReturnType<typeof createCrateStage>

export const createCrateOpening = (canvas: HTMLCanvasElement, style: CrateStyle, options: CrateOpeningOptions = {}): CrateOpening => {
  // First: without a WebGL context nothing is made, and nothing is left to free. The renderer of the game takes no `alpha`: the room makes its own, under the same claim.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !!options.transparent })
  // Nothing is waited for before the renderer is said to draw there: a canvas given to two renderers has the later one own it.
  claimCanvas(canvas, renderer)
  // The dark of the room keeps its shades; the light of the seam rolls off to white instead of clipping.
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  if (options.transparent) renderer.setClearAlpha(0)
  const stage = createCrateStage(style, (file) => new GLTFLoader().loadAsync(file), options)

  let disposed = false
  let frame = 0
  let width = 0
  let height = 0
  let last = performance.now()

  const resize = () => {
    if (disposed) return

    width = canvas.clientWidth
    height = canvas.clientHeight

    if (!width || !height) return

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    stage.frame(width / height)
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  const tick = (now: number) => {
    if (disposed) return

    frame = requestAnimationFrame(tick)
    // Away for long, the player comes back to a crate still falling, not to one already landed.
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
    last = now
    stage.tick(dt)
    if (width && height) renderer.render(stage.scene, stage.camera)
  }

  frame = requestAnimationFrame(tick)

  return {
    settled: stage.settled,
    open: stage.open,
    bonus: stage.bonus,
    // The cue by its name: the stage holds the pair of the cue spread over it.
    cue: stage.cue,
    dispose: () => {
      if (disposed) return

      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      stage.dispose()
      // The canvas is leaving: its context goes back now, not when collected, unless a later renderer took it.
      releaseRenderer(canvas, renderer)
    },
  }
}
