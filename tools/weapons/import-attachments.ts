/*
 * Turns the weapons the owner redid with their parts into what the game
 * serves. Under `art/weapons/<model>/`, as the Blockbench agent writes it:
 * `base.bbmodel`, the weapon without what an attachment replaces, and
 * `parts/<part>.bbmodel`, `attachments/<id>.bbmodel`, each with its fixing
 * face at the origin and the `.gltf` Blockbench exported beside it; and
 * `parts.json`, which says of each part and each attachment the mount it
 * belongs to (`mount_<mount>`), where it stands on the weapon, in
 * Blockbench units, how it is turned, in degrees, and, for an attachment,
 * the parts it hides; a barrel says too, in `muzzle_at`, where its muzzle
 * plane stands in its own frame: the piece on the muzzle then takes the
 * barrel's place plus it, or a short barrel would leave the cap floating
 * ahead of it.
 *
 *   node --import ./server/alias.ts tools/weapons/import-attachments.ts
 *
 * The tool writes the base as the model of the weapon in place of the one of
 * the arms delivery, the parts and the attachments beside it, and the
 * catalogue of the styles in `src/game/data/attachment-models.json`, with the
 * palette of the weapons (`art/weapons/palette.json`): every place is read in
 * glTF units, in the frame of the bone the mount follows. An attachment the
 * game does not know, made for another mount than its own or for a weapon of
 * another kind, hiding a part other than the one its mount replaces or that
 * is not there, a part named otherwise than what its mount replaces, a
 * barrel without its `muzzle_at` or anything else with one, a bone the base
 * has not, a pixel outside the palette and the weapon's own texture, and a
 * base whose clips differ from the weapon it replaces are refused. A weapon
 * whose folder goes holds no attachment: what was written for it is removed,
 * and `import-arms.ts` writes its model again.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { ATTACHMENT_MOUNTS, attachmentOf, BONE_OF, fitsWeapon, MOUNT_PARTS, type AttachmentMount } from "@/game/weapons/attachments"
import { decode, load, rotate, type Gltf, type Node } from "../shared/glb-merge.ts"
import { decodePng } from "../shared/png.ts"
import { convertWeapon } from "../shared/weapon-glb.ts"

const ARMS = "public/assets/models/arms"
const ART = "art/weapons"
const CATALOGUE = "src/game/data/attachment-models.json"
const WEAPON = "weapon"
const MAG = "mag"

/** A Blockbench unit, as the glTF exporter writes it: a sixteenth of a glTF unit. */
const UNIT = 1 / 16

/** A part or an attachment in `parts.json`. */
export interface Entry {
  /** Its source, a `.bbmodel`; the game reads the `.gltf` Blockbench exported beside it. */
  file: string
  /** `mount_<mount>`, the mount's node in the base. */
  mount: string
  /** Where it stands on the weapon, in Blockbench units. */
  translation: number[]
  /** Its turn, in degrees about the three axes, as Blockbench turns a cube. */
  rotation?: number[]
  /** The parts of the base this one hides; a part hides none. */
  hides?: string[]
  /** Of a barrel, in Blockbench units from its own origin: where its muzzle plane stands, for the muzzle piece to follow it. */
  muzzle_at?: number[]
}

/** `parts.json`, the contract of the delivery with the tool. */
export interface PartsFile {
  /** The weapon, as its folder is named. */
  weapon: string
  base: { file: string }
  parts: Record<string, Entry>
  attachments: Record<string, Entry>
}

export interface ImportPaths {
  art?: string
  arms?: string
  catalogue?: string
}

export interface ImportReport {
  /** The weapons imported, by the name of their model. */
  weapons: string[]
  /** What was removed of weapons no longer redone, by the name of their model. */
  forgotten: string[]
}

const round = (value: number) => Math.round(value * 1e6) / 1e6

