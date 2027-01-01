/* Three stone arches over the moat, a deck and its parapets: the way from the landing zone to the gate. */
import * as THREE from "three"
import { BRIDGE, FOUNDATION_Y } from "@/game/world/royaume/config"
import { BRIDGE_PIERS, BRIDGE_SPAN, BRIDGE_SPANS } from "@/game/world/royaume/ramparts"
import type { Context } from "@/game/render/royaume/context"
import { MeshBuilder, instances, placed } from "@/game/render/royaume/mesh-builder"

export const buildBridge = ({ root, lamps }: Pick<Context, "root" | "lamps">, stone: THREE.Material, cope: THREE.Material) => {
  const s = new MeshBuilder()
  const c = new MeshBuilder()
  const lights: THREE.Matrix4[] = []
  const { x0, x1, z0, z1 } = BRIDGE
  const { count: spans, pier, end } = BRIDGE_SPANS
  const span = BRIDGE_SPAN
  for (let k = 0; k < spans; k++) {
    const from = z0 + k * (span + pier)
    if (k) s.box(x0 - 1, x1 + 1, FOUNDATION_Y, -1.4, from - pier, from, { foot: 0.5 })
    const parts = 10
    for (let i = 0; i < parts; i++) {
      const arch = (v: number) => -9.5 + Math.sqrt(Math.max(0, 1 - ((v / parts) * 2 - 1) ** 2)) * 7
      const [za, zb] = [from + (i / parts) * span, from + ((i + 1) / parts) * span]
      const [ya, yb] = [
        arch(i),
        arch(i + 1),
      ]
      s.quad(
        [x1, ya, za],
        [x1, -1, za],
        [x1, -1, zb],
        [x1, yb, zb],
        [
          [-za, ya],
          [-za, -1],
          [-zb, -1],
          [-zb, yb],
        ],
      )
      s.quad(
        [x0, yb, zb],
        [x0, -1, zb],
        [x0, -1, za],
        [x0, ya, za],
        [
          [zb, yb],
          [zb, -1],
          [za, -1],
          [za, ya],
        ],
      )
      s.quad(
        [x0, ya, za],
        [x1, ya, za],
        [x1, yb, zb],
        [x0, yb, zb],
        [
          [x0, za],
          [x1, za],
          [x1, zb],
          [x0, zb],
        ],
        [0.5, 0.5, 0.5, 0.5],
      )
    }
  }
  s.box(x0, x1, -1.4, 0, z0 - 2, z1, {})
  // The abutment that carries its end, sunk in the bank.
  s.box(x0 - 1, x1 + 1, FOUNDATION_Y, -1.4, end, z1 + 1, { foot: 0.5 })
  for (const x of [x0, x1 - 0.8]) {
    c.box(x, x + 0.8, -1.2, 1, z0, z1, { foot: 0.7 })
    c.box(x - 0.15, x + 0.95, 1, 1.2, z0, z1, { bottom: true })
  }
  for (const { x, z, half, last } of BRIDGE_PIERS) {
    const top = last ? 2.3 : 1.7
    c.box(x - half, x + half, last ? -1.6 : -2.6, top, z - half, z + half, { foot: 0.7 })
    c.box(x - half - 0.15, x + half + 0.15, top, top + 0.2, z - half - 0.15, z + half + 0.15, { bottom: true })
    if (!last) continue
    // A stone lantern on each post of the end.
    c.box(x - 0.4, x + 0.4, top + 0.2, top + 0.4, z - 0.4, z + 0.4)
    c.box(x - 0.5, x + 0.5, top + 1, top + 1.2, z - 0.5, z + 0.5, { bottom: true })
    for (const i of [-1, 1])
      for (const j of [-1, 1]) c.box(x + i * 0.32 - 0.07, x + i * 0.32 + 0.07, top + 0.4, top + 1, z + j * 0.32 - 0.07, z + j * 0.32 + 0.07)
    lights.push(placed(x, top + 0.7, z))
    lamps.add(x, top + 0.7, z, 13, 1, 2.6)
  }
  root.add(instances(new THREE.BoxGeometry(0.42, 0.5, 0.42), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.95, 0.72) }), lights))
  for (const [b, m] of [
    [s, stone],
    [c, cope],
  ] as const) {
    const mesh = new THREE.Mesh(b.geometry(), m)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }
}
