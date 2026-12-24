#!/usr/bin/env node
// In-engine verification of the character base model in a real WebGL browser.
//
// It boots the Vite dev server, opens the real game page in headless Chromium
// (software WebGL through ANGLE/SwiftShader works too), lets `App` create the
// `Game` and its run, then checks and measures the character that the engine
// draws:
//
//   - the GLB loads through `AssetManager` -> `ModelLoader` -> `ModelFactory`
//     (no console error, no failed request), both FPS and TPS rigs resolve
//     their 78 bones, 6 region meshes and every clip (`character-base.glb`);
//   - the clip API runs on the real GLB (`playClip`, `restart`, `stopClip`);
//   - the third-person view at gameplay camera distance (4.9 m behind the
//     shoulder, FOV 78) draws the model at the projected height, and its
//     silhouette is measured: proportions, neck indent, legs gap, symmetry,
//     luminance contrast against the terrain/sky and material families read
//     in the rendered pixels (gameplay-distance silhouette validation);
//   - the first-person view with the camera looking down draws the body with
//     the head region hidden and no character pixel in the upper screen;
//   - the production build (`npm run build` + `vite preview`) also loads the
//     GLB and draws the character without the dev handle.
//
// The browser drives the game through the dev-only handle that `App` exposes
// on `window.__pixelSiegeGame` when `import.meta.env.DEV` is true.
//
// Requirements: `npm install` and `npx playwright install chromium`.
//
// Usage:
//   node tools/character/verify-character-in-engine.ts [--write]
//     [--theme=boreal] [--url=http://127.0.0.1:5173] [--no-build]
//
// `--write` stores the screenshots and the silhouette sheet in
// `public/assets/models/character/previews/`.

import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decodePng, encodePng } from './png.ts'
import type { Image } from './png.ts'
import type { Browser, BrowserType, Page } from 'playwright'
import type { Mesh, Object3D, PerspectiveCamera } from 'three'

type ViewMode = 'first-person' | 'third-person'

interface CharacterRig {
  root: Object3D
  bones: Map<string, unknown>
  clips: Map<string, unknown>
  regions: Map<string, unknown>
  activeAction: { time: number }
  isRegionVisible(region: string): boolean
  playClip(name: string, options: { loop?: boolean; restart?: boolean }): void
  update(dt: number): void
  getBone(name: string): Object3D
  stopClip(): void
  resetPose(): void
}

/**
 * What the checks read from the dev handle `window.__pixelSiegeGame`. Declared
 * here rather than imported: the script only sees the running page.
 */
interface PageGame {
  state: string
  disposed: boolean
  characterReady: unknown
  weaponReady: unknown
  characterLoadError: unknown
  movementSystem: unknown
  trainSystem: unknown
  world: object
  worldView?: { group: Object3D }
  destructionView?: { group: Object3D }
  lightsView?: { group: Object3D }
  skyView?: { group: Object3D }
  weaponView?: { group: Object3D }
  sceneManager: { add(object: Mesh): void }
  cameraController: { setWorld(world: null): void }
  cameraManager: { camera: PerspectiveCamera }
  renderer: {
    applyTheme(theme: object): void
    render(cameraManager: PageGame['cameraManager']): void
    webgl: {
      domElement: HTMLCanvasElement
      info: {
        render: { calls: number; triangles: number }
        programs?: unknown[] | null
      }
    }
  }
  characterView: {
    loaded: boolean
    firstPerson: CharacterRig
    thirdPerson: CharacterRig
    setArmsVisible(visible: boolean): void
  }
  player: {
    position: { x: number; y: number; z: number }
    pitch: number
    yaw: number
    setViewMode(mode: ViewMode): void
    setPosture(posture: 'standing'): void
  }
  startRun(): void
  stop(): void
  update(dt: number): void
  render(): void
}

declare global {
  interface Window {
    __pixelSiegeGame: PageGame
  }
}

interface Box {
  minX: number
  maxX: number
  minY: number
  maxY: number
  width: number
  height: number
}

interface Pixels {
  width: number
  height: number
  mask: Uint8Array
  count: number
}
/** A mask known to contain the character. */
type Area = Pixels & { bbox: Box }
type Mask = Area | (Pixels & { bbox: null })

type Rgb = number[]

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const VITE_BIN = join(ROOT, 'node_modules/vite/bin/vite.js')
const PREVIEWS_DIR = join(
  ROOT,
  'public',
  'assets',
  'models',
  'character',
  'previews',
)
const GLB_PATH = '/assets/models/character/character-base.glb'

const VIEWPORT = Object.freeze({ width: 1280, height: 720 })
const DEV_PORT = 5179
const PREVIEW_PORT = 4174

const MODEL_HEIGHT = 1.78
const MODEL_SHOULDER_SPAN = 0.61
const REQUIRED_BONES = 78
const REQUIRED_CLIPS = 87
// The first load builds the whole generated map in software WebGL.
const LOAD_TIMEOUT_MS = 180000
const REQUIRED_REGIONS = 6

const CHROMIUM_ARGS = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
]

// Bands of the silhouette as fractions of its height, measured from the feet.
const SILHOUETTE_BANDS = Object.freeze([
  { name: 'sole', at: 0.01 },
  { name: 'boot', at: 0.07 },
  { name: 'shin', at: 0.19 },
  { name: 'knee', at: 0.35 },
  { name: 'thigh', at: 0.45 },
  { name: 'hip', at: 0.54 },
  { name: 'waist', at: 0.62 },
  { name: 'chest', at: 0.71 },
  { name: 'shoulder', at: 0.79 },
  { name: 'neck', at: 0.855 },
  { name: 'head', at: 0.94 },
])