/** A turn as Blockbench writes one, degrees about the three axes in its `ZYX` order, as a quaternion `[x, y, z, w]`. */
const quaternion = ([x = 0, y = 0, z = 0]: number[] = []): number[] => {
  const [c1, s1, c2, s2, c3, s3] = [x, y, z].flatMap((axis) => {
    const half = (axis * Math.PI) / 360
    return [
      Math.cos(half),
      Math.sin(half),
    ]
  })

  return [s1! * c2! * c3! - c1! * s2! * s3!, c1! * s2! * c3! + s1! * c2! * s3!, c1! * c2! * s3! - s1! * s2! * c3!, c1! * c2! * c3! + s1! * s2! * s3!]
}

/** `a` turned by `b`: the turn of a node over that of its bone, as `[x, y, z, w]`. */
const compose = (a: number[], b: number[]): number[] => {
  const [ax, ay, az, aw] = a
  const [bx, by, bz, bw] = b

  return [
    aw! * bx! + ax! * bw! + ay! * bz! - az! * by!,
    aw! * by! - ax! * bz! + ay! * bw! + az! * bx!,
    aw! * bz! + ax! * by! - ay! * bx! + az! * bw!,
    aw! * bw! - ax! * bx! - ay! * by! - az! * bz!,
  ]
}

const inverse = ([x, y, z, w]: number[]) => [-x!, -y!, -z!, w!]

/** The mount an entry names: `mount_muzzle` is the muzzle; `undefined` for anything else. */
const mountOf = (name: string): AttachmentMount | undefined => ATTACHMENT_MOUNTS.find((mount) => name === `mount_${mount}`)

/** The glTF Blockbench exported beside a `.bbmodel`. */
const exportOf = (file: string) => file.replace(/\.bbmodel$/, ".gltf")

/** The nodes of an export, by name. */
const nodesOf = (gltf: Gltf) => new Map(gltf.nodes.map((node) => [node.name, node]))

/** A place on the weapon read in the frame of the bone its mount follows. */
const onBone = (
  mount: AttachmentMount,
  { translation, rotation }: Entry,
  gltf: Gltf,
): {
  at: number[]
  turn: number[]
  on: "weapon" | "mag"
} => {
  const on = BONE_OF[mount]
  const bone = (nodesOf(gltf).get(on === "mag" ? MAG : WEAPON) ?? {}) as Node
  const back = inverse(bone.rotation ?? [0, 0, 0, 1])
  const scale = bone.scale ?? [1, 1, 1]

  return {
    at: rotate(
      translation.map((value, axis) => value * UNIT - (bone.translation ?? [0, 0, 0])[axis]!),
      back,
    ).map((value, axis) => round(value / scale[axis]!)),
    turn: compose(back, quaternion(rotation)).map(round),
    on,
  }
}

/**
 * Where the piece on the muzzle stands once the barrel `entry` is mounted:
 * the barrel's place plus its muzzle plane, turned as the barrel is, read
 * where the muzzle's own place is.
 */
const muzzleOf = (entry: Entry, gltf: Gltf): number[] => {
  const { translation, rotation, muzzle_at } = entry
  const plane = rotate(muzzle_at!, quaternion(rotation))

  return onBone(
    "muzzle",
    {
      file: entry.file,
      mount: entry.mount,
      translation: translation.map((value, axis) => value + plane[axis]!),
      rotation: [0, 0, 0],
    },
    gltf,
  ).at
}

/** The colours of the texture of an export. */
const coloursOf = (gltf: Gltf): Set<string> => {
  const { data } = decodePng(decode(gltf.images[0]!.uri))
  const found = new Set<string>()

  for (let at = 0; at < data.length; at += 4) {
    if (data[at + 3] === 0) continue

    found.add(`#${[0, 1, 2].map((channel) => data[at + channel]!.toString(16).padStart(2, "0")).join("")}`)
  }

  return found
}

