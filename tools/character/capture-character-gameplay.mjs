#!/usr/bin/env node
// Captures the character base in the running game (a real WebGL page) and
// verifies that the exported `.glb` is loaded and drawn by the in-game
// runtime:
//
//   running app frame (third-person gameplay camera, 1280x720)
//     -> public/assets/models/character/previews/gameplay/character-base-tps.png
//   first-person frames of the running app (dev handle, looking ahead and
//   looking down at the body)
//     -> public/assets/models/character/previews/gameplay/character-base-fps.png
//     -> public/assets/models/character/previews/gameplay/character-base-fps-lookdown.png
//   gameplay-distance review frames (front and side, same 4.9 m / 78 deg
//   camera geometry, driven through the game rendering stack)
//     -> public/assets/models/character/previews/gameplay/character-base-front.png
//     -> public/assets/models/character/previews/gameplay/character-base-side.png
//
// Usage:
//   npm run dev                              # or: npm run build && npm run preview
//   npm run character:capture                # checks http://localhost:5173/
//   node tools/character/capture-character-gameplay.mjs --url http://localhost:4173/
//
// The review frames import the game modules from the Vite dev server, so they
// are only captured on a dev server; against a production build (`vite
// preview`) the script only verifies and screenshots the app frame.
//
// A Chromium/Chrome executable is required: `CHROME_PATH`, or one of the usual
// binary names on PATH. The browser is driven over the Chrome DevTools
// Protocol with the Node built-in WebSocket, so the script adds no dependency.

import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const OUTPUT_DIR = join(
  ROOT,
  'public',
  'assets',
  'models',
  'character',
  'previews',
  'gameplay',
)
const DEFAULT_URL = 'http://localhost:5173/'
const VIEWPORT = Object.freeze({ width: 1280, height: 720 })
const CAMERA_DISTANCE = 4.9
const CAMERA_FOV = 78
const CHARACTER_HEIGHT = 1.78
const MIN_CHARACTER_PIXELS = 1000
const BROWSER_CANDIDATES = [
  'chrome-headless-shell',
  'chromium',
  'chromium-browser',
  'google-chrome',
  'google-chrome-stable',
]

// Review views of the character base, in character space (metres, feet at
// the origin, the model faces -Z). Each view keeps the vertical field of view
// and the distance of the third-person gameplay camera.
const REVIEW_VIEWS = Object.freeze([
  {
    name: 'front',
    file: 'character-base-front.png',
    camera: [0, 0.89, -CAMERA_DISTANCE],
    target: [0, 0.89, 0],
  },
  {
    name: 'side',
    file: 'character-base-side.png',
    camera: [CAMERA_DISTANCE, 0.89, 0],
    target: [0, 0.89, 0],
  },
])

// First-person views of the running app. No input system exists yet, so the
// player view is driven through the dev-only game handle the app exposes
// (`window.__pixelSiegeGame`): these views are only captured on a dev server.
const FIRST_PERSON_VIEWS = Object.freeze([
  { name: 'forward', pitch: 0, file: 'character-base-fps.png' },
  { name: 'look-down', pitch: -1.2, file: 'character-base-fps-lookdown.png' },
])

function parseArguments(argv) {
  const options = { url: DEFAULT_URL }
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--url' && argv[index + 1]) {
      options.url = argv[index + 1]
      index += 1
    }
  }
  return options
}

function delay(milliseconds) {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, milliseconds))
}

function findBrowser() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  const directories = (process.env.PATH ?? '').split(':').filter(Boolean)
  for (const candidate of BROWSER_CANDIDATES) {
    for (const directory of directories) {
      const path = join(directory, candidate)
      if (existsSync(path)) return path
    }
  }
  throw new Error('No Chromium/Chrome executable found: set CHROME_PATH to one')
}