const LEGS_GAP_RANGE = Object.freeze([0.08, 0.45])

const failures: string[] = []
const notes: string[] = []

function check(condition: boolean, label: string, detail?: string) {
  if (condition) {
    console.log(`  ok   ${label}${detail ? ` — ${detail}` : ''}`)
  } else {
    console.log(`  FAIL ${label}${detail ? ` — ${detail}` : ''}`)
    failures.push(label)
  }
}

function round(value: number, digits = 2) {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

// --- Arguments -------------------------------------------------------------

function parseArgs(argv: string[]) {
  const args = {
    write: false,
    build: true,
    theme: 'boreal',
    url: null as string | null,
  }
  for (const arg of argv) {
    if (arg === '--write') args.write = true
    else if (arg === '--no-build') args.build = false
    else if (arg.startsWith('--theme=')) args.theme = arg.slice(8)
    else if (arg.startsWith('--url=')) args.url = arg.slice(6)
    else throw new Error(`Unknown argument: ${arg}`)
  }
  return args
}

/** Playwright's own Chromium, or the installed Chrome when it is missing. */
async function launchBrowser(chromium: BrowserType) {
  try {
    return await chromium.launch({ args: CHROMIUM_ARGS })
  } catch {
    return chromium.launch({ args: CHROMIUM_ARGS, channel: 'chrome' })
  }
}

// --- Servers ---------------------------------------------------------------

function startServer(args: string[], port: number) {
  const child = spawn(process.execPath, [VITE_BIN, ...args], {
    cwd: ROOT,
    stdio: 'ignore',
    env: { ...process.env, FORCE_COLOR: '0' },
  })
  return {
    child,
    stop() {
      if (!child.killed) child.kill('SIGTERM')
    },
  }
}

async function waitForServer(url: string, timeoutMs = 30000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // server not up yet
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 200))
  }
  throw new Error(`Server did not answer at ${url}`)
}

// --- Image analysis --------------------------------------------------------

function sRGBToLinear(value: number) {
  const channel = value / 255
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4
}

function relativeLuminance(r: number, g: number, b: number) {
  return (
    0.2126 * sRGBToLinear(r) +
    0.7152 * sRGBToLinear(g) +
    0.0722 * sRGBToLinear(b)
  )
}

