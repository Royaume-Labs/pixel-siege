/*
 * One blue for every patch of the player, who comes from the new kingdom. The
 * deliveries draw them on red, which the game keeps for the taken kingdom.
 */
import { read, decode, type Gltf } from './glb-merge.ts'
import { decodePng, encodePng } from './png.ts'

/** The blue of the soldier's crown patch. */
const BLUE = [43, 64, 206] as const

const isRed = (r: number, g: number, b: number) =>
  r > 100 && g < 70 && b < 90 && r > 2 * g && r > 1.6 * b

type Loaded = { gltf: Gltf; data: Buffer }

/** Corners of the texture faces of a node and of what hangs under it. */
function facesOf({ gltf, data }: Loaded, index: number): number[][] {
  const node = gltf.nodes[index]!
  const own =
    node.mesh === undefined
      ? []
      : gltf.meshes[node.mesh]!.primitives.flatMap(({ attributes }) => {
          const uv = read(gltf, data, attributes.TEXCOORD_0!)
          // Four corners a face, two numbers a corner.
          return Array.from({ length: uv.length / 8 }, (_, at) =>
            uv.slice(at * 8, at * 8 + 8),
          )
        })
  return own.concat(
    (node.children ?? []).flatMap((child) => facesOf({ gltf, data }, child)),
  )
}

/**
 * Turn the red of the chosen nodes to the blue of the player, keeping the grain
 * of each face but not its tints: the same blue wherever the red was.
 */
export function playerBlue(
  source: Loaded,
  wanted: (name: string) => boolean = () => true,
) {
  const { gltf } = source
  const image = decodePng(decode(gltf.images[0]!.uri))
  const { width, height, data: rgba } = image
  const boxes = gltf.nodes
    .flatMap((node, index) => (wanted(node.name) ? [index] : []))
    .flatMap((index) => facesOf(source, index))
    .map((face) => {
      const xs = [0, 2, 4, 6].map((i) => face[i]! * width)
      const ys = [1, 3, 5, 7].map((i) => face[i]! * height)
      // One pixel more: the gutter around a face repeats its border, and shows
      // on screen as a red seam.
      return [
        Math.max(0, Math.floor(Math.min(...xs) + 1e-3) - 1),
        Math.max(0, Math.floor(Math.min(...ys) + 1e-3) - 1),
        Math.min(width, Math.ceil(Math.max(...xs) - 1e-3) + 1),
        Math.min(height, Math.ceil(Math.max(...ys) - 1e-3) + 1),
      ]
    })
  const done = new Set<number>()
  for (const [x0, y0, x1, y1] of boxes) {
    const red: number[] = []
    for (let y = y0!; y < y1!; y++) {
      for (let x = x0!; x < x1!; x++) {
        const at = (y * width + x) * 4
        if (done.has(at) || !rgba[at + 3]) continue
        if (isRed(rgba[at]!, rgba[at + 1]!, rgba[at + 2]!)) red.push(at)
      }
    }
    if (!red.length) continue
    // The plain ground of the face becomes the blue itself.
    const levels = red.map((at) => rgba[at]!).sort((a, b) => a - b)
    const middle = levels[levels.length >> 1]!
    for (const at of red) {
      // A little grain, never a second blue.
      const shade = Math.min(1.04, Math.max(0.94, rgba[at]! / middle))
      rgba.set(
        BLUE.map((value) => Math.min(255, Math.round(value * shade))),
        at,
      )
      done.add(at)
    }
  }
  if (!done.size) return
  const png = encodePng(width, height, rgba).toString('base64')
  gltf.images[0]!.uri = `data:image/png;base64,${png}`
}
