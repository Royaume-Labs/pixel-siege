/**
 * Shapes of the Blockbench projects and glTF documents the weapon asset tests
 * read. Types only, never imported by application code.
 */

export interface BbElement {
  name: string
  uuid: string
  from: number[]
  to: number[]
  origin: number[]
  rotation?: number[]
  faces?: Record<string, { texture?: number | null; uv?: number[] }>
}

export interface BbGroup {
  name: string
  uuid: string
  origin: number[]
  rotation?: number[]
  /** Element and group uuids, as some projects store them. */
  children?: string[]
}

export interface BbOutlinerNode {
  uuid: string
  name?: string
  origin?: number[]
  rotation?: number[]
  children: BbOutlinerEntry[]
}

export type BbOutlinerEntry = string | BbOutlinerNode

export interface BbKeyframe {
  channel: string
  time: number
  interpolation: string
  data_points: { x: string | number; y: string | number; z: string | number }[]
}

export interface BbAnimator {
  name?: string
  keyframes: BbKeyframe[]
}

export interface BbAnimation {
  name: string
  loop: string
  length: number
  animators: Record<string, BbAnimator>
}

export interface BbModel {
  meta: { model_format: string }
  resolution: { width: number; height: number }
  elements: BbElement[]
  groups: BbGroup[]
  outliner: BbOutlinerNode[]
  textures: { name: string; uuid?: string; source?: string }[]
  animations: BbAnimation[]
}

export interface GlbNode {
  name: string
  children?: number[]
  mesh?: number
  skin?: number
  translation?: number[]
  rotation?: number[]
  scale?: number[]
}

export interface GlbAnimation {
  name: string
  channels: { sampler: number; target: { node: number; path: string } }[]
  samplers: { input: number; output: number; interpolation?: string }[]
}

export interface GlbJson {
  asset: {
    version: string
    extras: { weapon: string; rigVersion: number; weaponScale?: number }
  }
  scenes: { nodes: number[] }[]
  nodes: GlbNode[]
  meshes: {
    name: string
    primitives: {
      attributes: Record<string, number>
      indices?: number
      material?: number
    }[]
  }[]
  skins: { joints: number[]; inverseBindMatrices?: number }[]
  materials: { name: string }[]
  images: { name?: string; uri?: string; bufferView?: number }[]
  samplers: { magFilter: number; minFilter?: number }[]
  accessors: {
    bufferView: number
    byteOffset?: number
    componentType: number
    count: number
    type: string
    min?: number[]
    max?: number[]
  }[]
  bufferViews: { byteOffset?: number; byteLength: number }[]
  buffers: { byteLength: number; uri?: string }[]
  animations: GlbAnimation[]
}

export interface Glb {
  json: GlbJson
  bin: Buffer
}

/** Channels of one clip, keyed by `<node>|<path>`. */
export type ClipChannels = Record<
  string,
  { times: Float32Array; values: Float32Array }
>
