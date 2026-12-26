// Minimal PNG codec shared by the character preview and verification tools.
// Decodes 8-bit non-interlaced PNG files (grey, RGB, palette, grey+alpha,
// RGBA) to RGBA8 and encodes RGBA8 PNG files.

import { deflateSync, inflateSync } from 'node:zlib'

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index += 1) {
    let value = index
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    }
    table[index] = value >>> 0
  }
  return table
})()

function crc32(buffer: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function paeth(a: number, b: number, c: number) {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  if (pb <= pc) return b
  return c
}

/** A decoded image: 8-bit RGBA, row major. */
export interface Image {
  width: number
  height: number
  data: Uint8Array
}

export function decodePng(buffer: Buffer): Image {
  let offset = 8
  let width = 0
  let height = 0
  let colorType = 6
  let bitDepth = 8
  let palette: Buffer | null = null
  let transparency: Buffer | null = null
  const idat: Buffer[] = []

  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
      if (data[12] !== 0) throw new Error('interlaced PNG is not supported')
    } else if (type === 'PLTE') {
      palette = data
    } else if (type === 'tRNS') {
      transparency = data
    } else if (type === 'IDAT') {
      idat.push(data)
    } else if (type === 'IEND') {
      break
    }
    offset += length + 12
  }
  if (bitDepth !== 8) throw new Error(`unsupported PNG bit depth ${bitDepth}`)

  // An unknown colour type gives NaN sizes, rejected by the allocation below.
  const channels = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[
    colorType
  ]!
  const stride = width * channels
  const raw = inflateSync(Buffer.concat(idat))
  const pixels = new Uint8Array(stride * height)

  for (let row = 0; row < height; row += 1) {
    const filter = raw[row * (stride + 1)]
    const source = row * (stride + 1) + 1
    const target = row * stride
    for (let index = 0; index < stride; index += 1) {
      const left = index >= channels ? pixels[target + index - channels] : 0
      const up = row > 0 ? pixels[target - stride + index] : 0
      const upLeft =
        row > 0 && index >= channels
          ? pixels[target - stride + index - channels]
          : 0
      const value = raw[source + index]
      let restored = value
      if (filter === 1) restored = value + left
      else if (filter === 2) restored = value + up
      else if (filter === 3) restored = value + ((left + up) >> 1)
      else if (filter === 4) restored = value + paeth(left, up, upLeft)
      pixels[target + index] = restored & 0xff
    }
  }

  const rgba = new Uint8Array(width * height * 4)
  for (let index = 0; index < width * height; index += 1) {
    if (colorType === 6) {
      rgba.set(pixels.subarray(index * 4, index * 4 + 4), index * 4)
    } else if (colorType === 2) {
      rgba.set(pixels.subarray(index * 3, index * 3 + 3), index * 4)
      rgba[index * 4 + 3] = 255
    } else if (colorType === 0) {
      const grey = pixels[index]
      rgba.set([grey, grey, grey, 255], index * 4)
    } else if (colorType === 4) {
      const grey = pixels[index * 2]
      rgba.set([grey, grey, grey, pixels[index * 2 + 1]], index * 4)
    } else if (colorType === 3) {
      const entry = pixels[index]
      rgba.set(
        [
          palette![entry * 3],
          palette![entry * 3 + 1],
          palette![entry * 3 + 2],
          transparency && entry < transparency.length
            ? transparency[entry]
            : 255,
        ],
        index * 4,
      )
    }
  }
  return { width, height, data: rgba }
}

export function encodePng(width: number, height: number, rgba: Uint8Array) {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let row = 0; row < height; row += 1) {
    raw[row * (stride + 1)] = 0
    Buffer.from(rgba.buffer, rgba.byteOffset + row * stride, stride).copy(
      raw,
      row * (stride + 1) + 1,
    )
  }
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body))
    return Buffer.concat([length, body, crc])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