/** The clips of a glb of the game, as the clips of an export are read: a name and how many channels each. */
const clipsOf = (animations: Gltf["animations"] | undefined) => JSON.stringify(animations?.map(({ name, channels }) => [name, channels.length]) ?? [])

const checkParts = (model: string, file: PartsFile, gltf: Gltf) => {
  if (file.weapon !== model || !Object.values(KINGDOM_ARMS).some((arm) => arm.model === model)) throw new Error(
    `${model}: parts.json names the weapon ${file.weapon}`,
  )
  if (!Object.keys(file.attachments).length) throw new Error(`${model}: no attachment made for it`)

  const weapon = Object.keys(KINGDOM_ARMS).find((id) => KINGDOM_ARMS[id]!.model === model)!
  const nodes = nodesOf(gltf)

  for (const [id, { mount, hides = [], muzzle_at }] of Object.entries(file.attachments)) {
    const attachment = attachmentOf(id)

    if (!attachment) throw new Error(`${id} is made for ${model} and is in no catalogue of the game`)
    if (mountOf(mount) !== attachment.mount) throw new Error(`${id} is made for the mount ${mount} of ${model}; the game mounts it on ${attachment.mount}`)
    if (!fitsWeapon(attachment, weapon)) throw new Error(`${id} is made for ${model}, which is not a weapon of its kind`)
    // A barrel carries the muzzle plane with it, and nothing else does: the piece on the muzzle follows a barrel that says where, and nothing else.
    if (!!muzzle_at !== (attachment.mount === "barrel")) {
      throw new Error(
        `${id} of ${model} ${attachment.mount === "barrel" ? "is a barrel and says no muzzle_at: the muzzle piece would stay at the muzzle of the base" : "says a muzzle_at and is no barrel"}`,
      )
    }

    for (const part of hides) if (!file.parts[part]) throw new Error(`${id} hides ${part} on ${model}, which is not a part of it`)

    // An attachment hides the part its mount replaces, and nothing else; one that only adds hides nothing.
    const replaced = MOUNT_PARTS[attachment.mount]

    if (replaced ? hides.length !== 1 || hides[0] !== replaced : hides.length) {
      throw new Error(`${id} of ${model} hides ${hides.join(", ") || "nothing"}: its mount ${replaced ? `replaces ${replaced}` : "adds and hides nothing"}`)
    }
  }

  for (const [id, { mount }] of [...Object.entries(file.parts), ...Object.entries(file.attachments)]) {
    const bone = mountOf(mount)

    if (!bone) throw new Error(`${id} of ${model}: the mount ${mount} is not one`)
    if (!nodes.has(BONE_OF[bone])) throw new Error(`The bone ${BONE_OF[bone]} of ${model} is not in its base`)
  }

  // A part bears the name of what its mount replaces; a mount that adds has none.
  for (const [id, { mount }] of Object.entries(file.parts)) {
    const replaced = MOUNT_PARTS[mountOf(mount)!]

    if (replaced !== id) throw new Error(
      `${id} of ${model} is made for the mount ${mount}, which ${replaced ? `replaces ${replaced}` : "adds and replaces nothing"}`,
    )
  }
}

/** Refuses a base whose clips are not those of the model it replaces, where the game has one. */
const checkClips = (model: string, base: Gltf, arms: string) => {
  const path = join(arms, `${model}.glb`)

  if (!existsSync(path)) return

  const bytes = readFileSync(path)
  const length = bytes.readUInt32LE(12)
  const { animations } = JSON.parse(bytes.subarray(20, 20 + length).toString()) as Gltf

  if (clipsOf(animations) !== clipsOf(base.animations)) throw new Error(`The clips of the base of ${model} differ from those of the weapon it replaces`)
}

