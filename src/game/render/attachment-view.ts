/*
 * A weapon redone with its parts, as the game draws it: the parts of its
 * base that no attachment hides, each on its bone, wearing the skin of the
 * weapon as the base does; and the attachments mounted, made for the weapon
 * in its own style, each where `parts.json` has it, recoloured by the table
 * of the skin worn. The table is read off the textures themselves: a colour
 * of the weapon's base, and what the skin makes of it where it lays. A skin
 * without a texture, or the look of the base, leaves the attachments as
 * delivered.
 */
import * as THREE from "three"

import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { attachmentAssetId, partAssetId } from "@/game/render/asset-registry"
import type { ModelInstance, ModelSource } from "@/game/render/model-factory"
import { drawingCanvas } from "@/game/render/page"
import { ATTACHMENT_PALETTE, attachmentOf, BONE_OF, styleOfWeapon, type AttachmentLoadout, type AttachmentMount, type Placed } from "@/game/weapons/attachments"

/** What a weapon holds besides its base: the models hung, freed together. */
export interface Mounted {
  objects: THREE.Object3D[]
  dispose(): void
}

/** The name of the model of each weapon, as its parts and attachments are filed. */
const KINGDOM_MODEL: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(KINGDOM_ARMS).map(([weapon, { model }]) => [weapon, model]))

/** The two images a skin's table is read from: the texture of the base, and the skin worn. */
export interface Theme {
  base: ImageSource
  worn: ImageSource
}

/** What an image holds, as a canvas reads it. */
export interface ImageSource {
  readonly width: number
  readonly height: number
}

/** A colour as `#rrggbb`. */
const hex = (red: number, green: number, blue: number) => `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`

const rgb = (colour: string) => [1, 3, 5].map((at) => Number.parseInt(colour.slice(at, at + 2), 16))

/** The table of a skin: each colour of the base, and the colour the skin gives it. */
export type Table = ReadonlyMap<string, string>

/**
 * The table of a skin from the pixels of the base and of the skin, read
 * together: a colour takes what the skin makes of it most often. A colour
 * of the palette the base never shows takes the lot of the nearest colour it
 * shows, so that an attachment painted with the palette is whole in the skin.
 */
export const tableFromPixels = (base: Uint8ClampedArray | Uint8Array, worn: Uint8ClampedArray | Uint8Array, palette: readonly string[]): Table => {
  const counts = new Map<string, Map<string, number>>()
  const length = Math.min(base.length, worn.length)

  for (let at = 0; at + 3 < length; at += 4) {
    if (base[at + 3] === 0 || worn[at + 3] === 0) continue

    const from = hex(base[at], base[at + 1], base[at + 2])
    const to = hex(worn[at], worn[at + 1], worn[at + 2])
    let seen = counts.get(from)

    if (!seen) counts.set(from, (seen = new Map()))
    seen.set(to, (seen.get(to) ?? 0) + 1)
  }

  const table = new Map<string, string>()

  for (const [from, seen] of counts) table.set(from, [...seen].sort((a, b) => b[1] - a[1])[0][0])

  // A colour of the palette the base never shows takes the lot of the nearest colour it shows.
  const shown = [...table.keys()]
  const distance = (a: string, b: string) => Math.hypot(...rgb(a).map((channel, axis) => channel - rgb(b)[axis]))

  for (const colour of palette) {
    if (table.has(colour) || !shown.length) continue

    const nearest = shown.reduce((near, candidate) => (distance(candidate, colour) < distance(near, colour) ? candidate : near))
    const lot = table.get(nearest)

    if (lot) table.set(colour, lot)
  }

  return table
}

/** The pixels of a texture of an attachment under the table of a skin: a colour the table names takes the skin's; the others stay. */
export const tinted = (data: Uint8ClampedArray | Uint8Array, table: Table): Uint8Array => {
  const out = new Uint8Array(data)

  for (let at = 0; at < out.length; at += 4) {
    if (out[at + 3] === 0) continue

    const colour = table.get(hex(out[at], out[at + 1], out[at + 2]))

    if (!colour) continue

    const [red, green, blue] = rgb(colour)
    out[at] = red
    out[at + 1] = green
    out[at + 2] = blue
  }

  return out
}

