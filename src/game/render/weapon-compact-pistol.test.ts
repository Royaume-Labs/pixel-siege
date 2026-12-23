import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS } from './asset-registry.ts'

const SLUG = 'compact-pistol'
const GLB_PATH = `public/assets/models/weapons/${SLUG}.glb`
const SOURCE_PATH = `public/assets/models/weapons/sources/${SLUG}.bbmodel`
const RIGGED_SOURCE_PATH = `public/assets/models/weapons/sources/${SLUG}-rigged.bbmodel`
const PREVIEW_PATH = `public/assets/models/weapons/previews/${SLUG}.png`
const TEXTURE_DIR = `public/assets/textures/weapons/${SLUG}`

function readGlbJson(path: string) {
  const buffer = readFileSync(path)
  const jsonLength = buffer.readUInt32LE(12)
  return JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'))
}

describe('pistol weapon asset', () => {
  it('exposes a dedicated asset identifier', () => {
    expect(ASSET_IDS.WEAPON_COMPACT_PISTOL).toBe('WEAPON_COMPACT_PISTOL')
    expect(ASSET_IDS.WEAPON_ASSAULT_RIFLE).not.toBe(
      ASSET_IDS.WEAPON_COMPACT_PISTOL,
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(73)
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'receiver_body',
      'slide_body',
      'slide_ejection_port',
      'barrel_main',
      'muzzle_crown',
      'handguard_body',
      'sight_rear_base',
      'sight_front_blade',
      'trigger_blade',
      'grip_upper',
      'mag_body',
      'mag_baseplate',
      'charging_handle_block',
      'casing_shell',
    ]) {
      expect(names).toContain(part)
    }
    const clips = source.animations.map((animation: { name: any }) => animation.name)
    expect(clips).toHaveLength(12)
    for (const file of [
      `${SLUG}.png`,
      `${SLUG}-uncommon.png`,
      `${SLUG}-rare.png`,
      `${SLUG}-epic.png`,
      `${SLUG}-legendary.png`,
    ]) {
      const png = readFileSync(`${TEXTURE_DIR}/${file}`)
      expect(png.subarray(1, 4).toString('ascii')).toBe('PNG')
      expect(png.readUInt32BE(16)).toBe(128)
      expect(png.readUInt32BE(20)).toBe(128)
    }
    const preview = readFileSync(PREVIEW_PATH)
    expect(preview.subarray(1, 4).toString('ascii')).toBe('PNG')
    expect(preview.readUInt32BE(16)).toBe(256)
    expect(preview.readUInt32BE(20)).toBe(256)
  })

  it('ships the rigged Blockbench project of the character-rigged weapon', () => {
    expect(existsSync(RIGGED_SOURCE_PATH)).toBe(true)
    const model = JSON.parse(readFileSync(RIGGED_SOURCE_PATH, 'utf8'))
    const groupNames = new Set(model.groups.map((group: { name: any }) => group.name))
    for (const name of ['hand_right', 'hand_left', `${SLUG}-weapon`]) {
      expect(groupNames.has(name)).toBe(true)
    }
    expect(model.animations.map((animation: { name: any }) => animation.name)).toHaveLength(24)
  })

  it('embeds the weapon tree, 24 character-rig clips and part tracks', () => {
    const json = readGlbJson(GLB_PATH)
    expect(json.asset.extras.weapon).toBe(SLUG)
    expect(json.asset.extras.rigVersion).toBe(1)
    expect(json.nodes[0].name).toBe(SLUG)
    const names = json.nodes.map((node: { name: any }) => node.name)
    for (const part of [
      'receiver',
      'sight_rear',
      'sight_front',
      'handguard',
      'barrel',
      'muzzle',
      'trigger_guard',
      'trigger',
      'grip',
      'magazine',
      'bolt',
      'charging_handle',
      'ejected_casing',
    ]) {
      expect(names).toContain(`${SLUG}_${part}`)
    }
    expect(json.materials.map((m: { name: any }) => m.name).sort()).toEqual([
      'brass',
      'emissive',
      'fabric_olive',
      'glove_dark',
      'metal',
      'painted-metal',
      'polymer',
      'rubber',
    ])
    expect(json.animations.map((a: { name: any }) => a.name)).toHaveLength(24)
    const reload = json.animations.find((a: { name: string }) => a.name === 'tp_reload')
    const targets = reload.channels.map(
      (channel: { target: { node: string | number } }) => json.nodes[channel.target.node].name,
    )
    for (const node of [
      'hand_left',
      `${SLUG}_magazine`,
      `${SLUG}_bolt`,
      `${SLUG}_charging_handle`,
    ]) {
      expect(targets).toContain(node)
    }
  })
  it('keeps the source free of visible coplanar overlap (check_model z-fighting pass)', () => {
    // Same rule as the Blockbench MCP check_model coplanar_overlap finding:
    // two faces pointing the same way, on the same plane within 0.02 u and
    // overlapping by at least 0.004 u2. A smaller face sitting BEHIND the
    // bigger one (buried, e.g. the slide sides 1 mm inside the frame, or the
    // breech block top under the slide rib) cannot flicker and is tolerated;
    // proud / flush overlaps are not.
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    const boxes = source.elements.map((cube: { name: any; from: number[]; to: number[] }) => ({
      name: cube.name,
      from: cube.from,
      to: cube.to,
      volume:
        (cube.to[0] - cube.from[0]) *
        (cube.to[1] - cube.from[1]) *
        (cube.to[2] - cube.from[2]),
    }))
    const EPS = 0.02
    const MIN_AREA = 0.004
    const visible = []
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]
        const b = boxes[j]
        let best = null
        for (let ax = 0; ax < 3; ax++) {
          const a1 = (ax + 1) % 3
          const a2 = (ax + 2) % 3
          const overlap = (axis: number) =>
            Math.min(a.to[axis], b.to[axis]) -
            Math.max(a.from[axis], b.from[axis])
          if (overlap(a1) <= 0 || overlap(a2) <= 0) continue
          const area = overlap(a1) * overlap(a2)
          if (area < MIN_AREA) continue
          for (const side of ['from', 'to']) {
            const gap = Math.abs(a[side][ax] - b[side][ax])
            if (gap > EPS) continue
            if (!best || area > best.area) best = { ax, side, area }
          }
        }
        if (!best) continue
        const small = a.volume <= b.volume ? a : b
        const big = small === a ? b : a
        const outward = best.side === 'to' ? 1 : -1
        const out =
          (small[best.side][best.ax] - big[best.side][best.ax]) * outward
        if (out >= -1e-6)
          visible.push(
            `${small.name}|${big.name}|${'xyz'[best.ax]}${best.side}`,
          )
      }
    }
    expect(visible).toEqual([])
  })
})