/** Imports every weapon redone under `art/weapons/`; says which, and what it forgot. */
export const importAttachments = ({ art = ART, arms = ARMS, catalogue = CATALOGUE }: ImportPaths = {}): ImportReport => {
  const palette = JSON.parse(readFileSync(join(art, "palette.json"), "utf8")) as Record<string, string>
  const colours = new Set(Object.values(palette).map((colour) => colour.toLowerCase()))
  const folders = readdirSync(art, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(art, entry.name, "parts.json")))
    .map((entry) => entry.name)
    .sort()
  const weapons: Record<
    string,
    {
      parts: Record<string, object>
      attachments: Record<string, object>
    }
  > = {}
  const exported: string[] = []

  for (const model of folders) {
    const folder = join(art, model)
    const file = JSON.parse(readFileSync(join(folder, "parts.json"), "utf8")) as PartsFile
    const base = load(join(folder, exportOf(file.base.file)))

    checkParts(model, file, base.gltf)
    checkClips(model, base.gltf, arms)

    const sources = Object.entries({ ...file.parts, ...file.attachments }).map(([id, entry]) => ({
      id,
      shown: coloursOf(load(join(folder, exportOf(entry.file))).gltf),
    }))

    const own = coloursOf(base.gltf)
    // A texture that shows nothing is an export made without the weapon's texture: nothing of it would be seen.
    const blank = [...(own.size ? [] : [`the base of ${model}`]), ...sources.filter(({ shown }) => !shown.size).map(({ id }) => `${id} of ${model}`)]

    if (blank.length) throw new Error(`The texture of ${blank.join(", ")} shows nothing`)
    // An attachment is painted with the palette or with the weapon's own texture: only those colours take a skin.
    const worn = new Set([...colours, ...own])
    const outsidePalette = sources.flatMap(({ id, shown }) =>
      [...shown].filter((colour) => !worn.has(colour.toLowerCase())).map((colour) => `${id}: ${colour}`),
    )

    if (outsidePalette.length) throw new Error(`Outside the palette: ${outsidePalette.join(", ")}`)

    convertWeapon(base, join(arms, `${model}.glb`))

    for (const [id, entry] of Object.entries({ ...file.parts, ...file.attachments })) {
      const to = join(arms, model, file.parts[id] ? "parts" : "attachments", `${id}.glb`)
      mkdirSync(resolve(to, ".."), { recursive: true })
      convertWeapon(load(join(folder, exportOf(entry.file))), to)
    }

    weapons[model] = {
      parts: Object.fromEntries(
        Object.entries(file.parts).map(([id, entry]) => {
          const mount = mountOf(entry.mount)!
          return [id, { ...onBone(mount, entry, base.gltf), mount }]
        }),
      ),
      attachments: Object.fromEntries(
        Object.entries(file.attachments).map(([id, entry]) => {
          const mount = mountOf(entry.mount)!
          // A barrel carries the muzzle plane with it: it says where the piece on the muzzle then stands.
          const carried = entry.muzzle_at ? { muzzle: { at: muzzleOf(entry, base.gltf) } } : {}
          return [id, { ...onBone(mount, entry, base.gltf), hides: entry.hides ?? [], ...carried }]
        }),
      ),
    }
    exported.push(model)
  }

  const before = JSON.parse(readFileSync(catalogue, "utf8")) as { weapons: Record<string, unknown> }
  const forgotten = Object.keys(before.weapons).filter((model) => !weapons[model])

  for (const model of forgotten) {
    rmSync(join(arms, model, "parts"), { recursive: true, force: true })
    rmSync(join(arms, model, "attachments"), { recursive: true, force: true })
  }

  writeFileSync(catalogue, `${JSON.stringify({ palette, weapons }, null, 2)}\n`)
  return { weapons: exported, forgotten }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = importAttachments()

  console.log(
    report.weapons.length ? `${report.weapons.length} weapon(s) redone with their parts: ${report.weapons.join(", ")}` : "No weapon redone with its parts",
  )
  if (report.forgotten.length) console.log(`Forgotten, their folder gone: ${report.forgotten.join(", ")}`)
}