function contrastRatio(pixelA: Rgb, pixelB: Rgb) {
  const a = relativeLuminance(...(pixelA as [number, number, number]))
  const b = relativeLuminance(...(pixelB as [number, number, number]))
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

function pixelAt(image: Image, x: number, y: number): Rgb {
  const index = (y * image.width + x) * 4
  return [image.data[index]!, image.data[index + 1]!, image.data[index + 2]!]
}

// Silhouette = pixels that changed when the character representation was
// hidden and the same frame was rendered again.
function buildMask(shown: Image, hidden: Image, tolerance = 2): Mask {
  const { width, height } = shown
  const mask = new Uint8Array(width * height)
  let count = 0
  let minX = width
  let maxX = -1
  let minY = height
  let maxY = -1
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4
      const delta = Math.max(
        Math.abs(shown.data[index]! - hidden.data[index]!),
        Math.abs(shown.data[index + 1]! - hidden.data[index + 1]!),
        Math.abs(shown.data[index + 2]! - hidden.data[index + 2]!),
      )
      if (delta <= tolerance) continue
      mask[y * width + x] = 1
      count += 1
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  if (count === 0) return { width, height, mask, count, bbox: null }
  return {
    width,
    height,
    mask,
    count,
    bbox: {
      minX,
      maxX,
      minY,
      maxY,
      width: maxX - minX + 1,
      height: maxY - minY + 1,
    },
  }
}

function rowRuns(area: Area, y: number) {
  const runs: [number, number][] = []
  let start = -1
  for (let x = 0; x < area.width; x += 1) {
    const filled = area.mask[y * area.width + x] === 1
    if (filled && start < 0) start = x
    if (!filled && start >= 0) {
      runs.push([start, x - 1])
      start = -1
    }
  }
  if (start >= 0) runs.push([start, area.width - 1])
  return runs
}

function bandRow(area: Area, fractionFromFeet: number) {
  const { minY, maxY } = area.bbox
  const span = maxY - minY
  return Math.round(maxY - fractionFromFeet * span)
}

function measureSymmetry(area: Area) {
  const { mask, width } = area
  const centreX = (area.bbox.minX + area.bbox.maxX) / 2
  let intersection = 0
  let union = 0
  for (let y = area.bbox.minY; y <= area.bbox.maxY; y += 1) {
    for (let x = area.bbox.minX; x <= area.bbox.maxX; x += 1) {
      const mirrored = Math.round(2 * centreX - x)
      const here = mask[y * width + x] === 1
      const there =
        mirrored >= 0 && mirrored < width && mask[y * width + mirrored] === 1
      if (here || there) union += 1
      if (here && there) intersection += 1
    }
  }
  return union > 0 ? intersection / union : 0
}

function measureLegsGap(area: Area) {
  const [low, high] = LEGS_GAP_RANGE as readonly [number, number]
  const from = bandRow(area, high)
  const to = bandRow(area, low)
  let rows = 0
  let rowsWithGap = 0
  let maxGap = 0
  for (let y = from; y <= to; y += 1) {
    rows += 1
    const runs = rowRuns(area, y)
    if (runs.length < 2) continue
    rowsWithGap += 1
    const gap = runs[1]![0] - runs[0]![1] - 1
    if (gap > maxGap) maxGap = gap
  }
  return {
    rows,
    rowsWithGap,
    ratio: rows > 0 ? rowsWithGap / rows : 0,
    maxGapPx: maxGap,
  }
}

function measureContrast(area: Area, shown: Image, hidden: Image) {
  let total = 0
  let sum = 0
  let lowContrast = 0
  const colourSum = [0, 0, 0]
  const backgroundSum = [0, 0, 0]
  for (let y = area.bbox.minY; y <= area.bbox.maxY; y += 1) {
    for (let x = area.bbox.minX; x <= area.bbox.maxX; x += 1) {
      if (area.mask[y * area.width + x] !== 1) continue
      const character = pixelAt(shown, x, y)
      const background = pixelAt(hidden, x, y)
      const ratio = contrastRatio(character, background)
      sum += ratio
      total += 1
      if (ratio < 1.2) lowContrast += 1
      for (let channel = 0; channel < 3; channel += 1) {
        colourSum[channel]! += character[channel]!
        backgroundSum[channel]! += background[channel]!
      }
    }
  }
  return {
    mean: total > 0 ? sum / total : 0,
    lowContrastShare: total > 0 ? lowContrast / total : 1,
    colour: colourSum.map((value) => Math.round(value / Math.max(total, 1))),
    background: backgroundSum.map((value) =>
      Math.round(value / Math.max(total, 1)),
    ),
  }
}

// Mean colour of the silhouette over a horizontal band. `keepRun` selects
// horizontal runs of the band (for example the outer runs, which are the
// hanging hands on the thigh band).
function bandMeanColour(
  area: Area,
  shown: Image,
  fraction: number,
  halfSpan = 0.02,
  keepRun: ((index: number, count: number) => boolean) | null = null,
) {
  const top = bandRow(area, Math.min(0.999, fraction + halfSpan))
  const bottom = bandRow(area, Math.max(0, fraction - halfSpan))
  const sum = [0, 0, 0]
  let total = 0
  for (let y = top; y <= bottom; y += 1) {
    const runs = rowRuns(area, y)
    runs.forEach(([from, to], index) => {
      if (keepRun && !keepRun(index, runs.length)) return
      for (let x = from; x <= to; x += 1) {
        const pixel = pixelAt(shown, x, y)
        for (let channel = 0; channel < 3; channel += 1) {
          sum[channel]! += pixel[channel]!
        }
        total += 1
      }
    })
  }
  return total > 0 ? sum.map((value) => Math.round(value / total)) : [0, 0, 0]
}

function colourText(colour: Rgb) {
  return `rgb(${colour.join(',')})`
}

// Colour rules read from the rendered pixels. The engine lights the character
// with the theme sun and a hemisphere light tinted by the sky, so the rules
// check colour relationships (hue direction, relative brightness) instead of
// the raw texture values.
const isWarmSkin = (c: Rgb) =>
  c[0]! > c[1]! + 8 && c[1]! > c[2]! + 5 && c[0]! >= 55
const isOliveFabric = (c: Rgb) => c[1]! > c[0]! && c[1]! > c[2]! && c[1]! >= 24
const isDarkLeather = (c: Rgb) =>
  c[0]! >= c[2]! && c[0]! < 80 && c[1]! - c[0]! <= 2 && c[0]! - c[2]! >= 2
const isDarkHair = (c: Rgb) => c[0]! >= c[2]! && Math.max(...c) < 70

// --- Silhouette sheet ------------------------------------------------------

function cropPixels(image: Image, bbox: Box, margin: number) {
  const minX = Math.max(0, bbox.minX - margin)
  const minY = Math.max(0, bbox.minY - margin)
  const maxX = Math.min(image.width - 1, bbox.maxX + margin)
  const maxY = Math.min(image.height - 1, bbox.maxY + margin)
  return {
    minX,
    minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  }
}

// Three side-by-side panels: the in-engine crop, its silhouette mask and the
// mask over the material classification, each with a 2 px border.
function renderSilhouetteSheet(shown: Image, area: Area) {
  const margin = 18
  const crop = cropPixels(shown, area.bbox, margin)
  const gap = 8
  const border = 2
  const sheetWidth = crop.width * 3 + gap * 2
  const sheetHeight = crop.height
  const output = new Uint8Array(sheetWidth * sheetHeight * 4)
  const fill = (panel: number, x: number, y: number, colour: Rgb) => {
    const px = panel * (crop.width + gap) + x
    if (px < 0 || px >= sheetWidth) return
    const out = (y * sheetWidth + px) * 4
    output[out] = colour[0]!
    output[out + 1] = colour[1]!
    output[out + 2] = colour[2]!
    output[out + 3] = 255
  }
  for (let y = 0; y < sheetHeight; y += 1) {
    for (let x = 0; x < crop.width; x += 1) {
      const sx = crop.minX + x
      const sy = crop.minY + y
      const inside =
        sx <= shown.width - 1 &&
        sy <= shown.height - 1 &&
        area.mask[sy * shown.width + sx] === 1
      // Panel 0: the engine frame.
      fill(0, x, y, inside ? pixelAt(shown, sx, sy) : [24, 26, 30])
      // Panel 1: the silhouette mask.
      fill(1, x, y, inside ? [236, 238, 242] : [24, 26, 30])
      // Panel 2: the mask with its outline.
      const isBorder =
        inside &&
        (x === 0 ||
          y === 0 ||
          x === crop.width - 1 ||
          y === crop.height - 1 ||
          area.mask[sy * shown.width + sx - 1] !== 1 ||
          area.mask[sy * shown.width + sx + 1] !== 1 ||
          area.mask[(sy - 1) * shown.width + sx] !== 1 ||
          area.mask[(sy + 1) * shown.width + sx] !== 1)
      fill(
        2,
        x,
        y,
        isBorder ? [255, 92, 92] : inside ? [70, 74, 82] : [24, 26, 30],
      )
    }
  }
  // 2 px frame around each panel.
  for (let y = 0; y < sheetHeight; y += 1) {
    for (let x = 0; x < crop.width; x += 1) {
      const edge =
        x < border ||
        y < border ||
        x >= crop.width - border ||
        y >= sheetHeight - border
      if (!edge) continue
      for (let panel = 0; panel < 3; panel += 1) {
        fill(panel, x, y, [10, 11, 13])
      }
    }
  }
  return encodePng(sheetWidth, sheetHeight, output)
}

// --- Page harness ----------------------------------------------------------

async function prepareRun(page: Page, themeId: string) {
  return page.evaluate(async (requestedTheme) => {
    const game = window.__pixelSiegeGame
    await Promise.all([game.characterReady, game.weaponReady])
    game.stop()

    const view = game.characterView
    const renderer = game.renderer
    const player = game.player
    if (!game.player) throw new Error('the run did not create a player')

    // The checks measure the character alone on flat ground: no world, sky,
    // weapon or gameplay movement, player at the origin looking towards -Z.
    for (const scenery of [
      game.worldView,
      game.destructionView,
      game.lightsView,
      game.skyView,
      game.weaponView,
    ]) {
      if (scenery) scenery.group.visible = false
    }
    // Without a layout the game leaves the sky and its lights alone.
    Object.defineProperty(game.world, 'layout', { value: null })
    game.movementSystem = null
    game.trainSystem = null
    game.cameraController.setWorld(null)
    // The game update shows the weapon view again: take it out of the scene.
    game.weaponView?.group.removeFromParent()
    view.setArmsVisible(true)
    // The HUD would hide part of the frame the silhouette is read from.
    for (const node of document.querySelectorAll<HTMLElement>(
      '.app-canvas ~ *',
    )) {
      node.style.display = 'none'
    }
    Object.assign(player.position, { x: 0, y: 0, z: 0 })
    player.yaw = 0

    const THREE = await import('/node_modules/.vite/deps/three.js')
    const { THEMES } = await import('/src/game/data/themes.ts')
    const theme = THEMES.find((entry) => entry.id === requestedTheme)
    if (!theme) throw new Error(`unknown theme: ${requestedTheme}`)
    renderer.applyTheme(theme)

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.ground[0]) }),
    )
    ground.name = 'verification-ground'
    ground.rotation.x = -Math.PI / 2
    ground.position.set(player.position.x, 0, player.position.z)
    game.sceneManager.add(ground)

    const tps = view.thirdPerson
    const fps = view.firstPerson

    // Clip API on the real GLB.
    tps.playClip('anim-run-forward', { loop: true })
    tps.update(0.18)
    const runLegPitch = tps.getBone('leg_upper_left').rotation.x
    tps.playClip('anim-run-forward', { loop: true, restart: true })
    tps.update(0.05)
    const restartTime = tps.activeAction.time
    tps.stopClip()
    tps.resetPose()
    // The silhouette contract is measured on the model rest pose, not on a
    // frame of the idle clip the view would play.
    tps.playClip = () => {}

    return {
      state: game.state,
      disposed: game.disposed,
      loaded: view.loaded,
      loadError: game.characterLoadError
        ? String(game.characterLoadError)
        : null,
      bones: { fps: fps.bones.size, tps: tps.bones.size },
      clips: { fps: fps.clips.size, tps: tps.clips.size },
      regions: [...fps.regions.keys()].sort(),
      theme: { id: theme.id, sky: theme.sky, ground: theme.ground[0] },
      runLegPitch,
      restartTime,
      headHiddenInFps: !fps.isRegionVisible('head'),
    }
  }, themeId)
}