function launchBrowser() {
  const executable = findBrowser()
  const headlessShell = executable.includes('headless-shell')
  const args = [
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--remote-debugging-port=0',
    `--window-size=${VIEWPORT.width},${VIEWPORT.height}`,
    'about:blank',
  ]
  if (!headlessShell) args.unshift('--headless=new')

  const child = spawn(executable, args, { stdio: ['ignore', 'pipe', 'pipe'] })
  const endpoint = new Promise((resolveEndpoint, rejectEndpoint) => {
    let buffer = ''
    const timer = setTimeout(() => {
      rejectEndpoint(new Error('The browser did not open a DevTools endpoint'))
    }, 30000)
    child.stderr.on('data', (chunk) => {
      buffer += chunk.toString()
      const match = buffer.match(/DevTools listening on (ws:\/\/\S+)/)
      if (match) {
        clearTimeout(timer)
        resolveEndpoint(match[1])
      }
    })
    child.on('exit', (code) => {
      clearTimeout(timer)
      rejectEndpoint(new Error(`The browser exited early (code ${code})`))
    })
  })
  return { child, endpoint }
}

function connectDevTools(endpoint) {
  return new Promise((resolveConnection, rejectConnection) => {
    const socket = new WebSocket(endpoint)
    const pending = new Map()
    const listeners = new Map()
    let nextId = 0

    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data)
      if (message.id !== undefined) {
        const entry = pending.get(message.id)
        if (!entry) return
        pending.delete(message.id)
        if (message.error) {
          entry.reject(new Error(`${entry.method}: ${message.error.message}`))
        } else {
          entry.resolve(message.result)
        }
        return
      }
      for (const handler of listeners.get(message.method) ?? []) {
        handler(message.params, message.sessionId)
      }
    })
    socket.addEventListener('error', () => {
      rejectConnection(new Error('The DevTools connection failed'))
    })
    socket.addEventListener('open', () => {
      resolveConnection({
        send(method, params = {}, sessionId) {
          const id = (nextId += 1)
          const payload = { id, method, params }
          if (sessionId) payload.sessionId = sessionId
          return new Promise((resolveCall, rejectCall) => {
            pending.set(id, {
              resolve: resolveCall,
              reject: rejectCall,
              method,
            })
            socket.send(JSON.stringify(payload))
          })
        },
        on(method, handler) {
          const handlers = listeners.get(method) ?? []
          handlers.push(handler)
          listeners.set(method, handlers)
        },
        once(method, sessionId = null, timeout = 30000) {
          return new Promise((resolveOnce, rejectOnce) => {
            const timer = setTimeout(() => {
              rejectOnce(new Error(`Timed out waiting for ${method}`))
            }, timeout)
            const handler = (params, eventSession) => {
              if (sessionId && eventSession !== sessionId) return
              clearTimeout(timer)
              resolveOnce(params)
            }
            const handlers = listeners.get(method) ?? []
            handlers.push(handler)
            listeners.set(method, handlers)
          })
        },
        close() {
          socket.close()
        },
      })
    })
  })
}

async function openPage(client, url) {
  const { targetId } = await client.send('Target.createTarget', {
    url: 'about:blank',
  })
  const { sessionId } = await client.send('Target.attachToTarget', {
    targetId,
    flatten: true,
  })
  const send = (method, params) => client.send(method, params, sessionId)
  const page = {
    send,
    responses: new Map(),
    pageErrors: [],
    consoleErrors: [],
  }
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Network.enable')
  await send('Emulation.setDeviceMetricsOverride', {
    width: VIEWPORT.width,
    height: VIEWPORT.height,
    deviceScaleFactor: 1,
    mobile: false,
  })
  client.on('Network.responseReceived', (params, eventSession) => {
    if (eventSession === sessionId) {
      page.responses.set(params.response.url, params.response.status)
    }
  })
  client.on('Runtime.exceptionThrown', (params, eventSession) => {
    if (eventSession === sessionId) {
      page.pageErrors.push(
        params.exceptionDetails?.exception?.description ??
          params.exceptionDetails?.text ??
          'unknown page error',
      )
    }
  })
  client.on('Runtime.consoleAPICalled', (params, eventSession) => {
    if (eventSession === sessionId && params.type === 'error') {
      page.consoleErrors.push(
        params.args.map((arg) => arg.value ?? arg.description).join(' '),
      )
    }
  })

  const loaded = client.once('Page.loadEventFired', sessionId)
  await send('Page.navigate', { url })
  await loaded
  return page
}

