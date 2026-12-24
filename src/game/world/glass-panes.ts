/*
 * Where the glass of a map is, as world boxes: the glass of each placed model
 * (`data/model-glass.json`) and the window boxes of the enterable buildings.
 * Pure data, so that gameplay can aim at it without the renderer.
 */
import MODEL_GLASS from '../data/model-glass.json' with { type: 'json' }

/** `[minx, miny, minz, maxx, maxy, maxz]`. */
export type Box = readonly number[]

export interface Pane {
  /** Prop or building the glass belongs to; null for a window of the layout. */
  structureId: string | null
  box: Box
}

export interface PlacedModel {
  model: string
  x: number
  y: number
  z: number
  yaw: number
  /** Box the model is stretched into, or null for its own size. */
  size: readonly [number, number, number] | null
  colliders: readonly { structureId: string | null }[]
}

type GlassTable = Record<string, { bounds: Box; glass: readonly Box[] }>

/** Glass of one placed model, following the render `placement` of the model. */
function panesOf(
  at: PlacedModel,
  { bounds, glass }: GlassTable[string],
): Box[] {
  const [x0, y0, z0, x1, y1, z1] = bounds
  let scale = [1, 1, 1]
  let centre = [0, 0, 0]
  if (at.size) {
    const [width, height, depth] = at.size
    // A quarter turn swaps which side of the model runs along `x`.
    const quarter = Math.abs(Math.sin(at.yaw)) > 0.5
    scale = [
      (quarter ? depth : width) / (x1 - x0),
      height / (y1 - y0),
      (quarter ? width : depth) / (z1 - z0),
    ]
    centre = [(x0 + x1) / 2, y0, (z0 + z1) / 2]
  }
  const cos = Math.cos(at.yaw)
  const sin = Math.sin(at.yaw)
  return glass.map((pane) => {
    const local = pane.map((v, i) => (v - centre[i % 3]) * scale[i % 3])
    const xs: number[] = []
    const zs: number[] = []
    for (const x of [local[0], local[3]]) {
      for (const z of [local[2], local[5]]) {
        xs.push(at.x + x * cos + z * sin)
        zs.push(at.z - x * sin + z * cos)
      }
    }
    return [
      Math.min(...xs),
      at.y + local[1],
      Math.min(...zs),
      Math.max(...xs),
      at.y + local[4],
      Math.max(...zs),
    ]
  })
}

export function glassPanes(
  placed: readonly PlacedModel[],
  decor: readonly {
    kind: string
    min: readonly number[]
    max: readonly number[]
  }[],
  table: GlassTable = MODEL_GLASS,
): Pane[] {
  const panes: Pane[] = []
  for (const at of placed) {
    const entry = table[at.model]
    if (!entry) continue
    const { structureId } = at.colliders[0]
    for (const box of panesOf(at, entry)) panes.push({ structureId, box })
  }
  for (const { kind, min, max } of decor) {
    if (kind === 'window') {
      panes.push({ structureId: null, box: [...min, ...max] })
    }
  }
  return panes
}
