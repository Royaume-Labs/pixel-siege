/* Draws what the fixtures move: glass and its shards, doors, shutters, portcullises, levers. */
import * as THREE from "three"
import { turned } from "@/game/world/royaume/model-data"
import { hash } from "@/game/world/royaume/noise"
import type { Fixtures, Gate } from "@/game/world/royaume/fixtures"
import type { Materials } from "@/game/render/royaume/building-materials"
import type { Context } from "@/game/render/royaume/context"
import { MeshBuilder, instances, placed, set } from "@/game/render/royaume/mesh-builder"
import { painted } from "@/game/render/royaume/textures"

const QUARTER = Math.PI / 2
const SHARDS = 320
const GONE = new THREE.Matrix4().makeScale(0, 0, 0)

/** What is left in a frame: teeth of glass round a hole. White where there is glass. */
const teeth = () =>
  painted(
    32,
    32,
    (ctx) => {
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const a = Math.atan2(y - 15.5, x - 15.5)
          const hole = 11 + (hash(Math.floor((a + 4) * 3.2), 7) - 0.5) * 9
          if (Math.hypot(x - 15.5, y - 15.5) < hole) continue
          const rim = Math.hypot(x - 15.5, y - 15.5) < hole + 1.4
          ctx.fillStyle = rim ? "rgba(235,246,250,0.95)" : "rgba(150,180,196,0.34)"
          ctx.fillRect(x, y, 1, 1)
        }
      }
    },
    { colours: true },
  )

/** A leaf one metre square and hinged at x 0: scaled to each door. */
const leaf = (style: number) => {
  const [frame, panel] = [
    new MeshBuilder(),
    new MeshBuilder(),
  ]
  const d = 0.035
  if (style === 2) {
    for (const [a, b, c, e] of [
      [0, 0.09, 0, 1],
      [0.91, 1, 0, 1],
      [0.09, 0.91, 0, 0.12],
      [0.09, 0.91, 0.95, 1],
      [0.09, 0.91, 0.42, 0.46],
    ])
      frame.box(a, b, c, e, -d, d, { bottom: true })
  } else {
    frame.box(0, 1, 0, 1, -d, d, { bottom: true })
    for (const [c, e] of style === 0
      ? [
          [0.08, 0.44],
          [0.54, 0.93],
        ]
      : [[0.12, 0.88]])
      panel.box(0.12, 0.88, c, e, -d - 0.015, d + 0.015, { bottom: true, foot: 0.7 })
  }
  for (const s of [-1, 1]) panel.box(0.86, 0.93, 0.44, 0.47, s * (d + 0.05) - 0.03, s * (d + 0.05) + 0.03, { bottom: true })

  return [
    frame.geometry(),
    panel.geometry(),
  ] as const
}

const gateGeometry = ({ style, w, h }: Gate) => {
  const b = new MeshBuilder()
  if (style === 0)
    for (let y = 0; y < h; y += 0.22)
      b.box(-w / 2, w / 2, y, Math.min(h, y + 0.2), -0.05 - (Math.round(y / 0.22) % 2) * 0.02, 0.05, { bottom: true, foot: 0.75 })
  else if (style === 1) {
    for (let x = -w / 2 + 0.3; x < w / 2; x += 0.62) b.box(x - 0.09, x + 0.09, 0, h, -0.09, 0.09, { bottom: true })
    for (let y = 0.7; y < h; y += 0.9) b.box(-w / 2, w / 2, y, y + 0.16, -0.06, 0.06, { bottom: true })
  } else {
    // One leaf of oak, hinged at x 0, banded with iron by its own planks.
    const half = w / 2 - 0.05
    for (let x = 0; x < half - 0.1; x += 0.81) b.box(x, Math.min(half, x + 0.78), 0, h - 0.15, -0.16, 0.16, { bottom: true, foot: 0.7 })
    for (const y of [0.9, h * 0.5, h - 1.3]) b.box(0, half, y, y + 0.4, -0.26, 0.26, { bottom: true, foot: 0.55 })
  }

  return b.geometry()
}

