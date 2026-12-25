#!/usr/bin/env node
/**
 * Separate the coplanar faces of weapon sources, in place. Re-export the `.glb`,
 * the rigged `.bbmodel` and the preview of every model it changes.
 *
 * Usage: node tools/weapons/fix-coplanar-faces.ts <weapon.bbmodel> [...]
 */

import { readFileSync, writeFileSync } from 'node:fs'
import {
  coplanarPairs,
  separateCoplanarFaces,
  type BoxCube,
} from './coplanar-faces.ts'

for (const path of process.argv.slice(2)) {
  const model = JSON.parse(readFileSync(path, 'utf8')) as {
    elements: BoxCube[]
  }
  const before = coplanarPairs(model.elements).length
  if (before === 0) continue
  const moved = separateCoplanarFaces(model.elements)
  writeFileSync(path, JSON.stringify(model))
  const left = coplanarPairs(model.elements)
  console.log(path, `${before} -> ${left.length} pairs, ${moved} faces moved`)
  for (const pair of left) console.log('  ', pair)
}