/** The pixels of an image, where a canvas can be drawn on; `null` without one. */
const pixelsOf = (image: ImageSource): Uint8ClampedArray | null => {
  const drawn = drawingCanvas(image.width, image.height)

  if (!drawn) return null

  drawn.context.drawImage(image as CanvasImageSource, 0, 0)
  return drawn.context.getImageData(0, 0, image.width, image.height).data
}

/** The table a theme makes, read once; `null` where no canvas can read it, or where the skin has no texture. */
export const tableOf = (theme: Theme): Table | null => {
  if (!(theme.worn as { width?: number }).width) return null

  const base = pixelsOf(theme.base)
  const worn = pixelsOf(theme.worn)

  return base && worn ? tableFromPixels(base, worn, Object.values(ATTACHMENT_PALETTE)) : null
}

const painted = new Map<THREE.Texture, THREE.Texture>()

/** The map of an attachment in the colours of the skin's table, drawn once for a texture and a table. */
const recoloured = async (map: THREE.Texture, table: Table): Promise<THREE.Texture | null> => {
  const known = painted.get(map)
  // What a loaded texture holds is the loader's: an image, as a canvas reads it.
  const image = map.image as ImageSource
  const pixels = pixelsOf(image)

  if (!pixels) return known ?? null

  if (known) return known

  const drawn = drawingCanvas(image.width, image.height)

  if (!drawn) return null

  const picture = drawn.context.createImageData(image.width, image.height)
  picture.data.set(tinted(pixels, table))
  drawn.context.putImageData(picture, 0, 0)

  const texture = new THREE.CanvasTexture(drawn.canvas)
  texture.flipY = map.flipY
  texture.colorSpace = map.colorSpace
  texture.magFilter = map.magFilter
  texture.minFilter = map.minFilter
  texture.generateMipmaps = map.generateMipmaps
  painted.set(map, texture)
  return texture
}

/** Gives the meshes of an attachment the colours of the skin's table. The materials are copied: the model cache shares its own between every holder. */
const wearTable = async (object: THREE.Object3D, table: Table): Promise<THREE.Material[]> => {
  const meshes: THREE.Mesh[] = []
  const worn: THREE.Material[] = []
  object.traverse((node) => (node as THREE.Mesh).isMesh && meshes.push(node as THREE.Mesh))

  for (const mesh of meshes) {
    const material = mesh.material as THREE.MeshStandardMaterial
    const map = material.map ? await recoloured(material.map, table) : null

    if (!map) continue

    const copy = material.clone()
    copy.map = map
    copy.emissiveMap = material.emissiveMap ? map : null
    mesh.material = copy
    worn.push(copy)
  }

  return worn
}

/** Hangs a model on the bone of a weapon at its place, turned as its turn says, named after its asset and marked with its mount; `null` without a bone to hang it on. */
const hang = async (
  bone: THREE.Object3D | null,
  asset: string,
  { at, turn }: Placed,
  models: ModelSource,
  mount: AttachmentMount,
): Promise<ModelInstance | null> => {
  if (!bone) return null

  const instance = await models.create(asset, { castShadow: true })
  instance.object.name = asset
  instance.object.userData.mount = mount
  // Where the device looks out of, for the beam of a laser and the cone of a lamp: the middle of its front face.
  const front = new THREE.Box3().setFromObject(instance.object)
  const device = new THREE.Object3D()
  device.name = DEVICE
  device.position.set((front.min.x + front.max.x) / 2, (front.min.y + front.max.y) / 2, front.min.z)
  instance.object.add(device)
  instance.object.position.set(...at)
  if (turn) instance.object.quaternion.set(...turn)
  bone.add(instance.object)
  return instance
}

/** The name of the node a device looks out of, under the attachment hung on a weapon. */
const DEVICE = "device"

/** The node of the base of every redone weapon the shots leave from, on its bone, at the muzzle of the barrel it was drawn with. */
const MUZZLE_POINT = "muzzle_point"

/**
 * Where the device of an attachment stands on a weapon drawn by
 * `composeWeapon`, by the name of the weapon's model: the node a beam or a
 * cone leaves from; `null` without one mounted.
 */