function frameInPage(page: Page) {
  return page.evaluate(() => {
    const game = window.__pixelSiegeGame
    game.update(1 / 60)
    game.render()
    const info = game.renderer.webgl.info
    return {
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      programs: info.programs?.length ?? 0,
    }
  })
}

async function captureView(
  page: Page,
  { view, pitch }: { view: ViewMode; pitch: number },
) {
  const projection = await page.evaluate(
    ({ mode, viewPitch }) => {
      const game = window.__pixelSiegeGame
      const player = game.player
      player.setViewMode(mode)
      player.setPosture('standing')
      player.pitch = viewPitch
      game.update(1 / 60)
      game.render()
      const camera = game.cameraManager.camera
      camera.updateMatrixWorld()
      const canvas = game.renderer.webgl.domElement
      const project = (x: number, y: number, z: number): [number, number] => {
        const Vector3 = camera.position.constructor as new (
          x: number,
          y: number,
          z: number,
        ) => typeof camera.position
        const vector = new Vector3(x, y, z)
        vector.project(camera)
        return [
          (vector.x * 0.5 + 0.5) * canvas.width,
          (0.5 - vector.y * 0.5) * canvas.height,
        ]
      }
      const px = player.position.x
      const py = player.position.y
      const pz = player.position.z
      const feet = project(px, py, pz)
      const head = project(px, py + 1.78, pz)
      const characterView = game.characterView
      return {
        canvas: { width: canvas.width, height: canvas.height },
        cameraPosition: [
          camera.position.x,
          camera.position.y,
          camera.position.z,
        ],
        fov: camera.fov,
        feet,
        head,
        projectedHeight: feet[1] - head[1],
        visible: {
          fps: characterView.firstPerson.root.visible,
          tps: characterView.thirdPerson.root.visible,
        },
        headHiddenInFps: !characterView.firstPerson.isRegionVisible('head'),
        drawCalls: game.renderer.webgl.info.render.calls,
        triangles: game.renderer.webgl.info.render.triangles,
      }
    },
    { mode: view, viewPitch: pitch },
  )
  const shown = await page.screenshot({ type: 'png' })
  await page.evaluate((mode) => {
    const game = window.__pixelSiegeGame
    const view = game.characterView
    const rig = mode === 'first-person' ? view.firstPerson : view.thirdPerson
    rig.root.visible = false
    game.render()
  }, view)
  const hidden = await page.screenshot({ type: 'png' })
  await page.evaluate((mode) => {
    const game = window.__pixelSiegeGame
    const view = game.characterView
    const rig = mode === 'first-person' ? view.firstPerson : view.thirdPerson
    rig.root.visible = true
    game.render()
  }, view)
  return { projection, shown, hidden }
}