async function evaluate(page, expression) {
  const result = await page.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  })
  if (result.exceptionDetails) {
    throw new Error(
      result.exceptionDetails.exception?.description ??
        result.exceptionDetails.text,
    )
  }
  return result.result.value
}

// Source of the silhouette analysis shared by every capture: the frame is
// decoded in the page, then measured. A pixel belongs to the silhouette when
// its channels are not the black scene background; the hue families separate
// the olive fabric, the warm materials (skin, leather) and the neutral dark
// materials (gloves, boots, rubber, eyes) at gameplay distance.
const SILHOUETTE_STATS_SOURCE = `
  async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
    const bitmap = await createImageBitmap(
      new Blob([bytes], { type: 'image/png' }),
    )
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const context = canvas.getContext('2d')
    context.drawImage(bitmap, 0, 0)
    const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height)
    const width = bitmap.width
    const height = bitmap.height
    const rows = new Array(height).fill(0)
    let count = 0
    let minX = width
    let maxX = -1
    let minY = height
    let maxY = -1
    const materials = { olive: 0, warm: 0, neutral: 0, other: 0 }
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const offset = (y * width + x) * 4
        const r = data[offset]
        const g = data[offset + 1]
        const b = data[offset + 2]
        if (r + g + b <= 12) continue
        count += 1
        rows[y] += 1
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
        if (Math.abs(r - g) < 8 && Math.abs(g - b) < 10) materials.neutral += 1
        else if (g >= r && b < r) materials.olive += 1
        else if (r > g && g > b && r > 40) materials.warm += 1
        else materials.other += 1
      }
    }
    if (count === 0) {
      return { width, height, count: 0 }
    }
    let maxRowWidth = 0
    for (const row of rows) if (row > maxRowWidth) maxRowWidth = row
    // Rows above the shoulder line: head, neck and trapezius before the
    // silhouette widens to the shoulders.
    let headRows = 0
    for (let y = minY; y <= maxY; y += 1) {
      if (rows[y] > maxRowWidth * 0.5) break
      headRows += 1
    }
    const bands = []
    for (let band = 0; band < 10; band += 1) {
      const from = minY + Math.floor(((maxY - minY + 1) * band) / 10)
      const to = minY + Math.floor(((maxY - minY + 1) * (band + 1)) / 10)
      let bandMax = 0
      for (let y = from; y < to && y <= maxY; y += 1) {
        if (rows[y] > bandMax) bandMax = rows[y]
      }
      bands.push(bandMax)
    }
    return {
      width,
      height,
      count,
      boundingBox: { minX, minY, maxX, maxY },
      silhouetteHeight: maxY - minY + 1,
      silhouetteWidth: maxX - minX + 1,
      maxRowWidth,
      headRows,
      bands,
      materials,
    }
  }
`

async function captureFrame(page) {
  const { data } = await page.send('Page.captureScreenshot', { format: 'png' })
  const stats = await evaluate(
    page,
    `(${SILHOUETTE_STATS_SOURCE})(${JSON.stringify(data)})`,
  )
  return { data, stats }
}

function metresPerPixel() {
  const halfFov = (CAMERA_FOV * Math.PI) / 360
  return (2 * CAMERA_DISTANCE * Math.tan(halfFov)) / VIEWPORT.height
}

