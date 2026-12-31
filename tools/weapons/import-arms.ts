/*
 * Turns the arms and weapons of the owner into the models of the game: the
 * first-person arms, one file per weapon, and the weapon clips of the soldier.
 *
 *   node --import ./server/alias.ts tools/weapons/import-arms.ts <unzipped arms folder>
 *
 * A clip is named `<weapon>__<action>` on the arms and on the soldier, and
 * `<action>` (`fps_<action>` in first person) on the weapon.
 *
 * A weapon redone with its parts and its attachments under `art/weapons/`
 * is left alone here: `import-attachments.ts` writes its model.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { decode, load, Glb, type Node } from "../shared/glb-merge.ts"
import { playerBlue } from "../shared/player-blue.ts"
import { convertWeapon, clips } from "../shared/weapon-glb.ts"
import { modelOf } from "@/game/data/delivery-ids"

const MODELS = "public/assets/models/arms"
const SCOPES = "public/assets/ui"
/** The weapons redone with their parts, by model. */
const REDONE = "art/weapons"

/** The bones of the soldier and its weapon clips, without any cube. */
const soldierClips = (from: string, to: string) => {
  const source = load(from)
  const { gltf, data } = source
  playerBlue(source)
  const glb = new Glb()
  const nodes: Node[] = []
  const kept = new Map<number, number>()
  const keep = (index: number): number => {
    const node = gltf.nodes[index]!
    const copy: Node = { ...node }
    const at = nodes.push(copy) - 1
    kept.set(index, at)
    const bones = (node.children ?? []).filter((child) => gltf.nodes[child]!.mesh === undefined)
    if (bones.length) copy.children = bones.map(keep)
    else delete copy.children
    return at
  }
  const roots = gltf.scenes[0]!.nodes.map(keep)
  glb.write(to, {
    nodes,
    roots,
    image: decode(gltf.images[0]!.uri),
    sampler: gltf.samplers[0],
    animations: clips(glb, gltf, data, kept, (name) => name.includes("__")),
  })
}

const root = process.argv[2]

if (!root) throw new Error("Missing the unzipped arms folder")

// The keys of the list are the delivery's: each weapon is read through them once.
const { armes } = JSON.parse(readFileSync(join(root, "weapons.json"), "utf8")) as { armes: Record<string, string>[] }

mkdirSync(MODELS, { recursive: true })
mkdirSync(SCOPES, { recursive: true })
convertWeapon(load(join(root, "fps/fps_arms.gltf")), join(MODELS, "fps-arms.glb"), playerBlue)
soldierClips(join(root, "player/player_soldier_arms.gltf"), join(MODELS, "soldier-clips.glb"))

let written = 0

for (const weapon of armes) {
  const model = modelOf(weapon.id!)

  // Redone with its parts: its model is written by `import-attachments.ts`.
  if (existsSync(join(REDONE, model))) continue

  convertWeapon(load(join(root, weapon.dossier!, `${weapon.id}.gltf`)), join(MODELS, `${model}.glb`))
  written++
}
// The scopes of the delivery, by the names it gives their files.
for (const scope of ["sniper", "svd", "arbalete"]) {
  copyFileSync(join(root, `ui/scope_${scope}.png`), join(SCOPES, `scope-${modelOf(scope)}.png`))
}

console.log(`${written} weapons`)