// Second-player view: the character is turned 180° on the same gameplay
// camera so its front faces the camera, the way another player seen head-on
// is lit (front towards the sun, like a character walking towards the
// viewer). The pose rotation is restored by the next frame.
async function captureFrontView(page: Page) {
  await page.evaluate(() => {
    const game = window.__pixelSiegeGame
    const root = game.characterView.thirdPerson.root
    root.rotation.y = Math.PI
    game.renderer.render(game.cameraManager)
  })
  const shown = await page.screenshot({ type: 'png' })
  await page.evaluate(() => {
    const game = window.__pixelSiegeGame
    game.characterView.thirdPerson.root.visible = false
    game.renderer.render(game.cameraManager)
  })
  const hidden = await page.screenshot({ type: 'png' })
  await page.evaluate(() => {
    const game = window.__pixelSiegeGame
    game.characterView.thirdPerson.root.visible = true
    game.update(1 / 60)
    game.render()
  })
  return { shown, hidden }
}

// --- Production build check -------------------------------------------------

async function verifyProductionBuild(browser: Browser) {
  console.log('\nProduction build')
  await new Promise<void>((resolvePromise, rejectPromise) => {
    const child = spawn(process.execPath, [VITE_BIN, 'build'], {
      cwd: ROOT,
      stdio: 'ignore',
      env: { ...process.env, FORCE_COLOR: '0' },
    })
    child.on('error', rejectPromise)
    child.on('exit', (code) =>
      code === 0
        ? resolvePromise()
        : rejectPromise(new Error(`vite build exited with ${code}`)),
    )
  })
  const server = startServer(
    [
      'preview',
      '--host',
      '127.0.0.1',
      '--strictPort',
      '--port',
      String(PREVIEW_PORT),
    ],
    PREVIEW_PORT,
  )
  try {
    const url = `http://127.0.0.1:${PREVIEW_PORT}/`
    await waitForServer(url)
    const page = await browser.newPage({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
    })
    const problems: string[] = []
    let glbStatus: number | null = null
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text())
    })
    page.on('pageerror', (error) => problems.push(error.message))
    page.on('response', (response) => {
      if (response.url().endsWith(GLB_PATH)) glbStatus = response.status()
    })
    await page.goto(url, { waitUntil: 'load', timeout: LOAD_TIMEOUT_MS })
    // Through the menu, as a player: JOUER, SOLO, deploy.
    await page.getByRole('button', { name: /^JOUER/ }).click()
    await page.getByRole('button', { name: /^SOLO/ }).click()
    await page.locator('button[type="submit"]').click()
    await page.waitForTimeout(10000)
    const shot = decodePng(await page.screenshot({ type: 'png' }))
    let drawn = 0
    for (let index = 0; index < shot.data.length; index += 4) {
      if (shot.data[index] + shot.data[index + 1] + shot.data[index + 2] > 12) {
        drawn += 1
      }
    }
    const hasHook = await page.evaluate(() => '__pixelSiegeGame' in window)
    check(
      problems.length === 0,
      'no console error in the production page',
      problems.join(' | '),
    )
    check(
      glbStatus === 200,
      'character-base.glb served to the production page',
      `status ${glbStatus}`,
    )
    check(!hasHook, 'dev handle stripped from the production build')
    check(
      drawn > 500,
      'production build draws the character',
      `${drawn} non-black pixels`,
    )
    await page.close()
  } finally {
    server.stop()
  }
}

// --- Main ------------------------------------------------------------------