async function captureReviewViews(page) {
  const ready = await evaluate(
    page,
    `(async () => {
      try {
        const [{ Game }, { PLAYER_VIEWS }] = await Promise.all([
          import('/src/game/core/game.js'),
          import('/src/game/core/constants.js'),
        ])
        const canvas = document.createElement('canvas')
        canvas.style.cssText =
          'position:fixed;left:0;top:0;width:${VIEWPORT.width}px;height:${VIEWPORT.height}px;z-index:99999'
        document.body.appendChild(canvas)
        const game = new Game({
          canvas,
          width: ${VIEWPORT.width},
          height: ${VIEWPORT.height},
          pixelRatio: 1,
        })
        game.start()
        game.startRun()
        await game.characterReady
        game.stop()
        window.__characterReview = { game, PLAYER_VIEWS, canvas }
        return { ok: true }
      } catch (error) {
        return { ok: false, reason: String(error) }
      }
    })()`,
  )
  if (!ready.ok) return { captured: false, reason: ready.reason }

  const captures = []
  for (const view of REVIEW_VIEWS) {
    await evaluate(
      page,
      `(() => {
        const { game, PLAYER_VIEWS } = window.__characterReview
        game.player.setViewMode(PLAYER_VIEWS.THIRD_PERSON)
        game.player.yaw = 0
        game.player.pitch = 0
        game.update(1 / 60)
        const camera = game.cameraManager.camera
        camera.position.set(${view.camera.join(', ')})
        camera.lookAt(${view.target.join(', ')})
        camera.updateMatrixWorld()
        game.render()
      })()`,
    )
    await delay(150)
    const frame = await captureFrame(page)
    captures.push({ view, ...frame })
  }
  // The review canvas covers the app: release it so the later captures see
  // the running app again.
  await evaluate(
    page,
    `(() => {
      const review = window.__characterReview
      review?.game?.dispose()
      review?.canvas?.remove()
      delete window.__characterReview
    })()`,
  )
  return { captured: true, captures }
}

// Drives the player into the first-person view through the dev game handle
// and captures what the running app draws. Returns the frames with their
// silhouette measurements and the rig state read from the running game.
async function captureFirstPersonViews(page) {
  const ready = await evaluate(
    page,
    `(() => {
      const game = window.__pixelSiegeGame
      if (!game || !game.characterView || !game.characterView.loaded) {
        return { ok: false, reason: 'no dev game handle with a loaded character' }
      }
      if (!game.player) {
        return { ok: false, reason: 'the running game has no player' }
      }
      game.player.setViewMode('first-person')
      game.player.yaw = 0
      game.player.pitch = 0
      return { ok: true }
    })()`,
  )
  if (!ready.ok) return { captured: false, reason: ready.reason }

  const captures = []
  for (const view of FIRST_PERSON_VIEWS) {
    await evaluate(
      page,
      `(() => {
        const game = window.__pixelSiegeGame
        game.player.setViewMode('first-person')
        game.player.yaw = 0
        game.player.pitch = ${view.pitch}
        game.update(1 / 60)
        game.render()
      })()`,
    )
    await delay(250)
    const frame = await captureFrame(page)
    const rig = await evaluate(
      page,
      `(() => {
        const game = window.__pixelSiegeGame
        const view = game.characterView
        const camera = game.cameraManager.camera
        const player = game.player
        return {
          firstPerson: player.isFirstPersonView(),
          fpsVisible: view.firstPerson.root.visible,
          tpsVisible: view.thirdPerson.root.visible,
          fpsHeadVisible: view.firstPerson.isRegionVisible('head'),
          tpsHeadVisible: view.thirdPerson.isRegionVisible('head'),
          cameraMode: game.cameraManager.viewMode,
          camera: {
            x: camera.position.x,
            y: camera.position.y,
            z: camera.position.z,
          },
          player: {
            x: player.position.x,
            y: player.position.y,
            z: player.position.z,
          },
          fpsRootZ: view.firstPerson.root.position.z,
          tpsRootZ: view.thirdPerson.root.position.z,
          near: camera.near,
        }
      })()`,
    )
    captures.push({ view, ...frame, rig })
  }
  return { captured: true, captures }
}

