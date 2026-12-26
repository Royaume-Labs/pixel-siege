import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const ROOT = 'public/assets/models/weapons'

interface Gltf {
  nodes: { name?: string; mesh?: number }[]
  animations: { name: string }[]
  materials: { name?: string }[]
}

function read(path: string): Gltf {
  const data = readFileSync(path)
  return JSON.parse(
    data.toString('utf8', 20, 20 + data.readUInt32LE(12)),
  ) as Gltf
}

const names = (items: { name?: string }[]) => items.map((item) => item.name)

test.each(
  readdirSync(`${ROOT}/kingdom`).filter((file) => file.endsWith('.glb')),
)('%s keeps the rig and takes the voxel weapon', (file) => {
  const kingdom = read(`${ROOT}/kingdom/${file}`)
  const rig = read(`${ROOT}/${file}`)

  expect(names(kingdom.nodes)).toEqual(names(rig.nodes))
  expect(names(kingdom.animations)).toEqual(names(rig.animations))
  expect(names(kingdom.materials)).toContainEqual(
    expect.stringMatching(/^kingdom-/),
  )
})
