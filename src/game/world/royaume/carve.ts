/*
 * How an explosion breaks the kingdom: the part of every box inside its hole
 * is cut out, and what is left around stays. The collisions and the renderer
 * both cut with this, so what is seen is what stops a body.
 */
import { BOSS } from '../../data/boss.ts'
import { CASTLE, inCity } from './ground.ts'

export interface Aabb {
  minx: number
  maxx: number
  miny: number
  maxy: number
  minz: number
  maxz: number
}

/** Smaller blasts only mark the ground. */
const MIN_BLAST = 3
/** A small blast punches a hole, half as wide as this share of its radius. */
const HOLE = { share: 0.45, max: 3 }
/** A huge one brings down everything above the stubs of the walls. */
const RUIN = { share: 0.7, stub: 1.2, top: 200 }
/** Thinner pieces are not worth keeping. */
const SLIVER = 0.1

/** The hole a blast cuts, or `null` when it breaks nothing. */
export function holeOf(
  x: number,
  y: number,
  z: number,
  radius: number,
  levelRadius: number,
): Aabb | null {
  if (levelRadius > 0) {
    const half = levelRadius * RUIN.share
    return {
      minx: x - half,
      maxx: x + half,
      miny: RUIN.stub,
      maxy: RUIN.top,
      minz: z - half,
      maxz: z + half,
    }
  }
  if (radius < MIN_BLAST) return null
  const half = Math.min(HOLE.max, radius * HOLE.share)
  return {
    minx: x - half,
    maxx: x + half,
    miny: Math.max(0.4, y - half),
    maxy: Math.max(0.4, y - half) + half * 2,
    minz: z - half,
    maxz: z + half,
  }
}

/** What never breaks: the rampart, the castle and the throne of the king. */
export function isSpared(x: number, z: number) {
  return (
    !inCity(x, z, -12) ||
    (Math.abs(x) < CASTLE.rx + CASTLE.slope / 2 &&
      z < CASTLE.z + CASTLE.rz + CASTLE.slope / 2) ||
    Math.hypot(x - BOSS.throne.x, z - BOSS.throne.z) < 8
  )
}

/** The pieces of `box` outside `hole`, or `null` when the hole misses it. */
export function carve(box: Aabb, hole: Aabb): Aabb[] | null {
  if (
    box.maxx <= hole.minx ||
    box.minx >= hole.maxx ||
    box.maxy <= hole.miny ||
    box.miny >= hole.maxy ||
    box.maxz <= hole.minz ||
    box.minz >= hole.maxz
  ) {
    return null
  }
  const { minx, maxx, miny, maxy, minz, maxz } = box
  // Below and above the hole, then around it at its height.
  const low = Math.max(miny, hole.miny)
  const high = Math.min(maxy, hole.maxy)
  const left = Math.max(minx, hole.minx)
  const right = Math.min(maxx, hole.maxx)
  const pieces: Aabb[] = [
    { minx, maxx, miny, maxy: low, minz, maxz },
    { minx, maxx, miny: high, maxy, minz, maxz },
    { minx, maxx: left, miny: low, maxy: high, minz, maxz },
    { minx: right, maxx, miny: low, maxy: high, minz, maxz },
    { minx: left, maxx: right, miny: low, maxy: high, minz, maxz: hole.minz },
    { minx: left, maxx: right, miny: low, maxy: high, minz: hole.maxz, maxz },
  ]
  return pieces.filter(
    (piece) =>
      piece.maxx - piece.minx > SLIVER &&
      piece.maxy - piece.miny > SLIVER &&
      piece.maxz - piece.minz > SLIVER,
  )
}