export const buildFixtures = ({ root, onFrame }: Pick<Context, "root" | "onFrame">, fixtures: Fixtures, materials: Materials) => {
  // Glass
  const pane = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
  const clear = new THREE.MeshStandardMaterial({
    color: 0x86a4b4,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.5,
    side: THREE.DoubleSide,
    depthWrite: false,
    emissive: 0x2a1210,
  })
  const rest = new THREE.MeshStandardMaterial({ map: teeth(), transparent: true, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false })
  const frames = fixtures.panes.map((p) => placed(p.x, p.y, p.z, p.turn * QUARTER, p.w, p.h, 1))
  const whole = instances(
    pane,
    clear,
    frames.map((m, i) => (fixtures.panes[i].broken ? GONE : m)),
  )
  const broken = instances(
    pane,
    rest,
    frames.map((m, i) => (fixtures.panes[i].broken ? m : GONE)),
  )
  whole.frustumCulled = broken.frustumCulled = false
  whole.renderOrder = broken.renderOrder = 4
  const drawn = fixtures.panes.map((p) => p.broken)

  // Shards: a ring of triangles thrown from the last panes that broke.
  const splinter = new THREE.BufferGeometry()
  splinter.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.4, 0, 0.5, -0.2, 0, -0.1, 0.6, 0], 3))
  splinter.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3))
  const shards = instances(
    splinter,
    new THREE.MeshBasicMaterial({ color: 0xbfd6de, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
    Array.from({ length: SHARDS }, () => GONE),
  )
  shards.frustumCulled = false
  const flight = Array.from({ length: SHARDS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, floor: 0, age: 9, size: 0 }))
  let next = 0
  const burst = (i: number) => {
    const p = fixtures.panes[i]
    const [rx, rz] = turned(1, 0, p.turn)
    const [nx, nz] = turned(0, 1, p.turn)
    for (let k = 0; k < 40; k++) {
      const s = flight[next++ % SHARDS]
      const [a, b, c] = [hash(k, i) - 0.5, hash(k, i + 50), hash(k + 70, i) * 2 - 1]
      Object.assign(s, {
        x: p.x + rx * a * p.w,
        y: p.y + b * p.h,
        z: p.z + rz * a * p.w,
        vx: nx * c * 2.2 + rx * a * 2,
        vy: 0.6 + b * 1.2,
        vz: nz * c * 2.2 + rz * a * 2,
        floor: p.y - 0.9,
        age: 0,
        size: 0.06 + hash(k, 3) * 0.16,
      })
    }
  }

  // Doors, one batch for each style and part
  const looks = [
    [materials.wood, materials.timber],
    [materials.steel, materials.panel],
    [materials.timber, materials.steel],
  ]
  const doors = [0, 1, 2].map((style) => {
    const list = fixtures.doors.filter((d) => d.style === style)
    const meshes = leaf(style).map((g, k) =>
      instances(
        g,
        looks[style][k],
        list.map(() => GONE),
      ),
    )
    const glazed =
      style === 2
        ? instances(
            new THREE.PlaneGeometry(0.84, 0.84).translate(0.5, 0.53, 0),
            clear,
            list.map(() => GONE),
          )
        : null
    if (glazed) meshes.push(glazed)
    for (const m of meshes) {
      m.frustumCulled = false
      m.receiveShadow = true
      root.add(m)
    }

    return {
      list,
      meshes,
      seen: list.map(() => -1),
    }
  })
  const gates = fixtures.gates.map((g) => {
    const material = g.style === 0 ? materials.metal : g.style === 1 ? materials.steel : materials.timber
    const geometry = gateGeometry(g)
    const meshes = (g.style === 2 ? [-1, 1] : [0]).map(() => new THREE.Mesh(geometry, material))
    for (const m of meshes) {
      m.receiveShadow = true
      root.add(m)
    }

    return { g, meshes, seen: -1 }
  })
  const levers = fixtures.gates.flatMap((g) => (g.lever ? [{ g, l: g.lever }] : []))
  const box = new THREE.BoxGeometry(0.26, 0.42, 0.12)
  const arm = new THREE.BoxGeometry(0.06, 0.42, 0.06).translate(0, 0.18, 0)
  root.add(
    instances(
      box,
      materials.steel,
      levers.map(({ l }) => placed(l.x, l.y, l.z, l.turn * QUARTER)),
    ),
  )
  const arms = instances(
    arm,
    materials.alarm,
    levers.map(() => GONE),
  )
  arms.frustumCulled = false
  root.add(whole, broken, shards, arms)

  const m = new THREE.Matrix4()
  const r = new THREE.Matrix4()
  const by = new THREE.Vector3()
  let last = 0
  onFrame.push((time) => {
    const dt = Math.min(0.05, Math.max(0, time - last))
    last = time
    fixtures.update(dt)
    fixtures.panes.forEach((p, i) => {
      if (p.broken === drawn[i]) return
      drawn[i] = p.broken
      whole.setMatrixAt(i, p.broken ? GONE : frames[i])
      broken.setMatrixAt(i, p.broken ? frames[i] : GONE)
      whole.instanceMatrix.needsUpdate = broken.instanceMatrix.needsUpdate = true
      if (p.broken) burst(i)
    })
    flight.forEach((s, i) => {
      if (s.age > 4) return
      s.age += dt
      if (s.y > s.floor + 0.02) {
        s.vy -= 11 * dt
        s.x += s.vx * dt
        s.y = Math.max(s.floor + 0.02, s.y + s.vy * dt)
        s.z += s.vz * dt
      }
      const flat = s.y <= s.floor + 0.03
      m.makeRotationX(flat ? QUARTER : s.age * (7 + s.vx))
        .multiply(r.makeRotationZ(i + s.age * (flat ? 0 : 5)))
        .scale(by.setScalar(s.age > 4 ? 0 : s.size))
        .setPosition(s.x, s.y, s.z)
      shards.setMatrixAt(i, m)
      shards.instanceMatrix.needsUpdate = true
    })
    for (const { list, meshes, seen } of doors) {
      list.forEach((d, i) => {
        if (seen[i] === d.open) return
        seen[i] = d.open
        const ease = d.open * d.open * (3 - 2 * d.open)
        set(m, d.x, d.y + 0.05, d.z, d.turn * QUARTER + ease * d.side * -1.75, d.w, d.h, 1)
        for (const mesh of meshes) {
          mesh.setMatrixAt(i, m)
          mesh.instanceMatrix.needsUpdate = true
        }
      })
    }
    gates.forEach((q, i) => {
      if (q.seen === q.g.up) return
      q.seen = q.g.up
      const { x, y, z, turn, w, h, up, style } = q.g
      if (style === 0) set(q.meshes[0].matrix, x, y + h * (up * 0.94), z, turn * QUARTER, 1, 1 - up * 0.94, 1)
      else if (style === 1) set(q.meshes[0].matrix, x, y + h * up * 0.93, z, turn * QUARTER)
      else q.meshes.forEach((leaf, k) => set(leaf.matrix, x + (k ? 1 : -1) * (w / 2), y, z, k ? Math.PI - up * 1.5 : up * 1.5))
      for (const mesh of q.meshes) mesh.matrixWorldNeedsUpdate = true
      const at = levers.findIndex((l) => l.g === fixtures.gates[i])
      if (at < 0) return
      const { l } = levers[at]
      const [ox, oz] = turned(0, 0.1, l.turn)
      arms.setMatrixAt(
        at,
        m
          .makeRotationY(l.turn * QUARTER)
          .multiply(r.makeRotationX(0.5 + up * 1.9))
          .setPosition(l.x + ox, l.y, l.z + oz),
      )
      arms.instanceMatrix.needsUpdate = true
    })
  })
}
