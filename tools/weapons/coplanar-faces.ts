/**
 * Coplanar face pairs of a Blockbench weapon source: two cube faces pointing
 * the same way, on the same plane within `TOLERANCE` units and overlapping.
 * Such faces flicker in game, and Blockbench's `check_model` reports them.
 */

export interface BoxCube {
  name: string
  from: [number, number, number]
  to: [number, number, number]
}

export interface Precision {
  /** Largest gap still counted as one plane. */
  tolerance: number
  minArea: number
  /** Gap left between two faces that are moved apart. */
  clearance: number
}

/** Blockbench units, matching what `check_model` reports. */
const WEAPON: Precision = {
  tolerance: 0.0201,
  minArea: 0.004,
  clearance: 0.025,
}

/** Equipment sources are modelled in metres. */
export const EQUIPMENT: Precision = {
  tolerance: 0.0004,
  minArea: 0.00002,
  clearance: 0.001,
}

const SIDES = ['from', 'to'] as const

interface Face {
  cube: BoxCube
  side: (typeof SIDES)[number]
  axis: number
}

function overlapArea(a: BoxCube, b: BoxCube, axis: number): number {
  let area = 1
  for (const other of [(axis + 1) % 3, (axis + 2) % 3]) {
    const length =
      Math.min(a.to[other]!, b.to[other]!) -
      Math.max(a.from[other]!, b.from[other]!)
    if (length <= 0) return 0
    area *= length
  }
  return area
}

function conflicts(
  a: Face,
  b: Face,
  position: number,
  { minArea, tolerance }: Precision,
): boolean {
  return (
    overlapArea(a.cube, b.cube, a.axis) >= minArea &&
    Math.abs(position - b.cube[b.side][b.axis]!) <= tolerance
  )
}

function volume(cube: BoxCube): number {
  return cube.from.reduce(
    (product, start, axis) => product * (cube.to[axis]! - start),
    1,
  )
}

/** Faces of one direction, the biggest cubes first: they stay where they are. */
function facesByDirection(cubes: readonly BoxCube[]): Face[][] {
  const anchors = [...cubes].sort((a, b) => volume(b) - volume(a))
  return [0, 1, 2].flatMap((axis) =>
    SIDES.map((side) => anchors.map((cube) => ({ cube, side, axis }))),
  )
}

export function coplanarPairs(
  cubes: readonly BoxCube[],
  precision: Precision = WEAPON,
): string[] {
  const pairs: string[] = []
  for (const faces of facesByDirection(cubes)) {
    faces.forEach((face, index) => {
      for (const other of faces.slice(0, index)) {
        if (
          conflicts(face, other, face.cube[face.side][face.axis]!, precision)
        ) {
          pairs.push(
            `${face.cube.name}|${other.cube.name}|${'xyz'[face.axis]}${face.side}`,
          )
        }
      }
    })
  }
  return pairs
}

/**
 * Moves the faces of the smaller cubes until no coplanar pair is left. A face
 * sitting level with or in front of the bigger one comes forward, a face
 * behind it sinks deeper, so what was visible stays visible.
 */
export function separateCoplanarFaces(
  cubes: readonly BoxCube[],
  precision: Precision = WEAPON,
): number {
  const { clearance } = precision
  let moved = 0
  // Moving a face changes the extent of the others, hence the passes.
  for (
    let pass = 0;
    pass < 30 && coplanarPairs(cubes, precision).length > 0;
    pass++
  ) {
    for (const faces of facesByDirection(cubes)) {
      faces.forEach((face, index) => {
        const placed = faces.slice(0, index)
        const { cube, side, axis } = face
        const start = cube[side][axis]!
        const first = placed.find((other) =>
          conflicts(face, other, start, precision),
        )
        if (!first) return
        const outward = side === 'to' ? 1 : -1
        const behind = (start - first.cube[side][axis]!) * outward < -1e-6
        const opposite = cube[side === 'to' ? 'from' : 'to'][axis]!
        const settle = (step: number): number | null => {
          let position = start
          for (let tries = 0; tries < 40; tries++) {
            const blocker = placed.find((other) =>
              conflicts(face, other, position, precision),
            )
            if (!blocker) break
            position = blocker.cube[side][axis]! + step
          }
          // A thin cube cannot sink past its own other face.
          return (position - opposite) * outward > clearance / 2
            ? position
            : null
        }
        const forward = outward * clearance
        const position = settle(behind ? -forward : forward) ?? settle(forward)
        if (position === null) return
        cube[side][axis] = Math.round(position * 1e4) / 1e4
        moved++
      })
    }
  }
  return moved
}
