/*
 * Paints a skin over the base texture of a weapon, on its own unwrapping:
 * every pixel keeps the shade of the one it covers, so the shapes still read.
 */
import type { SkinRarity } from '../data/skins.ts'

type Rgb = readonly [number, number, number]

/** Forest camouflage, darkest last. */
const CAMO: readonly Rgb[] = [
  [52, 74, 38],
  [104, 122, 58],
  [148, 132, 84],
  [38, 44, 30],
]
const NEON: readonly Rgb[] = [
  [255, 64, 220],
  [70, 235, 255],
]
const GEMS: readonly Rgb[] = [
  [255, 48, 72],
  [48, 160, 255],
  [52, 230, 140],
  [190, 90, 255],
]

/** A number of its own for each weapon, so its pattern is its own. */
export const seedOf = (text: string) =>
  [...text].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7)

const noise = (x: number, y: number, seed: number) => {
  let hash = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed) | 0
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177)
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296
}

/** Smooth noise, for the blobs of a camouflage. */
function blob(x: number, y: number, seed: number) {
  const left = Math.floor(x)
  const top = Math.floor(y)
  const ease = (t: number) => t * t * (3 - 2 * t)
  const across = ease(x - left)
  const down = ease(y - top)
  const row = (line: number) =>
    noise(left, line, seed) * (1 - across) +
    noise(left + 1, line, seed) * across
  return row(top) * (1 - down) + row(top + 1) * down
}

/** Engraved gold: each weapon takes one of these, shifted by its seed. */
const ENGRAVINGS: readonly ((x: number, y: number) => boolean)[] = [
  // Chevrons.
  (x, y) => (x + Math.abs((y % 8) - 4)) % 9 < 2,
  // Scales.
  (x, y) => Math.hypot((x % 8) - 4, (y % 6) - 3) > 3.4,
  // Lattice.
  (x, y) => (x + y) % 8 === 0 || (x - y + 8000) % 8 === 0,
  // Braid.
  (x, y) => Math.abs((y % 8) - 4 - Math.round(3 * Math.sin(x / 3))) < 1,
]

/**
 * Repaints `pixels` (RGBA) in place.
 * @returns The pixels that shine of their own, or `null` for a matte skin.
 */
export function paintSkin(
  pixels: Uint8ClampedArray,
  width: number,
  rarity: Exclude<SkinRarity, 'common'>,
  seed: number,
): Uint8ClampedArray | null {
  const glow = rarity === 'rare' ? null : new Uint8ClampedArray(pixels.length)
  const engraved = ENGRAVINGS[seed % ENGRAVINGS.length]!
  const gem = GEMS[seed % GEMS.length]!
  for (let at = 0; at < pixels.length; at += 4) {
    if (pixels[at + 3] === 0) continue
    const x = (at / 4) % width
    const y = Math.floor(at / 4 / width)
    const red = pixels[at]!
    const green = pixels[at + 1]!
    const blue = pixels[at + 2]!
    const light = (red * 0.3 + green * 0.59 + blue * 0.11) / 255
    // The coloured parts of the base model: wood, plastic, lamps.
    const accent = Math.max(red, green, blue) - Math.min(red, green, blue) > 70
    let color: Rgb
    let shade = 0.45 + light
    let shines: Rgb | null = null
    if (rarity === 'rare') {
      const tone =
        blob(x / 11, y / 5, seed) * 0.7 + blob(x / 5, y / 3, seed + 1) * 0.3
      color = CAMO[Math.min(3, Math.max(0, Math.floor(tone * 8 - 2)))]!
    } else if (rarity === 'epic') {
      // Dark violet, run through by lines of light.
      const line =
        (x + Math.floor(blob(x / 9, y / 7, seed) * 12)) % 17 === 0 ||
        (y % 11 === 5 && blob(x / 14, y, seed) > 0.55)
      color = accent ? [132, 62, 214] : [54, 34, 92]
      if (line) {
        color = shines = NEON[Math.floor(x / 34 + y / 11) % NEON.length]!
        shade = 1
      }
    } else {
      // Gold plate, the dark parts in black lacquer to set it off.
      const plate = accent || light > 0.3
      color = plate ? [255, 196, 58] : [58, 40, 26]
      const cut = engraved(x + (seed % 13), y + (seed % 7))
      if (cut) color = plate ? [150, 100, 24] : [224, 168, 52]
      shade = plate ? 0.55 + light * 0.8 : 0.8 + light
      if (accent && (x + seed) % 23 < 2 && y % 5 < 2) {
        color = shines = gem
        shade = 1
      } else if (plate && !cut && noise(x, y, seed) > 0.985) {
        color = shines = [255, 250, 215]
        shade = 1
      }
    }
    for (let channel = 0; channel < 3; channel++) {
      pixels[at + channel] = color[channel]! * shade
      if (glow) {
        // The rest keeps the faint glow every weapon has in the dark.
        glow[at + channel] = shines
          ? shines[channel]!
          : pixels[at + channel]! * 0.35
      }
    }
    if (glow) glow[at + 3] = 255
  }
  return glow
}