async function main() {
  const args = parseArgs(process.argv.slice(2))
  let chromium
  try {
    ;({ chromium } = await import('playwright'))
  } catch {
    throw new Error(
      'Playwright is missing: run `npm install` then `npx playwright install chromium`.',
    )
  }
  let server: ReturnType<typeof startServer> | null = null
  let baseUrl = args.url
  if (!baseUrl) {
    server = startServer(
      ['--host', '127.0.0.1', '--strictPort', '--port', String(DEV_PORT)],
      DEV_PORT,
    )
    baseUrl = `http://127.0.0.1:${DEV_PORT}/`
    await waitForServer(baseUrl)
  }

  const browser = await launchBrowser(chromium)
  try {
    console.log('In-engine load')
    const page = await browser.newPage({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
    })
    const consoleErrors: string[] = []
    const requestFailures: string[] = []
    // Filled by the response listener; the cast keeps the declared type.
    let glbResponse = null as { status: number; contentType: string } | null
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })
    page.on('pageerror', (error) => consoleErrors.push(error.message))
    page.on('requestfailed', (request) =>
      requestFailures.push(
        `${request.url()} ${request.failure()?.errorText ?? ''}`.trim(),
      ),
    )
    page.on('response', (response) => {
      if (response.url().endsWith(GLB_PATH)) {
        glbResponse = {
          status: response.status(),
          contentType: response.headers()['content-type'] ?? '',
        }
      }
    })

    await page.goto(baseUrl, { waitUntil: 'load', timeout: LOAD_TIMEOUT_MS })
    await page.waitForFunction(() => window.__pixelSiegeGame, null, {
      timeout: LOAD_TIMEOUT_MS,
    })
    // The app opens on the menu: start the run it would start.
    await page.evaluate(() => window.__pixelSiegeGame.startRun())
    await page.waitForFunction(
      () =>
        Boolean(
          window.__pixelSiegeGame &&
          !window.__pixelSiegeGame.disposed &&
          window.__pixelSiegeGame.characterReady,
        ),
      null,
      { timeout: LOAD_TIMEOUT_MS },
    )

    const info = await prepareRun(page, args.theme)
    const tpsFrame = await frameInPage(page)
    const tps = await captureView(page, {
      view: 'third-person',
      pitch: 0,
    })
    const front = await captureFrontView(page)
    const fpsAhead = await captureView(page, {
      view: 'first-person',
      pitch: 0,
    })
    const fpsDown = await captureView(page, {
      view: 'first-person',
      pitch: -0.95,
    })

    check(info.disposed === false, 'the game instance is live')
    check(
      info.state === 'playing',
      'a run starts from the menu state',
      info.state,
    )
    check(
      info.loadError === null,
      'no character load error',
      info.loadError ?? '',
    )
    check(
      glbResponse?.status === 200,
      'character-base.glb loaded by the page',
      `status ${glbResponse?.status}`,
    )
    check(
      consoleErrors.length === 0 && requestFailures.length === 0,
      'no console error and no failed request',
      [...consoleErrors, ...requestFailures].join(' | '),
    )
    check(info.loaded === true, 'PlayerCharacterView loaded both rigs')
    check(
      info.bones.fps === REQUIRED_BONES && info.bones.tps === REQUIRED_BONES,
      `both rigs resolve their ${REQUIRED_BONES} bones`,
      `fps ${info.bones.fps}, tps ${info.bones.tps}`,
    )
    check(
      info.regions.length === REQUIRED_REGIONS,
      `${REQUIRED_REGIONS} region meshes on each rig`,
      info.regions.join(', '),
    )
    check(
      info.clips.fps === REQUIRED_CLIPS && info.clips.tps === REQUIRED_CLIPS,
      `${REQUIRED_CLIPS} clips embedded in the GLB`,
      `fps ${info.clips.fps}, tps ${info.clips.tps}`,
    )
    check(
      Math.abs(info.runLegPitch) > 0.2,
      'anim-run-forward drives the rig bone in engine',
      `leg_upper_left pitch ${round(info.runLegPitch, 4)} rad`,
    )
    check(
      Math.abs(info.restartTime - 0.05) < 0.001,
      'playClip(restart) rewinds the active clip',
      `action time ${round(info.restartTime, 4)} s`,
    )
    check(
      tpsFrame.drawCalls > 0 && tpsFrame.triangles > 0,
      'the WebGL renderer draws the scene',
      `${tpsFrame.drawCalls} calls, ${tpsFrame.triangles} triangles`,
    )

    // --- Third-person gameplay distance ---
    console.log('\nThird-person view at gameplay distance')
    const shown = decodePng(tps.shown)
    const hidden = decodePng(tps.hidden)
    const tpsArea = buildMask(shown, hidden)
    const tpsProjection = tps.projection
    check(
      tps.projection.visible.tps && !tps.projection.visible.fps,
      'only the third-person rig is visible in third person',
    )
    check(
      Boolean(tpsArea.bbox),
      'the character is drawn at the player position',
    )
    if (!tpsArea.bbox) throw new Error('no character silhouette in TPS')

    const expectedHeightPx = tpsProjection.projectedHeight
    const heightRatio = tpsArea.bbox.height / expectedHeightPx
    const metresPerPixel = MODEL_HEIGHT / expectedHeightPx
    const aspect = tpsArea.bbox.width / tpsArea.bbox.height
    const expectedAspect = MODEL_SHOULDER_SPAN / MODEL_HEIGHT

    console.log(
      `  silhouette ${tpsArea.bbox.width}x${tpsArea.bbox.height} px ` +
        `(${tpsArea.count} px, ${round((tpsArea.count / (tpsArea.bbox.width * tpsArea.bbox.height)) * 100, 1)} % fill)`,
    )
    console.log(
      `  camera at ${tpsProjection.cameraPosition.map((value) => round(value, 2)).join(', ')} m, fov ${tpsProjection.fov}°, ` +
        `expected height ${round(expectedHeightPx, 1)} px, measured ${tpsArea.bbox.height} px`,
    )
    check(
      Math.abs(heightRatio - 1) <= 0.12,
      'projected height matches the 1.78 m model at the gameplay camera distance',
      `${round(heightRatio * 100, 1)} % of the pinhole projection`,
    )
    console.log(
      `  silhouette aspect ${round(aspect, 3)} (shoulder span / height ${round(expectedAspect, 3)})`,
    )

    const bands = SILHOUETTE_BANDS.map((band) => {
      const y = bandRow(tpsArea, band.at)
      const runs = rowRuns(tpsArea, y)
      const runWidths = runs.map(([from, to]) => to - from + 1)
      const widthPx = runWidths.reduce((sum, value) => sum + value, 0)
      return {
        ...band,
        y,
        runs: runWidths,
        widthPx,
        widthM: widthPx * metresPerPixel,
      }
    })
    console.log('  band       runs  width px  width m  run widths px')
    for (const band of bands) {
      console.log(
        `  ${band.name.padEnd(10)} ${String(band.runs.length).padStart(4)}  ${String(band.widthPx).padStart(8)}  ${round(band.widthM, 3)}   ${band.runs.join(' + ')}`,
      )
    }
    // Every name asked below is in `SILHOUETTE_BANDS`.
    const bandAt = (name: string) => bands.find((band) => band.name === name)!
    const shoulderBand = bandAt('shoulder')
    const neckBand = bandAt('neck')
    const headBand = bandAt('head')
    const widestBand = bands.reduce((best, band) =>
      band.widthPx > best.widthPx ? band : best,
    )
    check(
      neckBand.widthM < shoulderBand.widthM * 0.75 &&
        neckBand.widthM < headBand.widthM,
      'silhouette reads head → neck indent → shoulders',
      `neck ${round(neckBand.widthM, 3)} m, head ${round(headBand.widthM, 3)} m, shoulders ${round(shoulderBand.widthM, 3)} m`,
    )
    check(
      widestBand === shoulderBand,
      'the shoulder line is the widest band of the silhouette',
      `${widestBand.name} ${round(widestBand.widthM, 3)} m`,
    )
    check(
      Math.abs(shoulderBand.widthM - MODEL_SHOULDER_SPAN) <= 0.08,
      'measured shoulder width matches the 0.61 m contract',
      `${round(shoulderBand.widthM, 3)} m`,
    )
    check(
      bandAt('chest').runs.length >= 3 || bandAt('waist').runs.length >= 3,
      'the arms read as separate limbs beside the torso',
      `chest ${bandAt('chest').runs.length} runs, waist ${bandAt('waist').runs.length} runs`,
    )
    check(
      bandAt('thigh').runs.length >= 3,
      'both hands read beside the legs at hand height',
      `${bandAt('thigh').runs.length} runs at the thigh band`,
    )

    const legsGap = measureLegsGap(tpsArea)
    console.log(
      `  legs gap: ${legsGap.rowsWithGap}/${legsGap.rows} rows split, max gap ${legsGap.maxGapPx} px (${round(legsGap.maxGapPx * metresPerPixel, 3)} m)`,
    )
    check(
      legsGap.ratio >= 0.5 && legsGap.maxGapPx >= 2,
      'legs separate and read as two limbs',
      `${round(legsGap.ratio * 100, 1)} % of the leg rows`,
    )

    const symmetry = measureSymmetry(tpsArea)
    console.log(`  symmetry IoU ${round(symmetry, 3)}`)
    check(
      symmetry >= 0.85,
      'silhouette is symmetric around the body axis',
      `IoU ${round(symmetry, 3)}`,
    )

    const contrast = measureContrast(tpsArea, shown, hidden)
    console.log(
      `  contrast: mean ${round(contrast.mean, 2)}:1, ${round(contrast.lowContrastShare * 100, 1)} % of pixels under 1.2:1 ` +
        `(character ${contrast.colour.join(',')} against ${contrast.background.join(',')})`,
    )
    check(
      contrast.mean >= 1.5 && contrast.lowContrastShare <= 0.2,
      'character stands out from the terrain and sky backdrop',
      `${round(contrast.mean, 2)}:1 mean`,
    )

    const headColour = bandMeanColour(tpsArea, shown, 0.93, 0.03)
    const chestColour = bandMeanColour(tpsArea, shown, 0.68, 0.05)
    const bootColour = bandMeanColour(tpsArea, shown, 0.06, 0.03)
    const soleColour = bandMeanColour(tpsArea, shown, 0.01, 0.01)
    const handColour = bandMeanColour(
      tpsArea,
      shown,
      0.42,
      0.04,
      (index, count) => count >= 3 && (index === 0 || index === count - 1),
    )
    console.log('  materials read at gameplay distance:')
    console.log(`    hair (head)    ${colourText(headColour)}`)
    console.log(`    olive (chest)  ${colourText(chestColour)}`)
    console.log(`    leather (boot) ${colourText(bootColour)}`)
    console.log(`    rubber (sole)  ${colourText(soleColour)}`)
    console.log(`    skin (hands)   ${colourText(handColour)}`)
    check(
      isDarkHair(headColour),
      'hair reads on the back of the head',
      colourText(headColour),
    )
    check(
      isOliveFabric(chestColour),
      'olive fabric reads on the torso',
      colourText(chestColour),
    )
    check(
      isDarkLeather(bootColour),
      'dark leather reads on the boots',
      colourText(bootColour),
    )
    check(
      isWarmSkin(handColour),
      'bare hands read at hand height',
      colourText(handColour),
    )
    check(
      Math.max(...soleColour) < Math.max(...bootColour),
      'the rubber soles read darker than the leather boots',
      colourText(soleColour),
    )

    // --- Second-player front view at gameplay distance ---
    console.log('\nFront view at gameplay distance (other player)')
    const frontShown = decodePng(front.shown)
    const frontHidden = decodePng(front.hidden)
    const frontArea = buildMask(frontShown, frontHidden)
    check(Boolean(frontArea.bbox), 'the character is drawn from the front')
    if (frontArea.bbox) {
      const frontHeadColour = bandMeanColour(frontArea, frontShown, 0.93, 0.03)
      const frontChestColour = bandMeanColour(frontArea, frontShown, 0.68, 0.05)
      console.log(
        `  head ${colourText(frontHeadColour)}, torso ${colourText(frontChestColour)}`,
      )
      check(
        isWarmSkin(frontHeadColour),
        'skin reads on the face from the front',
        colourText(frontHeadColour),
      )
      check(
        isOliveFabric(frontChestColour),
        'olive fabric reads on the torso from the front',
        colourText(frontChestColour),
      )
      check(
        Math.abs(frontArea.bbox.height - tpsArea.bbox.height) <= 6,
        'the front view has the same gameplay-distance height as the rear view',
        `${frontArea.bbox.height} px vs ${tpsArea.bbox.height} px`,
      )
    }

    // --- First-person views ---
    console.log('\nFirst-person views')
    const fpsAheadShown = decodePng(fpsAhead.shown)
    const fpsAheadArea = buildMask(fpsAheadShown, decodePng(fpsAhead.hidden))
    const fpsDownShown = decodePng(fpsDown.shown)
    const fpsDownArea = buildMask(fpsDownShown, decodePng(fpsDown.hidden))
    check(
      fpsDown.projection.visible.fps && !fpsDown.projection.visible.tps,
      'only the first-person rig is visible in first person',
    )
    check(
      fpsDown.projection.headHiddenInFps,
      'the head region is hidden in the first-person rig',
    )
    check(
      Boolean(fpsAheadArea.bbox) && Boolean(fpsDownArea.bbox),
      'the first-person body is drawn looking ahead and looking down',
    )
    if (fpsAheadArea.bbox && fpsDownArea.bbox) {
      const aheadTopShare = fpsAheadArea.bbox.minY / fpsAheadShown.height
      const downTopShare = fpsDownArea.bbox.minY / fpsDownShown.height
      const downSides =
        fpsDownArea.bbox.minX > 2 &&
        fpsDownArea.bbox.maxX < fpsDownShown.width - 3
      console.log(
        `  looking ahead: ${fpsAheadArea.bbox.width}x${fpsAheadArea.bbox.height} px ` +
          `(${fpsAheadArea.count} px) from ${round(aheadTopShare * 100, 1)} % of the screen height`,
      )
      console.log(
        `  looking down:  ${fpsDownArea.bbox.width}x${fpsDownArea.bbox.height} px ` +
          `(${fpsDownArea.count} px) from ${round(downTopShare * 100, 1)} % of the screen height`,
      )
      check(
        aheadTopShare > 0.45,
        'looking ahead only the framed arms show, in the lower part of the view',
        `top at ${round(aheadTopShare * 100, 1)} % of the screen`,
      )
      check(
        downTopShare < aheadTopShare &&
          fpsDownArea.count > fpsAheadArea.count * 2,
        'looking down reveals the body (torso, legs, feet)',
        `${fpsAheadArea.count} px ahead vs ${fpsDownArea.count} px down`,
      )
      check(
        downSides && downTopShare > 0.2,
        'the visible body stays inside the viewport (no camera clipping)',
        `bbox x ${fpsDownArea.bbox.minX}..${fpsDownArea.bbox.maxX}, top ${round(downTopShare * 100, 1)} %`,
      )
    }

    // --- Artifacts ---
    if (args.write) {
      mkdirSync(PREVIEWS_DIR, { recursive: true })
      writeFileSync(
        join(PREVIEWS_DIR, 'character-base-in-engine-tps.png'),
        tps.shown,
      )
      writeFileSync(
        join(PREVIEWS_DIR, 'character-base-in-engine-front.png'),
        front.shown,
      )
      writeFileSync(
        join(PREVIEWS_DIR, 'character-base-in-engine-fps.png'),
        fpsDown.shown,
      )
      writeFileSync(
        join(PREVIEWS_DIR, 'character-base-silhouette-gameplay.png'),
        renderSilhouetteSheet(shown, tpsArea),
      )
      console.log(
        `\nWrote previews to ${PREVIEWS_DIR}: character-base-in-engine-tps.png, character-base-in-engine-front.png, character-base-in-engine-fps.png, character-base-silhouette-gameplay.png`,
      )
    }

    await page.close()

    if (args.build) {
      await verifyProductionBuild(browser)
    }
  } finally {
    await browser.close()
    server?.stop()
  }

  console.log('\nSummary')
  for (const note of notes) console.log(`  note ${note}`)
  if (failures.length > 0) {
    console.error(`\n${failures.length} check(s) failed:`)
    for (const failure of failures) console.error(`  - ${failure}`)
    process.exitCode = 1
  } else {
    console.log('All in-engine character checks passed.')
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