async function main() {
  const options = parseArguments(process.argv.slice(2))
  const { child, endpoint } = launchBrowser()
  let client = null
  try {
    client = await connectDevTools(await endpoint)
    const page = await openPage(client, options.url)

    let characterResponse = null
    for (let attempt = 0; attempt < 60; attempt += 1) {
      for (const [url, status] of page.responses) {
        if (url.includes('character-base.glb')) {
          characterResponse = { url, status }
        }
      }
      if (characterResponse) break
      await delay(250)
    }
    await delay(2500)

    const appFrame = await captureFrame(page)
    mkdirSync(OUTPUT_DIR, { recursive: true })
    writeFileSync(
      join(OUTPUT_DIR, 'character-base-tps.png'),
      Buffer.from(appFrame.data, 'base64'),
    )

    const failures = []
    if (!characterResponse || characterResponse.status !== 200) {
      failures.push('The character-base.glb request was not successful')
    }
    for (const error of [...page.pageErrors, ...page.consoleErrors]) {
      failures.push(`Browser error: ${error}`)
    }
    if (appFrame.stats.count < MIN_CHARACTER_PIXELS) {
      failures.push('No character silhouette in the running app frame')
    }

    const size = metresPerPixel()
    const dash = '-'.repeat(64)
    console.log(dash)
    console.log(`URL: ${options.url}`)
    console.log(
      `GLB: ${characterResponse ? `${characterResponse.status} ${characterResponse.url}` : 'missing'}`,
    )
    console.log(
      `App frame: ${appFrame.stats.count} px, silhouette ${appFrame.stats.silhouetteWidth}x${appFrame.stats.silhouetteHeight} px in ${appFrame.stats.width}x${appFrame.stats.height}`,
    )
    console.log(
      `  -> public/assets/models/character/previews/gameplay/character-base-tps.png`,
    )
    console.log(
      `Expected gameplay height at ${CAMERA_DISTANCE} m / ${CAMERA_FOV} deg: ${(CHARACTER_HEIGHT / size).toFixed(0)} px`,
    )

    const review = await captureReviewViews(page)
    if (review.captured) {
      for (const capture of review.captures) {
        writeFileSync(
          join(OUTPUT_DIR, capture.view.file),
          Buffer.from(capture.data, 'base64'),
        )
        const stats = capture.stats
        console.log(`Review view ${capture.view.name}:`)
        console.log(
          `  silhouette ${stats.silhouetteWidth} x ${stats.silhouetteHeight} px, ${stats.count} px`,
        )
        console.log(
          `  height ${(stats.silhouetteHeight * size).toFixed(2)} m, widest row ${(stats.maxRowWidth * size).toFixed(2)} m, shoulder line after ${stats.headRows} rows (${(stats.headRows / stats.silhouetteHeight).toFixed(2)} of height)`,
        )
        console.log(`  row bands (px): ${stats.bands.join(' ')}`)
        console.log(`  materials (px): ${JSON.stringify(stats.materials)}`)
        console.log(
          `  -> public/assets/models/character/previews/gameplay/${capture.view.file}`,
        )
      }
    } else {
      console.log(
        `Review views skipped (no dev-server modules at this URL): ${review.reason}`,
      )
    }

    const firstPerson = await captureFirstPersonViews(page)
    if (firstPerson.captured) {
      for (const capture of firstPerson.captures) {
        writeFileSync(
          join(OUTPUT_DIR, capture.view.file),
          Buffer.from(capture.data, 'base64'),
        )
        const stats = capture.stats
        const rig = capture.rig
        console.log(`First-person view ${capture.view.name}:`)
        console.log(
          `  silhouette ${stats.count} px, box ${stats.silhouetteWidth} x ${stats.silhouetteHeight} px, rows ${stats.boundingBox.minY}..${stats.boundingBox.maxY} of ${stats.height}, columns ${stats.boundingBox.minX}..${stats.boundingBox.maxX} of ${stats.width}`,
        )
        console.log(`  row bands (px): ${stats.bands.join(' ')}`)
        console.log(`  materials (px): ${JSON.stringify(stats.materials)}`)
        console.log(
          `  rig: fpsVisible=${rig.fpsVisible} tpsVisible=${rig.tpsVisible} fpsHeadVisible=${rig.fpsHeadVisible} cameraMode=${rig.cameraMode} cameraY=${rig.camera.y.toFixed(2)} playerY=${rig.player.y.toFixed(2)} fpsRootZ=${rig.fpsRootZ.toFixed(2)} tpsRootZ=${rig.tpsRootZ.toFixed(2)}`,
        )
        console.log(
          `  -> public/assets/models/character/previews/gameplay/${capture.view.file}`,
        )
      }
    } else {
      console.log(`First-person views skipped: ${firstPerson.reason}`)
    }
    console.log(dash)

    if (failures.length > 0) {
      for (const failure of failures) console.error(failure)
      process.exitCode = 1
      return
    }
    console.log('Character loaded in game and drawn by the running app.')
  } finally {
    client?.close()
    child.kill()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
