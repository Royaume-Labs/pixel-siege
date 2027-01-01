/*
 * Rebuilds the gold zombie from the standard one: same body, bones and clips,
 * only the skin is recoloured, because the gold Blockbench export was unusable.
 *
 *   node tools/zombies/gold-from-standard.ts
 */
import { readFileSync, writeFileSync } from "node:fs"
import { deflateSync, inflateSync } from "node:zlib"

const SOURCE = "public/assets/models/enemies/zombie-standard.glb"
const TARGET = "public/assets/models/enemies/zombie-gold.glb"

/** The gilded tone of the treasury, from `GOLD_ZOMBIE.col`. */
const GOLD = [1, 0.831, 0.278] as const

interface Png {
  width: number
  height: number
  /** RGBA, one byte per channel. */
  data: Buffer
}

interface View {
  buffer: number
  byteOffset?: number
  byteLength: number
}

interface Gltf {
  images: { bufferView: number }[]
  bufferViews: View[]
  buffers: { byteLength: number }[]
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n

  for (let bit = 0; bit < 8; bit++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1

  return c >>> 0
})

const crc32 = (data: Buffer) => {
  let crc = 0xffffffff

  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8)

  return (crc ^ 0xffffffff) >>> 0
}

const chunk = (type: string, data: Buffer) => {
  const head = Buffer.alloc(8)
  head.writeUInt32BE(data.length, 0)
  head.write(type, 4)
  const tail = Buffer.alloc(4)
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4, 8), data])), 0)
  return Buffer.concat([head, data, tail])
}

const decodePng = (png: Buffer): Png => {
  const width = png.readUInt32BE(16)
  const height = png.readUInt32BE(20)
  const depth = png[24]!
  const colorType = png[25]!

  if (depth !== 8 || (colorType !== 6 && colorType !== 2)) {
    throw new Error(`unsupported PNG: depth ${depth}, colour type ${colorType}`)
  }

  const channels = colorType === 6 ? 4 : 3
  const compressed: Buffer[] = []
  let at = 8

  while (at < png.length) {
    const length = png.readUInt32BE(at)
    const type = png.subarray(at + 4, at + 8).toString()

    if (type === "IDAT") compressed.push(png.subarray(at + 8, at + 8 + length))
    at += 12 + length
  }

  const raw = inflateSync(Buffer.concat(compressed))
  const data = Buffer.alloc(width * height * 4)
  const stride = width * channels

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))

    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? line[x - channels]! : 0
      const up = y > 0 ? raw[(y - 1) * (stride + 1) + 1 + x]! : 0
      const corner = x >= channels && y > 0 ? raw[(y - 1) * (stride + 1) + 1 + x - channels]! : 0

      const prediction =
        filter === 1
          ? left
          : filter === 2
            ? up
            : filter === 3
              ? (left + up) >> 1
              : filter === 4
                ? (() => {
                    const p = left + up - corner
                    const pa = Math.abs(p - left)
                    const pb = Math.abs(p - up)
                    const pc = Math.abs(p - corner)

                    return pa <= pb && pa <= pc ? left : pb <= pc ? up : corner
                  })()
                : 0

      line[x] = (line[x]! + prediction) & 0xff
    }

    for (let x = 0; x < width; x++) {
      line.copy(data, y * stride + x * 4, x * channels, x * channels + 3)
      data[y * stride + x * 4 + 3] = channels === 4 ? line[x * channels + 3]! : 0xff
    }
  }

  return { width, height, data }
}

const encodePng = ({ width, height, data }: Png) => {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)

  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    data.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }

  const head = Buffer.alloc(13)
  head.writeUInt32BE(width, 0)
  head.writeUInt32BE(height, 4)
  head[8] = 8
  head[9] = 6
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ])
}

const gild = ({ width, height, data }: Png): Png => {
  for (let at = 0; at < data.length; at += 4) {
    const r = data[at]!
    const g = data[at + 1]!
    const b = data[at + 2]!

    // Wounds and eyes stay bloody: a pixel ruled by its red channel is kept.
    if (r > 100 && r > g * 2 && r > b * 2) continue

    const shade = Math.min(255, Math.round((0.299 * r + 0.587 * g + 0.114 * b) * 1.15))
    data[at] = shade
    data[at + 1] = Math.round(shade * GOLD[1])
    data[at + 2] = Math.round(shade * GOLD[2])
  }

  return { width, height, data }
}

const glb = readFileSync(SOURCE)
const jsonLength = glb.readUInt32LE(12)
const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString()) as Gltf
const binAt = 20 + jsonLength + ((4 - (jsonLength % 4)) % 4)
const binLength = glb.readUInt32LE(binAt)
const binary = glb.subarray(binAt + 8, binAt + 8 + binLength)

if (json.images.length !== 1) throw new Error(`expected one image, got ${json.images.length}`)

const view = json.bufferViews[json.images[0]!.bufferView]!
const offset = view.byteOffset ?? 0
const gold = encodePng(gild(decodePng(binary.subarray(offset, offset + view.byteLength))))
const padding = (4 - (gold.length % 4)) % 4
const fresh = Buffer.concat([
  binary.subarray(0, offset),
  gold,
  Buffer.alloc(padding),
])

view.byteLength = gold.length
json.buffers[0]!.byteLength = fresh.length

const text = Buffer.concat([
  Buffer.from(JSON.stringify(json)),
  Buffer.alloc((4 - (JSON.stringify(json).length % 4)) % 4, " "),
])
const header = Buffer.alloc(20)

header.write("glTF", 0)
header.writeUInt32LE(2, 4)
header.writeUInt32LE(28 + text.length + fresh.length, 8)
header.writeUInt32LE(text.length, 12)
header.write("JSON", 16)

const binaryHead = Buffer.alloc(8)

binaryHead.writeUInt32LE(fresh.length, 0)
binaryHead.write("BIN\0", 4)
writeFileSync(TARGET, Buffer.concat([header, text, binaryHead, fresh]))
console.log(`zombie-gold.glb rebuilt from the standard zombie (${(fresh.length / 1e6).toFixed(1)} MB of binary)`)
