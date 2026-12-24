/*
 * Films every monster entrance into an .mp4 (needs ffmpeg).
 * Usage: `node tools/enemies/record-spawns.ts [output.mp4]`
 */
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const target = process.argv[2] ?? 'monster-spawns.mp4'
const server = await createServer({ server: { port: 5199 } })
await server.listen()
const browser = await chromium.launch({
  // Set when the Chromium at hand is not the one of the Playwright version.
  executablePath: process.env.CHROMIUM_PATH,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
})
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  })
  page.on('pageerror', (error) => console.error(error.message))
  await page.goto('http://localhost:5199/tools/enemies/spawn-showcase/')
  await page.waitForFunction(() => 'showcase' in window)
  await page.evaluate('window.showcase.ready')

  const ffmpeg = spawn(
    'ffmpeg',
    [
      ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30'],
      ['-i', '-', '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p'],
      ['-movflags', '+faststart', target],
    ].flat(),
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  let frames = 0
  while ((await page.evaluate('window.showcase.step()')) !== null) {
    const url = (await page.evaluate('window.showcase.frame()')) as string
    const image = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')
    if (!ffmpeg.stdin.write(image)) await once(ffmpeg.stdin, 'drain')
    if (++frames % 150 === 0) console.log(`${frames} frames`)
  }
  ffmpeg.stdin.end()
  await once(ffmpeg, 'close')
  console.log(`${target}: ${frames} frames`)
} finally {
  await browser.close()
  await server.close()
}
