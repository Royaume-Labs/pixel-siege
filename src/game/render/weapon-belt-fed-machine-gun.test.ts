import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { ASSET_IDS, ASSET_PATHS } from './asset-registry.ts'

const SLUG = 'belt-fed-machine-gun'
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

describe('belt-fed machine gun weapon asset', () => {
  it('exposes a dedicated asset identifier and path', () => {
    expect(ASSET_IDS.WEAPON_BELT_FED_MACHINE_GUN).toBe(
      'WEAPON_BELT_FED_MACHINE_GUN',
    )
    expect(ASSET_IDS.WEAPON_HIGH_RATE_MACHINE_GUN).not.toBe(
      ASSET_IDS.WEAPON_BELT_FED_MACHINE_GUN,
    )
    expect(ASSET_PATHS[ASSET_IDS.WEAPON_BELT_FED_MACHINE_GUN]).toBe(
      'models/weapons/belt-fed-machine-gun.glb',
    )
  })

  it('keeps the editable Blockbench source and the five rarity atlases', () => {
    expect(existsSync(SOURCE_PATH)).toBe(true)
    const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
    expect(source.meta.model_format).toBe('free')
    expect(source.resolution).toEqual({ width: 128, height: 128 })
    expect(source.elements.length).toBe(159)
    const names = source.elements.map((cube: { name: any }) => cube.name)
    for (const part of [
      'receiver_body',
      'cover_plate',
      'feed_tray',
      'belt_round_1',
      'belt_round_6',
      'belt_link_1',
      'ammo_box_body',
      'ammo_box_baseplate',
      'carry_grip',
      'bipod_leg_left',
      'jacket_fin_1',
      'sight_front_post',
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
      'feed_cover',
      'sight_rear',
      'sight_front',
      'carry_handle',
      'handguard',
      'barrel',
      'cooling_jacket',
      'bipod',
      'muzzle',
      'stock',
      'grip',
      'magazine',
      'bolt',
      'charging_handle',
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
      `${SLUG}_feed_cover`,
      `${SLUG}_charging_handle`,
      `${SLUG}_bolt`,
    ]) {
      expect(targets).toContain(node)
    }
  })
  it('keeps the source free of visible coplanar overlap (check_model z-fighting pass)', () => {
    // Same rule as the Blockbench MCP check_model coplanar_overlap finding:
    // two faces pointing the same way, on the same plane within 0.02 u and
    // overlapping by at least 0.004 u2. Every visible pair of the source was
    // cleared by this pass (proud decals pushed out to >= 0.06 u, stacked parts
    // butted, belt links nested inside their rounds): no pair is left, not even
    // a buried one, so none can flicker.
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