export const deviceOf = (object: THREE.Object3D, model: string, id: string): THREE.Object3D | null => {
  return object.getObjectByName(attachmentAssetId(model, id))?.getObjectByName(DEVICE) ?? null
}

/** The node a weapon's model names for a view: `muzzle` its muzzle point, `bolt` its ejector; `undefined` on a model that has none. */
export const weaponNode = (object: THREE.Object3D, part: string): THREE.Object3D | undefined => object.getObjectByName(part === "muzzle" ? MUZZLE_POINT : part)

/**
 * The node of a weapon drawn by `heldWeapon` that a view names: its muzzle
 * point, its bolt, or the device of its laser or of its lamp; `undefined`
 * without one.
 */
export const partNode = (object: THREE.Object3D, model: string, part: string): THREE.Object3D | undefined =>
  part === "laser" || part === "lamp" ? (deviceOf(object, model, part === "lamp" ? "tactical-light" : "laser") ?? undefined) : weaponNode(object, part)

/** What the weapon wears: the parts of its base dressed as the base is, and the attachments recoloured by the table of its skin. */
export interface Worn {
  /** Lays the skin over a part of the base; its copied materials are given back to be freed. */
  dress?: (part: THREE.Object3D) => Promise<THREE.Material[]>
  theme?: Theme | null
}

/**
 * Composes the weapon `object` stands for, redone with its parts: the parts
 * no mounted attachment hides, each on its bone; then the attachments
 * mounted, those the weapon holds in its style alone. Nothing for a weapon
 * whose model is whole.
 */
export const composeWeapon = async (
  object: THREE.Object3D,
  weapon: string,
  mounted: AttachmentLoadout,
  models: ModelSource,
  { dress, theme }: Worn = {},
): Promise<Mounted> => {
  const style = styleOfWeapon(weapon)
  const model = KINGDOM_MODEL[weapon]

  if (!style || !model) return {
    objects: [],
    dispose: () => {},
  }

  // A barrel mounted carries the muzzle plane with it: the piece on the muzzle takes the place the barrel says, and the point the shots leave from follows.
  const muzzle = style.attachments[mounted.barrel ?? ""]?.muzzle?.at
  const followed = (mount: AttachmentMount, { at, ...placed }: Placed): Placed => (mount === "muzzle" && muzzle ? { ...placed, at: muzzle } : { ...placed, at })
  const point = muzzle ? object.getObjectByName(MUZZLE_POINT) : null

  if (point && muzzle) {
    // The plane before the barrel was swapped: the face of the muzzle part, or the point itself where the barrel wears no cap.
    const face = style.parts.muzzle?.at ?? point.position.toArray()
    point.position.set(point.position.x + muzzle[0] - face[0], point.position.y + muzzle[1] - face[1], point.position.z + muzzle[2] - face[2])
  }

  // What an attachment stands in the place of is not shown.
  const hidden = new Set(
    Object.entries(mounted).flatMap(([mount, id]) => {
      const placed = style.attachments[id]
      return placed && attachmentOf(id)?.mount === mount ? placed.hides : []
    }),
  )
  const instances: ModelInstance[] = []
  const worn: THREE.Material[] = []

  for (const [id, placed] of Object.entries(style.parts)) {
    if (hidden.has(id)) continue

    const part = await hang(object.getObjectByName(BONE_OF[placed.mount]) ?? null, partAssetId(model, id), followed(placed.mount, placed), models, placed.mount)

    if (!part) continue

    instances.push(part)
    if (dress) worn.push(...(await dress(part.object)))
  }

  const table = theme ? tableOf(theme) : null

  for (const [mount, id] of Object.entries(mounted) as [keyof typeof BONE_OF, string][]) {
    const placed = style.attachments[id]

    if (!placed || attachmentOf(id)?.mount !== mount) continue

    const hung = await hang(object.getObjectByName(BONE_OF[mount]) ?? null, attachmentAssetId(model, id), followed(mount, placed), models, mount)

    if (!hung) continue

    instances.push(hung)
    if (table) worn.push(...(await wearTable(hung.object, table)))
  }

  return {
    objects: instances.map(({ object: hung }) => hung),
    dispose: () => {
      for (const material of worn) material.dispose()

      for (const instance of instances) instance.dispose()
    },
  }
}
