#!/usr/bin/env node
/**
 * Separate the coplanar faces of weapon or equipment sources, in place.
 * Re-export the `.glb` and the previews of every model it changes (plus the
 * rigged `.bbmodel` for a weapon).
 *
 * Usage: node tools/weapons/fix-coplanar-faces.ts <model.bbmodel> [...]
 */

import { readFileSync, writeFileSync } from 'node:fs'
import {
  EQUIPMENT,
  coplanarPairs,
  separateCoplanarFaces,
  type BoxCube,
} from './coplanar-faces.ts'

for (const path of process.argv.slice(2)) {
  const model = JSON.parse(readFileSync(path, 'utf8')) as {
    elements: (BoxCube & { rotation?: number[] })[]
  }
  const precision = path.includes('models/character/') ? EQUIPMENT : undefined
  // Character sources may hold turned cubes, whose faces are not axis planes.
  const cubes = model.elements.filter(
    (e) => e.from && !e.rotation?.some(Boolean),
  )
  const before = coplanarPairs(cubes, precision).length
  if (before === 0) continue
  const moved = separateCoplanarFaces(cubes, precision)
  writeFileSync(path, JSON.stringify(model))
  const left = coplanarPairs(cubes, precision)
  console.log(path, `${before} -> ${left.length} pairs, ${moved} faces moved`)
  for (const pair of left) console.log('  ', pair)
}
